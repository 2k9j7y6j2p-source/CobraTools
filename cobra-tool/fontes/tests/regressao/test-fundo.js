// Mobi abaixo do que o :up alcança (−25): o código para montar sobe o piso embaixo dele, coloca com :up −25 e,
// quando o floor do quarto volta, ele (e os outros do quadrado) descem junto até a altura certa.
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

  const rows = ['xxxxxxxxxx', 'x000000000', 'x000000000', 'x000000000', 'x000000000', 'x000000000', 'x000000000'];
  const chair = (x, y, z) => ({ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x, y, z, rot: 0, state: '0' });
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: rows.join('\r'), floorExact: true, door: { x: 1, y: 1, dir: 2 } },
    floor: [chair(5, 5, -27), chair(5, 5, 0), chair(6, 5, 3), chair(7, 5, -40)], wall: [] }));

  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r')),
    packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.heightmap = rows.join('\r');
  srv.stickyMode = 'place';
  srv.habbletUp = true;
  srv.inventory = [0, 1, 2, 3].map((i) => ({ id: 100 + i, type: 'S', sprite: 13, state: '0' }));

  const logs = [];
  const asked = [];
  await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: true, planTimeout: 1000, placeDelay: 1, placeTimeout: 300, commandDelay: 1,
    inventoryTimeout: 500, parkWait: 1, log: (m) => logs.push(m), confirm: (q) => { asked.push(q); return true; } }));
  await sleep(30);

  // o código para montar subiu o piso em (5,5) para 2 e em (7,5) para 15; no fim voltou para 0
  const lvl = (map, x, y) => map.split('\r')[y][x];
  assert.strictEqual(J(srv.planSaves.map((p) => [lvl(p.map, 5, 5), lvl(p.map, 7, 5), lvl(p.map, 6, 5)])), J([['2', 'f', '0'], ['0', '0', '0']]), J(srv.planSaves.map((p) => p.map)));
  assert.ok(srv.commands.includes(':up -25'), 'colocou com :up -25: ' + J(srv.commands));
  assert.ok(!srv.commands.some((c) => /:up -2[6-9]|:up -[3-9]\d/.test(c)), 'nunca mandou :up abaixo de -25: ' + J(srv.commands));
  const at = (x, y) => srv.roomItems.filter((o) => o.x === x && o.y === y).map((o) => o.z).sort((a, b) => a - b);
  assert.strictEqual(J([at(5, 5), at(6, 5), at(7, 5)]), J([[-27, 0], [3], [-40]]), 'todos na altura do original depois que o piso desceu: ' + J([at(5, 5), at(6, 5), at(7, 5)]));
  assert.ok(asked.some((q) => q.includes('piso mais alto')), J(asked));

  console.log('OK: mobis abaixo de -25 (piso sobe para montar e desce no fim) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
