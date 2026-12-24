// Os ⭐ PERSONALIZADOS que vêm com o script entram na lista do wired (uma vez só; se apagar, não voltam).
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function abrir(mem) {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Response, DecompressionStream, atob, Promise, setTimeout, clearTimeout, URL,
    WebSocket: class extends EventTarget {}, fetch: async () => new Response('{}'), XMLHttpRequest: class { open() {} }, confirm: () => true,
    location: { host: 'www.habblet.city' },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.__roomCopier;
}

(async () => {
  const mem = new Map();
  let api = abrir(mem);
  await sleep(200);
  const nomes = api.state.wcopies.map((c) => c.name);
  assert.ok(nomes.includes('SISTIRO1') && nomes.includes('SISGEMAS WIREDS [2] COL'), 'os personalizados entraram: ' + nomes.join(', '));
  assert.strictEqual(api.state.wcopies.length, 4);
  const sys = api.paste.floorObserve.wired.systems().filter((s) => s.g === '⭐ PERSONALIZADOS');
  assert.strictEqual(sys.length, 4, 'aparecem no Pedir e montar');
  // uma cópia com grupo próprio aparece nesse grupo, e não em ⭐ PERSONALIZADOS
  api.state.wcopies[0].grupo = 'Labirintos';
  const grupos = api.paste.floorObserve.wired.systems().filter((s) => s.copia).map((s) => s.g);
  assert.strictEqual(grupos.filter((g) => g === 'Labirintos').length, 1, 'a cópia entra no grupo dela');
  assert.strictEqual(grupos.filter((g) => g === '⭐ PERSONALIZADOS').length, 3, 'as outras continuam em PERSONALIZADOS');
  delete api.state.wcopies[0].grupo;
  // apaguei um: ao abrir de novo ele não volta
  api.state.wcopies = api.state.wcopies.filter((c) => c.name !== 'SISTIRO1');
  mem.set('copiadorDeQuarto.copiaWired.v1.lista', JSON.stringify(api.state.wcopies));
  api = abrir(mem);
  await sleep(200);
  assert.strictEqual(api.state.wcopies.length, 3, 'o apagado não voltou');
  console.log('OK: os wired personalizados vêm com o script e aparecem em ⭐ PERSONALIZADOS (e o que você apaga não volta).');
})().catch((e) => { console.error(e); process.exit(1); });
