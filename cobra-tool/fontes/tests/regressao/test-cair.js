// Caiu no meio da colagem: ao colar de novo, os mobis que já estão no lugar ficam como estão (sem :up, sem mover).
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

  // a cópia: cadeira no chão, cadeira flutuando em 3, mesa no chão
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor: [
    { name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x: 2, y: 2, z: 0, rot: 0, state: '0' },
    { name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x: 3, y: 2, z: 3, rot: 0, state: '0' },
    { name: 'Mesa', classname: 'table_plasto_square', spriteId: 20, x: 4, y: 2, z: 0, rot: 0, state: '' },
  ], wall: [] }));

  // o jogo caiu e voltou (conexão nova): as duas cadeiras já tinham entrado, a de cima ficou em 1.5
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  const already = [
    { id: 50, sprite: 13, x: 2, y: 2, z: 0, rot: 0, owner: 1, state: '0' },
    { id: 51, sprite: 13, x: 3, y: 2, z: 1.5, rot: 0, owner: 1, state: '0' },
  ];
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap,
    packet(1778, (w) => { w.int(1).int(1).str('eu').int(already.length); already.forEach((it) => floorItem(w, it)); }), packet(1369, (w) => w.int(0).int(0)));
  assert.strictEqual(api.state.up.mode, 'off', 'conexão nova: :up desligado');
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.stickyMode = 'place';
  srv.habbletUp = true;
  srv.roomItems = already.map((o) => ({ ...o }));
  srv.inventory = [{ id: 60, type: 'S', sprite: 20, state: '' }, { id: 61, type: 'S', sprite: 13, state: '0' }];
  const logs = [];
  const opts = { buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: (m) => logs.push(m), confirm: () => true };

  await P.pasteAll(P.makeCtx(opts));
  await sleep(20);
  assert.strictEqual(J(srv.commands), J([]), 'nenhum :up: ' + J(srv.commands));
  assert.strictEqual(srv.moves.length, 0, 'não moveu os que já estavam');
  assert.strictEqual(J(srv.roomItems.map((o) => [o.id, o.z])), J([[50, 0], [51, 1.5], [60, 0]]), 'só a mesa entrou; as cadeiras ficaram como estavam');
  assert.ok(logs.some((l) => l.includes('não mexi')), 'avisa que não mexeu: ' + J(logs));

  // desligando a opção: aí acerta a altura da cadeira de cima com :up
  logs.length = 0;
  await P.pasteAll(P.makeCtx({ ...opts, keepPlaced: false }));
  await sleep(20);
  assert.ok(srv.commands.includes(':up 3'), J(srv.commands));
  assert.strictEqual(srv.moves.length, 1, 'moveu só a cadeira de cima');

  console.log('OK: depois de cair, os mobis que já estão no lugar ficam como estão.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
