// Login e trava da função floor. Uso: node testes/test-login.js copiador-de-quarto.user.js
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8').replace('const LOGIN_ON = false', 'const LOGIN_ON = true') /* login desligado no app por enquanto */;
const J = (v) => JSON.stringify(v);
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send() {}
}
const disk = new Map(); // localStorage compartilhado entre "recarregamentos"
function boot() {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout,
    URL, MessageEvent, btoa, atob, crypto: globalThis.crypto,
    localStorage: { getItem: (k) => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => disk.set(k, String(v)), removeItem: (k) => disk.delete(k) },
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...c) => c.forEach((u8) => ws.dispatchEvent(new MessageEvent('message', { data: u8.slice().buffer })));
  return { api: ctx.__roomCopier, send };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let { api, send } = boot();
  const A = api.paste.auth || api.auth;
  // sem login: a função floor está travada
  assert.strictEqual(api.auth.canFloor(), false);
  await assert.rejects(api.paste.learnFloor(100), /só para contas com upgrade/);
  await assert.rejects(api.paste.copyFloorLevels(api.paste.makeCtx()), /só para contas com upgrade/);
  assert.throws(() => api.paste.floorObserve.useForReplicate(':floor {altura}'), /só para contas com upgrade/);
  // sem saber a conta do hotel, não entra
  await assert.rejects(api.auth.loginUser(), /recarregue o hotel/);
  // a conta chega do hotel → entra como grátis; floor continua travado
  send(packet(2725, (w) => w.int(42).str('Fulano')));
  await api.auth.loginUser();
  assert.strictEqual(J([api.auth.state().logged, api.auth.state().role, api.auth.state().name]), J([true, 'free', 'Fulano']));
  assert.strictEqual(api.auth.canFloor(), false);
  // código de upgrade: este app ainda não tem a chave pública do CEO
  await assert.rejects(api.auth.activateCode('abc.def'), /ainda não foi configurado/);
  // não dá para virar CEO pelo console
  assert.strictEqual(api.state.auth, undefined);
  assert.strictEqual(typeof api.auth.issueCode, 'undefined');
  assert.strictEqual(typeof api.auth.ceoLogin, 'undefined');

  // recarregar o hotel: entra de novo sozinho com a mesma conta
  ({ api, send } = boot());
  await sleep(10);
  assert.strictEqual(api.auth.state().logged, true, 'lembrou do login');
  // outra conta entra no hotel → sai do login
  send(packet(2725, (w) => w.int(43).str('Outro')));
  await sleep(10);
  assert.strictEqual(api.auth.state().logged, false);
  // sair
  send(packet(2725, (w) => w.int(42).str('Fulano')));
  await sleep(10);
  assert.strictEqual(api.auth.state().logged, true);
  api.auth.logout();
  assert.strictEqual(api.auth.state().logged, false);
  ({ api } = boot());
  await sleep(10);
  assert.strictEqual(api.auth.state().logged, false, 'depois de sair, não entra sozinho');
  console.log('OK: login e trava da função floor passaram.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
