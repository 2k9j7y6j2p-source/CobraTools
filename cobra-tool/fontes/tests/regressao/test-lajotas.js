// Lajotas: marcar no jogo mostra uma lajota de prévia só para você (o hotel não recebe nada) e "cobrir" coloca Lajota
// Andável (2x2 onde os 4 quadrados têm a mesma altura) e põe cada uma na altura do piso do quadrado (pacote 3839).
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}

(async () => {
  const mem = new Map();
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true,
    location: { host: 'www.habblet.city' },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  api.ingestFurnidata(JSON.stringify({ roomitemtypes: { furnitype: [
    { id: 8001, classname: 'tile_walk_magic', name: 'Lajota Andável 1x1', xdim: 1, ydim: 1 },
    { id: 8002, classname: 'tile_walk_magic2', name: 'Lajota Andável 2x2', xdim: 2, ydim: 2 }] } }), 'lajotas.json');
  const ws = new ctx.WebSocket('wss://hotel');
  const fromCopier = [];
  ws.addEventListener('message', async (e) => {
    if (!e.fromCopier) return;
    const buf = e.data instanceof ArrayBuffer ? e.data : await e.data.arrayBuffer();
    fromCopier.push(new DataView(buf).getInt16(4));
  });
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  // piso: x1..x2 na altura 0, x3..x4 na altura 1
  const HM = 'xxxxx\rx0011\rx0011\rx0000\r';
  send(packet(2031, (w) => w.str('model_custom').int(999)), packet(1301, (w) => w.bool(true).int(-1).str(HM)),
    packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.heightmap = HM.replace(/\r$/, '');
  srv.inventory = [];
  for (let i = 0; i < 6; i++) srv.inventory.push({ id: 700 + i, type: 'S', sprite: 8001, state: '' });
  srv.inventory.push({ id: 710, type: 'S', sprite: 8002, state: '' }, { id: 711, type: 'S', sprite: 8002, state: '' });
  const stack = [];
  const base = ws.onServer;
  ws.onServer = (buf) => {
    const dv = new DataView(new Uint8Array(buf).buffer, new Uint8Array(buf).byteOffset);
    if (dv.getInt16(4) === 3839) { // controle da lajota: muda a altura e o hotel avisa
      const id = dv.getInt32(6), h = dv.getInt32(10);
      stack.push([id, h]);
      const o = srv.roomItems.find((i) => i.id === id);
      if (o) { o.z = h / 100; setTimeout(() => send(packet(3776, (w) => floorItem(w, { ...o, owner: 1 }))), 3); }
      return;
    }
    base(buf);
  };
  const L = api.paste.floorObserve.lajotas;
  // marcar no jogo: 2x2 em x1..2 y1..2 (altura 0) + x3..4 y1..2 (altura 1) + x1 y3
  const sent0 = srv.sent.length;
  for (const [x, y] of [[1, 1], [2, 1], [1, 2], [2, 2], [3, 1], [4, 1], [3, 2], [4, 2], [1, 3], [2, 3]]) L.tile(x, y);
  L.tile(2, 3); // desmarca
  await sleep(30);
  assert.strictEqual(L.previews.size, 9, '9 prévias');
  assert.strictEqual(fromCopier.filter((h) => h === 1534).length, 10, 'as prévias foram só para o seu jogo (mobi de chão falso)');
  assert.ok(fromCopier.includes(2703), 'desmarcar tira a prévia');
  assert.strictEqual(srv.sent.length, sent0, 'o hotel não recebeu nada ao marcar');
  // cobrir na altura do piso
  const keys = new Set(api.state.lvPick);
  const r = await L.put(keys, 'piso', true, { confirm: () => true, ctx: { placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300, inventoryTimeout: 500, commandDelay: 1 } });
  const laj = srv.roomItems.filter((o) => o.sprite === 8001 || o.sprite === 8002);
  assert.strictEqual(r.total, 3, '2 lajotas 2x2 (cada bloco plano) + 1 de 1x1: ' + JSON.stringify(r));
  assert.strictEqual(laj.filter((o) => o.sprite === 8002).length, 2, 'as duas 2x2 do inventário entraram');
  const byPos = Object.fromEntries(laj.map((o) => [o.x + ',' + o.y, o]));
  assert.ok(byPos['1,1'] && byPos['3,1'] && byPos['1,3'], 'lajotas nos lugares: ' + JSON.stringify(Object.keys(byPos)));
  const alt = Object.fromEntries(stack.map(([id, h]) => [srv.roomItems.find((o) => o.id === id).x + ',' + srv.roomItems.find((o) => o.id === id).y, h]));
  assert.strictEqual(alt['1,1'], 0, 'no piso 0');
  assert.strictEqual(alt['3,1'], 100, 'no piso 1 (altura × 100)');
  assert.strictEqual(L.previews.size, 0, 'as prévias saíram quando as de verdade entraram');
  assert.ok(!srv.sent.includes(875), 'o floor do quarto não mudou');
  console.log('OK: lajotas marcadas no jogo (só você vê) e cobertas na altura do piso de cada quadrado.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
