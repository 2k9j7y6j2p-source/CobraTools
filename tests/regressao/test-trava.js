const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet } = require('./fake-packets.js');

// Não existe mais trava nem VIP: qualquer nick usa tudo.
// Uso: node testes/test-trava.js publicar/copiador-de-quarto.user.js
const src = fs.readFileSync(process.argv[2], 'utf8');

function abrir(nick, mem = new Map()) {
  class FakeWS extends EventTarget {
    constructor(url) { super(); this.url = url; this.readyState = 1; this.sent = []; }
    send(d) { this.sent.push(d); }
  }
  const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const ctx = {
    console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, localStorage, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...chunks) => { for (const c of chunks) ws.dispatchEvent(new MessageEvent('message', { data: c.slice().buffer })); };
  const id = { cobra: 7, martinha: 8, construtora: 9 }[nick.toLowerCase()] || 10;
  send(packet(2725, (w) => w.int(id).str(nick)));
  send(packet(2031, (w) => w.str('model_a').int(42)));
  return { S: ctx.__roomCopier.state, api: ctx.__roomCopier, ws, send, mem };
}

(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const nicks = ['Cobra', '@Construtora', 'Halloween', 'qualquerum'];
  for (const nick of nicks) {
    const a = abrir(nick);
    await sleep(20);
    assert.strictEqual(a.S.bloqueado, false, nick + ' não é bloqueado');
    assert.strictEqual(a.S.liberado, true, nick + ' usa o plugin');
    assert.strictEqual(a.S.nivel, 'total', nick + ' tem tudo');
    assert.strictEqual(a.S.room.id, 42, 'e o plugin lê o quarto');
    const n0 = a.ws.sent.length;
    a.ws.send(new Uint8Array([0, 0, 0, 2, 0, 1]).buffer);
    assert.strictEqual(a.ws.sent.length, n0 + 1, 'o que o jogo manda continua chegando ao hotel');
    const b = abrir(nick, a.mem);
    await sleep(20);
    assert.strictEqual(b.S.nivel, 'total', nick + ' continua com tudo ao abrir de novo');
  }
  console.log('ok: qualquer nick usa tudo, sem lista de acesso');
  process.exit(0);
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
