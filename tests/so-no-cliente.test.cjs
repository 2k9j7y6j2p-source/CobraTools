'use strict';
// O CobraTools só pode rodar no cliente do jogo (/hotel). No login e no resto do site ele não encosta na página.
require('./regressao/ambiente.js');
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs');
const src = fs.readFileSync('legacy/copiador-de-quarto.user.js', 'utf8');

function abre(pathname, hostname = 'www.habblet.city') {
  class WS extends EventTarget { constructor() { super(); this.readyState = 1; } send() {} close() {} }
  class XHR { open() {} send() {} }
  const salvo = new Map(), fetchDaPagina = () => Promise.reject(new Error('sem rede')), open = XHR.prototype.open;
  const ctx = { console: { log() {}, warn() {}, error() {}, info() {} }, WebSocket: WS, XMLHttpRequest: XHR, EventTarget, MessageEvent, TextDecoder, TextEncoder, URL, Blob,
    location: { host: hostname, hostname, pathname }, navigation: new EventTarget(), fetch: fetchDaPagina, confirm: () => true, addEventListener() {}, removeEventListener() {},
    localStorage: { getItem: (k) => salvo.get(k) ?? null, setItem: (k, v) => salvo.set(k, String(v)), removeItem: (k) => salvo.delete(k), key: (i) => [...salvo.keys()][i] ?? null, get length() { return salvo.size; } } };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(src, ctx);
  return { ctx, salvo, intacta: () => ctx.WebSocket === WS && ctx.fetch === fetchDaPagina && XHR.prototype.open === open && !ctx.__roomCopier && !ctx.CobraArchitect,
    vai: (p) => { ctx.location.pathname = p; ctx.navigation.dispatchEvent(new Event('currententrychange')); } };
}

for (const p of ['/', '/login', '/register', '/news/2151-resgate-natalino', '/hotelaria-do-mes'.replace('hotelaria', 'noticias')]) test(`não encosta na página ${p}`, () => {
  const t = abre(p);
  assert.equal(t.intacta(), true); assert.equal(t.salvo.size, 0);
});
test('não roda nas páginas de imagens do hotel', () => assert.equal(abre('/habblet-asset-bundles/x.png', 'images.habblet.city').intacta(), true));
for (const p of ['/hotel', '/hotel/', '/hotel/room/123']) test(`roda no cliente ${p}`, () => {
  const t = abre(p);
  assert.ok(t.ctx.__roomCopier); assert.ok(t.ctx.CobraArchitect); assert.equal(t.intacta(), false);
});
test('login que vira jogo sem recarregar: entra antes de o jogo abrir a conexão', () => {
  const t = abre('/'); assert.equal(t.intacta(), true);
  t.vai('/register'); assert.equal(t.intacta(), true);
  t.vai('/hotel'); assert.ok(t.ctx.__roomCopier, 'começa no mesmo instante em que o endereço muda'); assert.ok(t.ctx.CobraArchitect);
  const primeiro = t.ctx.__roomCopier; t.vai('/'); t.vai('/hotel'); assert.equal(t.ctx.__roomCopier, primeiro, 'não começa duas vezes');
});
