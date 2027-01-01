// "Carregar o resto do catálogo": abre só as páginas do índice com mobis que o app ainda não conhece, guarda as ofertas,
// não abre de novo as que já viu, e a aba Catálogo lista os mobis com preço.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer } = require('./fake-packets.js');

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
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  const C = api.paste.catalog;
  const r = await C.loadAll({ delay: 0 });
  const pages = srv.packets.filter((p) => p.header === 412).length;
  assert.strictEqual(pages, 2, 'abriu as 2 páginas que têm mobis (a página sem ofertas fica): ' + JSON.stringify(r));
  const S = api.state;
  for (const k of ['floor:13', 'floor:20', 'floor:31', 'floor:55']) assert.ok(S.catalog.offers[k], 'aprendeu ' + k);
  assert.ok(r.novas >= 4, 'contou as ofertas novas: ' + JSON.stringify(r));
  // de novo: tudo já visto, não abre nada
  srv.packets.length = 0;
  await C.loadAll({ delay: 0 });
  assert.strictEqual(srv.packets.filter((p) => p.header === 412).length, 0, 'não abre de novo as páginas já vistas');
  const html = C.html('cadeira');
  assert.ok(html.includes('Cadeira de Plástico') && html.includes('3 moedas') && html.includes('Página 10'), 'a aba Catálogo lista com preço e página');
  assert.ok(!C.html('cadeira').includes('Regulador'), 'o filtro funciona');
  await sleep(1200);
  assert.ok(mem.has('copiadorDeQuarto.catalogo.v1'), 'sem IndexedDB, guarda no localStorage');
  console.log('OK: carregar o resto do catálogo abre só as páginas que faltam e a aba Catálogo lista os mobis.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
