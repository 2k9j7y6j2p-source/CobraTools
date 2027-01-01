// Catálogo: procura quando falta um mobi (como antes) e guarda as ofertas compactas no navegador.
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

async function boot(src, mem) {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
    location: { host: 'www.habblet.city' },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.inventory = []; // inventário vazio: precisa comprar
  return { api: ctx.__roomCopier, srv };
}
const ctxOf = (P, logs) => P.makeCtx({ buyMode: 'always', applyPlan: false, placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300,
  commandDelay: 1, inventoryTimeout: 500, catalogTimeout: 300, parkWait: 1, log: (m) => logs.push(m), confirm: () => true });
// uma cópia com uma cadeira (está à venda) e uma lâmpada dragão (LTD, não está)
const wanted = { room: { id: 1, heightmap: null }, floor: [
  { name: 'Cadeira de Plástico', classname: 'chair_plasto', spriteId: 13, x: 2, y: 2, z: 0, rot: 0, state: '0' },
  { name: 'Lâmpada Dragão', classname: 'rare_dragonlamp', spriteId: 44, x: 3, y: 2, z: 0, rot: 0, state: '0' },
], wall: [] };

(async () => {
  // 1) falta um mobi: procura no catálogo (como antes) e guarda as ofertas que viu
  const mem = new Map();
  let { api, srv } = await boot(code, mem);
  let P = api.paste;
  const logs = [];
  P.setCopy(P.normalizeCopy(wanted));
  await P.buyMissing(await P.makePlan(ctxOf(P, logs)), ctxOf(P, logs));
  const hs = srv.packets.map((p) => p.header);
  assert.ok(hs.includes(1195) && hs.includes(412), 'procurou no catálogo: ' + J(hs));
  assert.ok(hs.includes(3492), 'comprou a cadeira');
  assert.ok(logs.some((l) => l.includes('Procurando')), J(logs));
  const S = api.state;
  assert.ok(S.catalog.offers['floor:13'], J(Object.keys(S.catalog.offers)));
  assert.ok(!('full' in S.catalog), 'sem o “catálogo inteiro”');

  // 2) guardado compacto no navegador; ida e volta igual
  await sleep(1100); // o plugin guarda 1 s depois
  const saved = JSON.parse(mem.get('copiadorDeQuarto.catalogo.v1'));
  assert.strictEqual(typeof saved.offers, 'string', 'guardado compacto');
  assert.ok(saved.offers.split('\n').includes('f13|10|1|3'), saved.offers);
  const norm = (offers) => JSON.parse(J(Object.fromEntries(Object.entries(offers).map(([k, o]) => [k, { ...o, pointsType: o.points ? o.pointsType : 0 }]))));
  assert.deepStrictEqual(JSON.parse(J(P.catalog.decode(P.catalog.encode(S.catalog.offers)))), norm(S.catalog.offers), 'ida e volta');

  // 3) da segunda vez a oferta já é conhecida: compra sem procurar
  ({ api, srv } = await boot(code, mem));
  P = api.paste;
  P.setCopy(P.normalizeCopy({ ...wanted, floor: [wanted.floor[0]] }));
  const logs2 = [];
  await P.buyMissing(await P.makePlan(ctxOf(P, logs2)), ctxOf(P, logs2));
  const hs2 = srv.packets.map((p) => p.header);
  assert.ok(!hs2.includes(1195) && hs2.includes(3492), 'comprou direto com a oferta guardada: ' + J(hs2));

  // 4) catálogo guardado do jeito antigo (objeto com nome) ainda abre
  const mem3 = new Map([['copiadorDeQuarto.catalogo.v1', J({ offers: { 'floor:13': { pageId: 10, offerId: 1, credits: 3, points: 0, pointsType: 0, bundle: true, count: 1, name: 'x' } }, missing: {} })]]);
  ({ api } = await boot(code, mem3));
  assert.deepStrictEqual(JSON.parse(J(api.state.catalog.offers['floor:13'])), { pageId: 10, offerId: 1, credits: 3, points: 0, pointsType: 0, bundle: true, count: 1 });

  console.log('OK: catálogo (procura quando falta, guarda compacto) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
