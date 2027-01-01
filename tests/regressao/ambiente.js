'use strict';
// Pré-carregado com `node -r`: completa o navegador simulado com o que o script usa e os testes antigos não criavam.
const vm = require('node:vm');
const original = vm.createContext;
vm.createContext = function (ctx, ...resto) {
  if (ctx && typeof ctx === 'object') {
    ctx.setInterval ??= (f, ms, ...a) => { const t = setInterval(f, ms, ...a); t.unref?.(); return t; };
    ctx.clearInterval ??= clearInterval;
    // O pacote Tampermonkey só inicia na janela principal.
    if (ctx.window === ctx) ctx.top ??= ctx;
    ctx.setTimeout ??= setTimeout;
    ctx.clearTimeout ??= clearTimeout;
    ctx.AbortController ??= AbortController;
    ctx.performance ??= performance;
    ctx.queueMicrotask ??= queueMicrotask;
    ctx.CustomEvent ??= CustomEvent;
    ctx.Event ??= Event;
    for (const w of new Set([ctx, ctx.window, ctx.unsafeWindow])) { // o script ouve teclado e página direto na janela
      if (!w || typeof w !== 'object' || w.addEventListener) continue;
      const alvo = new EventTarget();
      for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) w[k] ??= alvo[k].bind(alvo);
    }
    // página ainda sem <body>: o script fica sem interface, como nos testes antigos
    const doc = (ctx.document ??= new EventTarget());
    doc.querySelector ??= () => null;
    doc.querySelectorAll ??= () => [];
    doc.getElementById ??= () => null;
  }
  return original.call(vm, ctx, ...resto);
};

// Os testes antigos copiam quartos sem dizer quem é o dono: a permissão é dada só aqui, no código carregado pelo teste.
// A regra de verdade é conferida em tests/copiar-quarto.test.cjs.
const rodar = vm.runInContext;
vm.runInContext = function (codigo, ...resto) {
  return rodar.call(vm, typeof codigo === 'string' ? codigo.replace('const podeCopiar = () => ', '$&true || ') : codigo, ...resto);
};
