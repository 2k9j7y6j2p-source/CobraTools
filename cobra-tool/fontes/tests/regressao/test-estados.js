// Mobis que mudam ao "usar" (luminárias de vários tamanhos/cores): depois de colocar, usa até ficar no estado da
// cópia; aprende quantos estados cada tipo tem (quando dá a volta) e a altura de cada estado.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer } = require('./fake-packets.js');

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
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  const enter = () => send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  enter();
  const srv = fakeServer(ws);
  srv.roomId = 999;
  const opts = { buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1, useDelay: 1, confirm: () => true };
  const lamp = (x, state) => ({ name: 'Luminária', classname: 'lamp_basic', spriteId: 31, x, y: 2, z: 0, rot: 0, state });
  const run = async (floor, inv) => {
    P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor, wall: [] }));
    srv.roomItems = []; srv.uses = []; srv.inventory = inv;
    enter();
    const logs = [];
    await P.pasteAll(P.makeCtx({ ...opts, log: (m) => logs.push(m) }));
    await sleep(20);
    return logs;
  };
  const stateAt = (x) => (srv.roomItems.find((o) => o.x === x) || {}).state;

  // 1) luminária no estado 2 da cópia: entra no 0 e é usada 2 vezes
  let logs = await run([lamp(2, '2'), { name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x: 4, y: 2, z: 0, rot: 0, state: '0' }],
    [{ id: 300, type: 'S', sprite: 31, state: '0' }, { id: 301, type: 'S', sprite: 13, state: '0' }]);
  assert.strictEqual(stateAt(2), '2', 'luminária no tamanho da cópia');
  assert.strictEqual(srv.uses.length, 2, 'usou 2 vezes (a cadeira já estava certa): ' + J(srv.uses));
  assert.ok(logs.some((l) => l.includes('Estado certo: 1')), J(logs));

  // 2) estado 3 no inventário, a cópia quer 1: 3 → 0 (deu a volta: aprende 4 estados) → 1
  logs = await run([lamp(2, '1')], [{ id: 310, type: 'S', sprite: 31, state: '3' }]);
  assert.strictEqual(stateAt(2), '1');
  assert.strictEqual(api.paste.states()[31].n, 4, 'aprendeu que a luminária tem 4 estados: ' + J(api.paste.states()[31]));

  // 3) já sabendo: do 0 ao 3 usa exatamente 3 vezes; estado que não existe (7) nem tenta
  logs = await run([lamp(2, '3'), lamp(4, '7')], [{ id: 320, type: 'S', sprite: 31, state: '0' }, { id: 321, type: 'S', sprite: 31, state: '0' }]);
  assert.strictEqual(stateAt(2), '3');
  // (a colagem agrupa por estado, então o item do inventário de cada lugar pode mudar: confere pelo lugar)
  const idEm = (x) => srv.roomItems.find((o) => o.x === x).id;
  assert.strictEqual(srv.uses.filter((id) => id === idEm(2)).length, 3, 'exatamente 3 vezes');
  assert.strictEqual(srv.uses.filter((id) => id === idEm(4)).length, 0, 'o estado 7 não existe: nem usou');
  assert.ok(logs.some((l) => /não consegui: 1/.test(l)), J(logs));

  // 4) guardado no navegador (vale para as próximas vezes), com a altura de cada estado vista
  await sleep(1600);
  const saved = JSON.parse(mem.get('copiadorDeQuarto.estados.v1'));
  assert.strictEqual(saved[31].n, 4);
  assert.ok(Object.keys(saved[31].h).length >= 1, J(saved[31]));

  // 5) mobi que não muda ao usar: tenta uma vez e segue (sem travar)
  logs = await run([{ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x: 6, y: 2, z: 0, rot: 0, state: '1' }], [{ id: 330, type: 'S', sprite: 13, state: '0' }]);
  assert.strictEqual(srv.uses.length, 1, 'uma tentativa só');
  assert.ok(logs.some((l) => /não consegui: 1 \(Cadeira/.test(l)), J(logs));

  console.log('OK: estados dos mobis (usar até ficar igual) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
