'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const start = src.indexOf('  let menuParent =');
const end = src.indexOf('  function mountUI()',start);
assert.ok(start > 0 && end > start);

function setup() {
  let notify, frame;
  class Observer {
    constructor(cb) { notify = cb; }
    disconnect() {}
    observe() {}
  }
  const W = { requestAnimationFrame(cb) { frame = cb; return 1; } };
  const container = tagName => ({ tagName, isConnected: true, appendChild(el) {
    el.parentNode = this;
    el.isConnected = true;
  }});
  const document = { documentElement: container('HTML'), fullscreenElement: null,
    async exitFullscreen() { this.fullscreenElement = null; } };
  const S = { liberado: true, bloqueado: false, me: null };
  const dock = { hidden: true, querySelector() { return null; } };
  const launch = { click() { dock.hidden = !dock.hidden; } };
  const root = { ...container('ROOT'), querySelector(q) { return q === '.cobra-launch' ? launch : dock; } };
  const ui = { host: {style:{}}, root };
  const api = new Function('document','W','S','ui','MutationObserver',src.slice(start,end) +
    '\nfunction mountUI(){ cobraRestoreMenuHost(); } return {restore:cobraRestoreMenuHost, open:cobraOpenMenuShortcut};'
  )(document,W,S,ui,Observer);
  api.restore();
  return { document, S, host:ui.host, dock, container, api, removed() { notify(); frame(); } };
}

test('recoloca o mesmo menu aberto quando o jogo o remove, sem depender de login', () => {
  const { host, dock, document, removed } = setup();
  dock.hidden = false;
  host.parentNode = null;
  host.isConnected = false;
  removed();
  assert.equal(host.parentNode, document.documentElement);
  assert.equal(dock.hidden, false);
});

const shortcut = { code:'KeyC', shiftKey:true, altKey:true, preventDefault(){}, stopPropagation(){} };
test('atalho abre sem fechar na repetição e preserva a tela cheia normal', async () => {
  const { document, host, dock, api, container } = setup();
  document.fullscreenElement = container('MAIN');
  await api.open(shortcut);
  await api.open(shortcut);
  assert.equal(dock.hidden, false);
  assert.equal(host.parentNode.tagName, 'MAIN');
  assert.equal(host.parentNode, document.fullscreenElement);
});
test('atalho recupera o menu quando a tela cheia do canvas cobre os controles', async () => {
  const { document, host, dock, api, container } = setup();
  document.fullscreenElement = container('CANVAS');
  await api.open(shortcut);
  assert.equal(document.fullscreenElement, null);
  assert.equal(host.parentNode, document.documentElement);
  assert.equal(dock.hidden, false);
});
test('não captura digitação comum, repetição, composição ou sessão bloqueada', async () => {
  const { dock, api, S } = setup();
  for (const change of [{altKey:false},{ctrlKey:true},{shiftKey:false},{repeat:true},{isComposing:true},{code:'KeyA'}]) {
    await api.open({...shortcut, ...change});
    assert.equal(dock.hidden, true);
  }
  S.bloqueado = true;
  await api.open(shortcut);
  assert.equal(dock.hidden, true);
});
