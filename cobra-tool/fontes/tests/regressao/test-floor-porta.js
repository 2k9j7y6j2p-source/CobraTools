// Pôr o floor da cópia antes de colar (também no "colocar mobis"); sem piso novo: a porta é um quadrado que já existe.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer } = require('./fake-packets.js');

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
  const hm = (rows) => packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r'));

  // a cópia (sem a porta): floor 3x3; cadeiras em tudo menos x=3 y=3
  const copyRows = ['xxxxx', 'x000x', 'x000x', 'x000x', 'xxxxx'];
  const chair = (x, y) => ({ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x, y, z: 0, rot: 0, state: '0' });
  const floor = [];
  for (let y = 1; y <= 3; y++) for (let x = 1; x <= 3; x++) if (!(x === 3 && y === 3)) floor.push(chair(x, y));
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: copyRows.join('\r'), floorExact: true }, floor, wall: [] }));

  // o meu quarto tem outro floor
  const mine = ['xxxxx', 'x0000', 'x0000', 'xxxxx', 'xxxxx'];
  send(packet(2031, (w) => w.str('model_custom').int(999)), hm(mine), packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.heightmap = mine.join('\r');
  srv.inventory = floor.map((f, i) => ({ id: 300 + i, type: 'S', sprite: 13, state: '0' }));
  const logs = [];
  const opts = { buyMode: 'never', planTimeout: 1000, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: (m) => logs.push(m), confirm: () => true };

  // "3. colocar mobis" (com a opção ligada, o padrão): põe o floor da cópia antes
  await P.placeWithFloor(P.makeCtx(opts));
  assert.strictEqual(srv.planSaves.length, 1, 'aplicou o floor antes de colocar: ' + J(logs));
  const save = srv.planSaves[0];
  assert.strictEqual(J(save.map.split('\r')), J(copyRows), 'o floor da cópia, igual (sem piso novo)');
  assert.strictEqual(J(save.door.slice(0, 2)), J([3, 3]), 'porta no quadrado livre da borda: ' + J(save.door));
  assert.strictEqual(srv.roomItems.filter((o) => o.x != null).length, 8, 'os mobis entraram depois do floor');

  // com a opção desligada: não mexe no floor
  srv.planSaves.length = 0;
  srv.heightmap = mine.join('\r');
  srv.roomItems = [];
  srv.inventory = floor.map((f, i) => ({ id: 400 + i, type: 'S', sprite: 13, state: '0' }));
  send(packet(2031, (w) => w.str('model_custom').int(999)), hm(mine), packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  await P.pasteAll(P.makeCtx({ ...opts, applyPlan: false }));
  assert.strictEqual(srv.planSaves.length, 0, 'desligado: não mexe no floor');

  console.log('OK: floor da cópia antes de colar, sem piso novo, passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
