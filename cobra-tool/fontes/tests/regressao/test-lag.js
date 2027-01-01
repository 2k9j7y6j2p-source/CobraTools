// Lag do hotel: o mobi entra depois que o plugin desistiu de esperar. Não pode repetir o mesmo mobi do
// inventário (falha em sequência) nem colocar de novo na segunda tentativa (duplicado).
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
  const chairs = [2, 3, 4, 5, 6].map((x) => ({ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x, y: 2, z: 0, rot: 0, state: '0' }));
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor: chairs, wall: [] }));
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.inventory = [0, 1, 2, 3, 4, 5].map((i) => ({ id: 500 + i, type: 'S', sprite: 13, state: '0' }));
  srv.slowNext = 2;      // as duas primeiras entram atrasadas
  srv.slowMs = 450;      // mais que o tempo de espera do plugin (300 ms)
  const logs = [];
  await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: (m) => logs.push(m), confirm: () => true }));
  await sleep(600);
  const placed = srv.roomItems.filter((o) => o.x != null).map((o) => o.x).sort();
  assert.strictEqual(J(placed), J([2, 3, 4, 5, 6]), 'cada cadeira uma vez, sem repetir: ' + J(placed));
  assert.ok(logs.some((l) => l.includes('entraram com atraso')), J(logs));
  assert.ok(!logs.some((l) => l.includes('Não consegui colocar')), 'nenhuma falha: ' + J(logs));
  assert.strictEqual(srv.inventory.length, 1, 'sobrou uma cadeira no inventário');

  // mobi em cima da porta do quarto: o hotel nem responde; pula na hora, sem esperar
  send(packet(1664, (w) => w.int(7).int(2).int(2)));
  P.setCopy(P.normalizeCopy({ room: { id: 2, heightmap: null }, floor: [{ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x: 7, y: 2, z: 0, rot: 0, state: '0' }], wall: [] }));
  srv.inventory.push({ id: 600, type: 'S', sprite: 13, state: '0' });
  const before = srv.packets.length;
  const r2 = await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: () => {}, confirm: () => true }));
  assert.ok(r2.skipped.some(([t, why]) => t.x === 7 && /porta/.test(why)), J(r2.skipped.map(([, w]) => w)));
  assert.ok(!srv.packets.slice(before).some((p) => p.header === 1258), 'nem tentou colocar');

  // o hotel nunca responde sobre 2 lugares: esses mobis voltam para a fila (tenta de novo no fim) e não somem
  P.setCopy(P.normalizeCopy({ room: { id: 3, heightmap: null }, floor: [2, 3, 4].map((x) => ({ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x, y: 6, z: 0, rot: 0, state: '0' })), wall: [] }));
  srv.inventory = [0, 1, 2].map((i) => ({ id: 700 + i, type: 'S', sprite: 13, state: '0' }));
  srv.silentAt = [[2, 6], [3, 6]];
  srv.habbletUp = true; // a segunda tentativa vai com :up 0
  srv.stickyMode = 'place';
  const b3 = srv.packets.length;
  const r3 = await P.pasteAll(P.makeCtx({ buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 200, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: () => {}, confirm: () => true }));
  const tries = srv.packets.slice(b3).filter((p) => p.header === 1258).length;
  assert.strictEqual(srv.roomItems.filter((o) => o.y === 6).length, 1, 'a cadeira do lugar bom entrou');
  assert.strictEqual(tries, 5, 'tentou de novo os 2 sem resposta: ' + tries);
  assert.strictEqual(J(r3.fail.map(([t, w]) => [t.x, w.text])), J([[2, 'o hotel não respondeu'], [3, 'o hotel não respondeu']]), 'contam como falha, não como “não tenho”');
  assert.strictEqual(r3.ignored, 0);
  assert.strictEqual(srv.inventory.length, 2, 'as duas cadeiras continuam no inventário');
  assert.ok(srv.commands.includes(':up 0'), 'a segunda tentativa foi com :up 0: ' + J(srv.commands));

  console.log('OK: lag do hotel (mobi que entra atrasado) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
