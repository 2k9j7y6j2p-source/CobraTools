'use strict';
// O que o hotel avisa enquanto você está no quarto, nos formatos que o jogo lê hoje (v=3681).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
require('./regressao/ambiente.js');
const { furnidata, packet, floorItem, wallItem } = require('./regressao/fake-packets.js');
const code = fs.readFileSync('legacy/copiador-de-quarto.user.js', 'utf8');

class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send() {}
}
const PLANTA = ['xxxxxxxxxx', 'x000000000', '0000000000', 'x000000000', 'x000000000', 'x000000000'];
const manda = (ws, ...ps) => { for (const p of ps) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
const cadeira = (id, x, y, mais = {}) => ({ id, sprite: 13, x, y, z: 0, rot: 2, owner: 7, state: '0', ...mais });

// pacotes como o hotel manda
const alturas = (...qs) => packet(558, (w) => { w.int(qs.length); for (const [x, y, v] of qs) { w.parts.push(Uint8Array.of(x, y)); w.short(v); } });
const estados = (...ms) => packet(1453, (w) => { w.int(ms.length); for (const [id, v] of ms) w.int(id).int(0).str(v); });
const retirados = (...ids) => packet(402, (w) => { w.int(ids.length); ids.forEach((i) => w.int(i)); w.int(7); });
const moveMobi = (w, id, [x, y, z], [nx, ny, nz], rot) => w.int(1).int(x).int(y).int(nx).int(ny).str(String(z)).str(String(nz)).int(id).int(500).int(rot);
const moveBoneco = (w, idx, [x, y, z], [nx, ny, nz], corpo) => w.int(0).int(x).int(y).int(nx).int(ny).str(String(z)).str(String(nz)).int(idx).int(1).int(500).int(corpo).int(corpo);
const viraBoneco = (w, idx, corpo) => w.int(3).int(idx).int(corpo).int(corpo);

async function quarto(mobis) {
  const ctx = {
    console: { ...console, warn() {}, info() {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await new Promise((r) => setTimeout(r, 10));
  const ws = new ctx.WebSocket('wss://hotel');
  manda(ws, packet(2725, (w) => w.int(1).str('eu')),
    packet(2031, (w) => w.str('model_custom').int(555)),
    packet(1301, (w) => w.bool(true).int(-1).str(PLANTA.join('\r') + '\r')),
    packet(2753, (w) => { w.int(10).int(60); PLANTA.forEach((l) => [...l].forEach((c) => w.short(c === 'x' ? 32767 : 0))); }),
    packet(1778, (w) => { w.int(1).int(7).str('dono').int(mobis.length); mobis.forEach((m) => floorItem(w, m)); }),
    packet(1369, (w) => { w.int(1).int(7).str('dono').int(1); wallItem(w, { id: 201, sprite: 4001, loc: ':w=0,3 l=12,30 r', owner: 7, state: '1' }); }));
  const api = ctx.__roomCopier;
  return { ws, S: api.state, O: api.paste.floorObserve, api };
}

test('altura dos quadrados: a quantidade vem em 4 bytes e vários quadrados mudam juntos', async () => {
  const { ws, S } = await quarto([]);
  manda(ws, alturas([3, 3, 512], [4, 3, 640]));
  assert.equal(S.floorObs.stack.values[33], 512);
  assert.equal(S.floorObs.stack.values[34], 640);
  manda(ws, alturas([3, 3, 0]));
  assert.equal(S.floorObs.stack.values[33], 0);
});

test('mobis que mudam de estado em grupo', async () => {
  const { ws, S, api } = await quarto([cadeira(101, 3, 3), cadeira(102, 4, 3)]);
  manda(ws, estados([101, '2'], [102, '1'], [999, '5']));
  assert.equal(S.floor.get(101).state, '2');
  assert.equal(S.floor.get(102).state, '1');
  assert.equal(S.floor.has(999), false);
  assert.ok(api);
});

test('wired move mobis: posição, altura e giro novos; o quadrado antigo fica livre', async () => {
  const { ws, S, O } = await quarto([cadeira(101, 3, 3), cadeira(102, 4, 4)]);
  assert.equal(O.tileObs(3, 3).furni, true);
  manda(ws, packet(360, (w) => { w.int(2); moveMobi(w, 101, [3, 3, 0], [6, 2, 1.5], 4); moveMobi(w, 999, [1, 1, 0], [2, 2, 0], 0); }));
  const o = S.floor.get(101);
  assert.deepEqual([o.x, o.y, o.z, o.rot], [6, 2, 1.5, 4]);
  assert.equal(O.tileObs(3, 3).furni, false);
  assert.equal(O.tileObs(6, 2).furni, true);
  assert.equal(S.floor.get(102).x, 4);
  assert.equal(S.floor.has(999), false);
});

test('wired move e vira bonecos no mesmo aviso', async () => {
  const { ws, S } = await quarto([cadeira(101, 3, 3)]);
  manda(ws, packet(1640, (w) => w.int(1).int(7).int(2).int(2).str('0.0').int(2).int(2).str('')));
  manda(ws, packet(360, (w) => { w.int(3); moveBoneco(w, 7, [2, 2, 0], [5, 4, 1], 6); moveMobi(w, 101, [3, 3, 0], [4, 3, 0], 2); viraBoneco(w, 7, 4); }));
  const u = S.floorObs.units.get(7);
  assert.deepEqual([u.x, u.y, u.z, u.dir], [5, 4, 1, 4]);
  assert.equal(S.floor.get(101).x, 4);
});

test('rolo também libera o quadrado antigo', async () => {
  const { ws, O } = await quarto([cadeira(101, 3, 3)]);
  assert.equal(O.tileObs(3, 3).furni, true);
  manda(ws, packet(3207, (w) => w.int(3).int(3).int(4).int(3).int(1).int(101).str('0.0').str('0.0').int(0)));
  assert.equal(O.tileObs(3, 3).furni, false);
  assert.equal(O.tileObs(4, 3).furni, true);
});

test('vários mobis retirados de uma vez somem da lista', async () => {
  const { ws, S } = await quarto([cadeira(101, 3, 3), cadeira(102, 4, 3), cadeira(103, 5, 3)]);
  manda(ws, retirados(101, 103));
  assert.deepEqual([...S.floor.keys()], [102]);
});

test('mobi de parede que mudou: com e sem o nome do dono no fim', async () => {
  const { ws, S } = await quarto([]);
  const item = { id: 201, sprite: 4001, loc: ':w=2,0 l=5,40 l', owner: 7, state: '3' };
  manda(ws, packet(2009, (w) => { wallItem(w, item); w.str('dono'); }));
  assert.equal(S.wall.get(201).state, '3');
  assert.equal(S.wall.get(201).pos.side, 'l');
  manda(ws, packet(2009, (w) => wallItem(w, { ...item, state: '4' })));
  assert.equal(S.wall.get(201).state, '4');
});

test('aviso cortado ou com formato estranho não estraga o que já foi lido', async () => {
  const { ws, S } = await quarto([cadeira(101, 3, 3)]);
  const corta = (p) => { const c = p.slice(0, -2); new DataView(c.buffer).setInt32(0, c.length - 4); return c; };
  manda(ws, corta(estados([101, '2'], [101, '3'])), corta(retirados(101)), corta(alturas([3, 3, 512])),
    packet(360, (w) => { w.int(2); moveMobi(w, 101, [3, 3, 0], [6, 2, 0], 0); w.int(9).int(1); }));
  const o = S.floor.get(101);
  assert.deepEqual([o.x, o.y, o.state], [3, 3, '0']);
  assert.equal(S.floorObs.stack.values[33], 0);
});
