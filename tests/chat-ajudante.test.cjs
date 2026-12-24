'use strict';
// Ajudante do chat (chat-vinipetter.user.js): ritmo das buscas, aba em segundo plano e pedidos que não voltam.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict'), { test } = require('node:test');
const codigo = fs.readFileSync(process.env.AJUDANTE || path.join(__dirname, '../chat-vinipetter.user.js'), 'utf8');

function mundo() {
  let agora = 0, seq = 0;
  const timers = new Map(), pedidos = [], avisos = [];
  const doc = new EventTarget();
  doc.hidden = false;
  for (const n of ['mensagens', 'voz', 'resposta', 'pronto']) doc.addEventListener('vinichat:' + n, (e) => avisos.push([n, JSON.parse(e.detail)]));
  const w = { segura: false, presos: [] };
  const guardado = new Map();
  vm.runInNewContext(codigo, {
    document: doc, CustomEvent, Uint8Array, crypto, JSON, Promise, RegExp, Math, Array, setTimeout: (f, ms) => { timers.set(++seq, { f, em: agora + ms }); return seq; },
    clearTimeout: (id) => timers.delete(id), GM_getValue: (k, d) => (guardado.has(k) ? guardado.get(k) : d), GM_setValue: (k, v) => guardado.set(k, v),
    GM_xmlhttpRequest: (o) => {
      pedidos.push(o.url.replace('https://chatdoscrip.shardweb.app', '').split('?')[0]);
      const responde = () => o.onload({ status: 200, responseText: JSON.stringify({ mensagens: [], voz: null }) });
      if (w.segura) w.presos.push({ o, responde }); else queueMicrotask(responde);
    },
  });
  const solta = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  return Object.assign(w, {
    doc, pedidos, avisos, solta,
    manda: async (n, d) => { doc.dispatchEvent(new CustomEvent('vinichat:' + n, { detail: JSON.stringify(d || {}) })); await solta(); },
    aba: async (hidden) => { doc.hidden = hidden; doc.dispatchEvent(new Event('visibilitychange')); await solta(); },
    anda: async (ms) => {
      const fim = agora + ms;
      for (;;) {
        const prox = [...timers].sort((a, b) => a[1].em - b[1].em)[0];
        if (!prox || prox[1].em > fim) break;
        agora = prox[1].em; timers.delete(prox[0]); prox[1].f(); await solta();
      }
      agora = fim;
    },
    conta: (p) => pedidos.filter((x) => x === p).length,
  });
}
const MSG = '/app-chat/mensagens', VOZ = '/app-chat/voz';

test('janela aberta: busca rápido; aba escondida: ritmo de janela fechada e sem voz', async () => {
  const w = mundo();
  await w.manda('ola'); await w.manda('modo', { aberto: true });
  w.pedidos.length = 0; await w.anda(60000);
  assert.ok(w.conta(MSG) >= 22, 'na frente continua rápido: ' + w.conta(MSG));
  assert.equal(w.conta(VOZ), 3);
  await w.aba(true); await w.anda(20000);
  w.pedidos.length = 0; await w.anda(60000);
  assert.ok(w.conta(MSG) >= 4 && w.conta(MSG) <= 6, 'escondida: ' + w.conta(MSG));
  assert.equal(w.conta(VOZ), 0, 'escondida não pergunta da voz');
  w.pedidos.length = 0; await w.aba(false);
  assert.equal(w.conta(MSG), 1, 'voltou para a aba: atualiza na hora');
  assert.equal(w.conta(VOZ), 1);
  await w.anda(60000);
  assert.ok(w.conta(MSG) >= 22, 'e volta a ser rápido');
});

test('pedido cancelado pelo navegador não trava o chat', async () => {
  const w = mundo();
  w.segura = true; await w.manda('ola');
  for (const p of w.presos) (p.o.onabort || (() => {}))();
  w.segura = false; await w.solta(); w.pedidos.length = 0;
  await w.anda(60000);
  assert.ok(w.conta(MSG) >= 1, 'continua buscando depois do cancelamento');
});

test('mensagem enviada durante uma busca aparece logo, sem esperar a próxima rodada', async () => {
  const w = mundo();
  await w.manda('ola'); await w.anda(1000);
  w.segura = true; await w.anda(12000); // uma busca fica no ar
  const presa = w.presos.find((p) => p.o.url.includes(MSG)); assert.ok(presa);
  w.segura = false; w.pedidos.length = 0;
  await w.manda('enviar', { id: 'a', nick: 'eu', texto: 'oi' });
  assert.equal(w.conta(MSG), 0, 'nunca duas buscas ao mesmo tempo');
  presa.responde(); await w.solta();
  assert.equal(w.conta(MSG), 1);
  w.pedidos.length = 0; await w.anda(11000); assert.equal(w.conta(MSG), 0, 'sem temporizador duplicado');
  await w.anda(2000); assert.equal(w.conta(MSG), 1);
});

test('fechar a janela para as perguntas da voz', async () => {
  const w = mundo();
  await w.manda('ola'); await w.manda('modo', { aberto: true }); await w.manda('modo', { aberto: false });
  w.pedidos.length = 0; await w.anda(120000);
  assert.equal(w.conta(VOZ), 0);
});
