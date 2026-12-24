// Catálogo grande já guardado: um mobi sem oferta não faz varrer o catálogo inteiro; compra logo o que tem oferta.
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
  const mem = new Map();
  const { api, srv } = await boot(code, mem);
  const P = api.paste, S = api.state;
  // aprende a oferta da cadeira (catálogo pequeno: procura como antes)
  P.setCopy(P.normalizeCopy(wanted));
  await P.buyMissing(await P.makePlan(ctxOf(P, [])), ctxOf(P, []));
  assert.ok(S.catalog.offers['floor:13'], 'aprendeu a cadeira');
  // catálogo "inteiro" já visto (muitas ofertas) e a lâmpada sem oferta (sem a marca de "não está à venda")
  for (let i = 0; i < 16000; i++) S.catalog.offers['floor:' + (500000 + i)] = { pageId: 1, offerId: i + 1, credits: 1, points: 0, pointsType: 0, bundle: true, count: 1 };
  for (const k of Object.keys(S.catalog.missing)) delete S.catalog.missing[k];
  srv.inventory = [];
  srv.packets.length = 0;
  srv.purchases.length = 0;
  const logs = [];
  await P.buyMissing(await P.makePlan(ctxOf(P, logs)), ctxOf(P, logs));
  const hs = srv.packets.map((p) => p.header);
  assert.ok(!hs.includes(412), 'não varreu o catálogo (a furnidata não diz a página da lâmpada): ' + J([...new Set(hs)]));
  assert.ok(srv.purchases.some((p) => p.sprite === 13), 'comprou a cadeira na hora: ' + J(srv.purchases));
  assert.ok(logs.some((l) => l.includes('Sem oferta no catálogo') && l.includes('Lâmpada')), J(logs));
  // um mobi que a furnidata diz onde está (offerid → índice): abre só aquela página e compra
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor: [
    { name: 'Regulador de Luz', classname: 'room_dimmer_x', spriteId: 55, x: 2, y: 2, z: 0, rot: 0, state: '0' }], wall: [] }));
  delete S.catalog.offers['floor:55']; // ainda não sei a oferta (a primeira compra viu o catálogo pequeno inteiro)
  srv.inventory = [];
  srv.packets.length = 0;
  srv.purchases.length = 0;
  const logs2 = [];
  await P.buyMissing(await P.makePlan(ctxOf(P, logs2)), ctxOf(P, logs2));
  const pages = srv.packets.filter((p) => p.header === 412).length;
  assert.strictEqual(pages, 1, 'abriu só a página do regulador: ' + J(logs2));
  assert.ok(srv.purchases.some((p) => p.sprite === 55), 'comprou o regulador: ' + J(srv.purchases));
  console.log('OK: catálogo grande guardado: compra na hora, sem varrer o catálogo; o que a furnidata diz onde está, abre só aquela página.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
