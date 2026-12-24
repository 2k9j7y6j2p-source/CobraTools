// Mudo (anti-flood do hotel): o :up não vai. Antes de mandar, espera passar; se o hotel não responde nunca, para.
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
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor: [
    { name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x: 2, y: 2, z: 0, rot: 0, state: '0' },
    { name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x: 3, y: 2, z: 1.5, rot: 0, state: '0' },
  ], wall: [] }));
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  const enter = () => send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  enter();
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.stickyMode = 'place';
  srv.habbletUp = true;
  const logs = [];
  const opts = { buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1,
    log: (m) => logs.push(m), confirm: () => true };
  const reset = () => {
    srv.roomItems = [];
    srv.inventory = [{ id: 70, type: 'S', sprite: 13, state: '0' }, { id: 71, type: 'S', sprite: 13, state: '0' }];
    srv.commands.length = 0;
    logs.length = 0;
    enter();
  };
  const zs = () => srv.roomItems.filter((o) => o.x != null).map((o) => [o.x, o.z]).sort((a, b) => a[0] - b[0]);

  // 1) o hotel deixa mudo bem no :up: espera passar e manda de novo
  reset();
  srv.floodNext = true;
  await P.pasteAll(P.makeCtx(opts));
  assert.strictEqual(J(zs()), J([[2, 0], [3, 1.5]]), 'cadeira de cima na altura certa: ' + J(zs()));
  assert.strictEqual(srv.commands.filter((c) => c === ':up 1.5').length, 2, 'mandou de novo depois do mudo: ' + J(srv.commands));
  assert.ok(logs.some((l) => l.includes('deixou você mudo')), J(logs));

  // 2) já estava mudo antes de começar (você falou rápido): espera antes do primeiro :up
  reset();
  await sleep(50);
  send(packet(566, (w) => w.int(1)));
  const t0 = Date.now();
  await P.pasteAll(P.makeCtx(opts));
  assert.ok(Date.now() - t0 >= 1000, 'esperou o mudo passar');
  assert.ok(logs.some((l) => l.includes('você está mudo por')), J(logs));
  assert.strictEqual(J(zs()), J([[2, 0], [3, 1.5]]));

  // 3) mudo de vez (o hotel não responde o :up): para, sem colocar na altura errada
  reset();
  srv.mute = true;
  await P.pasteAll(P.makeCtx(opts));
  assert.strictEqual(J(zs()), J([[2, 0]]), 'só a do chão; a de cima não entrou em altura errada: ' + J(zs()));
  assert.ok(logs.some((l) => l.includes('você está mudo?') && l.includes('Parei')), J(logs));
  srv.mute = false;

  console.log('OK: mudo (anti-flood) antes do :up passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
