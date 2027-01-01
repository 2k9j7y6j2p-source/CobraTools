// "Comprar o que falta" no próprio quarto copiado: os mobis de outra pessoa que estão no lugar entram na compra
// (antes contavam como prontos e só comprava "alguns"). E com a oferta conhecida, a marca antiga de "não está à venda"
// não impede a compra.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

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
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
    location: { host: 'www.habblet.city' },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  const P = api.paste, S = api.state;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  // o quarto de outra pessoa (dono 7): 3 cadeiras e 1 mesa; copio e, ali mesmo, mando comprar o que falta
  const items = [
    { id: 1, sprite: 13, x: 2, y: 2, z: 0, rot: 0, owner: 7, state: '0' }, { id: 2, sprite: 13, x: 3, y: 2, z: 0, rot: 0, owner: 7, state: '0' },
    { id: 3, sprite: 13, x: 4, y: 2, z: 0, rot: 0, owner: 7, state: '0' }, { id: 4, sprite: 20, x: 2, y: 3, z: 0, rot: 0, owner: 7, state: '' }];
  send(packet(2031, (w) => w.str('model_custom').int(500)), room.heightmap,
    packet(1778, (w) => { w.int(1).int(7).str('dono').int(items.length); items.forEach((it) => floorItem(w, it)); }), packet(1369, (w) => w.int(0).int(0)));
  P.saveCurrentRoom();
  const srv = fakeServer(ws);
  srv.roomId = 500;
  srv.inventory = [];
  S.catalog.offers['floor:13'] = { pageId: 10, offerId: 1, credits: 3, points: 0, pointsType: 0, bundle: true, count: 1 };
  S.catalog.offers['floor:20'] = { pageId: 10, offerId: 2, credits: 5, points: 0, pointsType: 0, bundle: true, count: 1 };
  S.catalog.missing['floor:20'] = Date.now(); // marca antiga de "não está à venda"
  const logs = [];
  await P.buyForCopy(P.makeCtx({ buyMode: 'always', applyPlan: false, purchaseDelay: 1, catalogDelay: 0, inventoryTimeout: 500, catalogTimeout: 300,
    log: (m) => logs.push(m), confirm: () => true }));
  const comprou = srv.purchases.reduce((n, p) => n + p.amount, 0);
  assert.strictEqual(comprou, 4, 'comprou os 4 da cópia, mesmo estando no lugar (de outra pessoa): ' + JSON.stringify(logs));
  assert.ok(srv.purchases.some((p) => p.sprite === 20), 'a mesa com oferta conhecida foi comprada apesar da marca antiga');
  assert.ok(logs.some((l) => /são de outra pessoa: entram na compra/.test(l)), 'avisa no registro');
  console.log('OK: comprar no quarto copiado compra tudo (os de outra pessoa entram) e a marca antiga não impede.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
