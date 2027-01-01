// Pilhas e quadrados já ocupados: o que já está no quarto casa pela altura certa, e o que vai num quadrado
// que já tem mobi vai com :up da altura (mesmo :up 0), nunca "direto no chão".
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}

(async () => {
  const mem = new Map([['copiadorDeQuarto.atrasoMobis.v2', '0']]);
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
    location: { host: 'www.habblet.city' },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  const P = api.paste;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);

  const chair = (x, y, z) => ({ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x, y, z, rot: 0, state: '0' });
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor: [
    chair(2, 2, -4), chair(2, 2, 0), chair(2, 2, 4.8),                                                       // pilha
    chair(3, 2, 0), { name: 'Mesa', classname: 'table_plasto_square', spriteId: 20, x: 3, y: 2, z: 0, rot: 0, state: '' }, // dois no mesmo lugar e altura
  ], wall: [] }));

  // o quarto já tem (de antes de cair): a cadeira da pilha na altura 0 e a cadeira de (3,2)
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  const already = [{ id: 50, sprite: 13, x: 2, y: 2, z: 0, rot: 0, owner: 1, state: '0' }, { id: 51, sprite: 13, x: 3, y: 2, z: 0, rot: 0, owner: 1, state: '0' }];
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap,
    packet(1778, (w) => { w.int(1).int(1).str('eu').int(already.length); already.forEach((it) => floorItem(w, it)); }), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.stickyMode = 'place';
  srv.habbletUp = true;
  srv.roomItems = already.map((o) => ({ ...o }));
  srv.inventory = [{ id: 60, type: 'S', sprite: 13, state: '0' }, { id: 61, type: 'S', sprite: 13, state: '0' }, { id: 62, type: 'S', sprite: 20, state: '' }];

  const plan = await P.makePlan(P.makeCtx({ buyMode: 'never', inventoryTimeout: 500, log: () => {} }));
  const kept = plan.targets.filter((t) => t.existing != null).map((t) => [t.x, t.y, t.z]);
  assert.strictEqual(J(kept), J([[2, 2, 0], [3, 2, 0]]), 'casou pela altura certa: ' + J(kept));

  const logs = [];
  await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: (m) => logs.push(m), confirm: () => true }));
  await sleep(20);
  const at = (x, y) => srv.roomItems.filter((o) => o.x === x && o.y === y).map((o) => [o.sprite, o.z]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  assert.strictEqual(J(at(2, 2)), J([[13, -4], [13, 0], [13, 4.8]]), 'pilha completa, sem repetir a de altura 0: ' + J(at(2, 2)));
  assert.strictEqual(J(at(3, 2)), J([[13, 0], [20, 0]]), 'a mesa foi na altura 0 (não em cima da cadeira): ' + J(at(3, 2)));
  assert.ok(srv.commands.includes(':up 0'), 'usou :up 0 no quadrado ocupado: ' + J(srv.commands));

  // alturas que o :up do jogo não alcança (−25 a 63): ignora sem travar; o resto entra
  P.setCopy(P.normalizeCopy({ room: { id: 2, heightmap: null }, floor: [chair(5, 5, -27), chair(6, 5, 2), chair(7, 5, 70)], wall: [] }));
  srv.inventory = [0, 1, 2].map((i) => ({ id: 80 + i, type: 'S', sprite: 13, state: '0' }));
  srv.commands.length = 0;
  const logs2 = [];
  const r2 = await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: (m) => logs2.push(m), confirm: () => true }));
  await sleep(20);
  assert.strictEqual(J(srv.roomItems.filter((o) => o.y === 5).map((o) => [o.x, o.z])), J([[6, 2]]), 'só a da altura 2');
  assert.ok(!srv.commands.includes(':up -27') && !srv.commands.includes(':up 70'), 'nem mandou o :up impossível: ' + J(srv.commands));
  assert.strictEqual(r2.skipped.filter(([, w]) => /alcança/.test(w)).length, 2);
  assert.ok(logs2.some((l) => l.includes('não alcança')), J(logs2));

  // se o hotel recusar uma altura (aviso "Escolha um número entre"), pula esse mobi e segue
  const refusal = srv.commands.length;
  P.setCopy(P.normalizeCopy({ room: { id: 3, heightmap: null }, floor: [chair(5, 7, 3), chair(6, 7, 4)], wall: [] }));
  srv.inventory = [0, 1].map((i) => ({ id: 90 + i, type: 'S', sprite: 13, state: '0' }));
  const fake = srv.habbletUp; // o hotel passa a recusar 3 (como se o limite fosse menor)
  const origWs = ws.onServer;
  ws.onServer = (buf) => {
    const u8 = new Uint8Array(buf); const h = new DataView(u8.buffer, u8.byteOffset).getInt16(4);
    if (h === 1314 && new TextDecoder().decode(u8.subarray(8)).startsWith(':up 3')) {
      const msg = 'Escolha um número entre: 0 e 63!';
      ws.dispatchEvent(new MessageEvent('message', { data: packet(2704, (w) => w.int(1).str(msg).int(0).int(2).int(0).int(msg.length)).slice().buffer }));
      return;
    }
    origWs(buf);
  };
  const r3 = await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: () => {}, confirm: () => true }));
  ws.onServer = origWs;
  await sleep(20);
  assert.strictEqual(J(srv.roomItems.filter((o) => o.y === 7).map((o) => [o.x, o.z])), J([[6, 4]]), 'a de 4 entrou; a de 3 foi pulada');
  assert.ok(r3.skipped.some(([t, w]) => t.x === 5 && /alcança/.test(w)), J(r3.skipped.map(([, w]) => w)));
  assert.ok(fake);

  // ":up em todos": nada vai direto, nem o que encosta no chão (um :up por altura, inclusive :up 0)
  P.setCopy(P.normalizeCopy({ room: { id: 4, heightmap: null }, floor: [chair(2, 7, 0), chair(3, 7, 0), chair(4, 7, 1.5)], wall: [] }));
  srv.inventory = [0, 1, 2].map((i) => ({ id: 95 + i, type: 'S', sprite: 13, state: '0' }));
  srv.commands.length = 0;
  const logs4 = [];
  await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    forceUp: true, log: (m) => logs4.push(m), confirm: () => true }));
  await sleep(20);
  assert.strictEqual(J(srv.commands), J([':up 0', ':up 1.5', ':up']), 'um :up por altura, começando pelo :up 0: ' + J(srv.commands));
  assert.strictEqual(J(srv.roomItems.filter((o) => o.y === 7 && o.x <= 4).map((o) => [o.x, o.z]).sort()), J([[2, 0], [3, 0], [4, 1.5]]), J(logs4));
  assert.ok(logs4.some((l) => l.includes(':up em todos')), J(logs4));

  console.log('OK: pilhas e quadrados ocupados (:up 0) passaram.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
