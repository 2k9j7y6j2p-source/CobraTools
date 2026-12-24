'use strict';
// Tudo é liberado para todas as contas, menos o 💎 Comprar Raros: esse é VIP e quem não tem nem vê a opção.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
require('./regressao/ambiente.js'); // completa o navegador simulado
const { packet, fakeServer, furnidata } = require('./regressao/fake-packets.js');
const src = fs.readFileSync('copiador-de-quarto.user.js', 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (n) => crypto.createHash('sha256').update(n).digest('hex');

class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}
async function abre(nick, vips, { ls = new Map(), status = 200 } = {}) {
  const pedidos = [];
  const ctx = {
    console: { ...console, info() {}, warn() {} }, TextDecoder, TextEncoder, Blob, Promise, URL, MessageEvent, crypto: crypto.webcrypto, btoa, atob,
    setTimeout: (f, ms, ...a) => setTimeout(f, ms === 1500 ? 5 : ms, ...a).unref?.(), clearTimeout, setInterval: (f, ms) => setInterval(f, ms).unref(), clearInterval,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true,
    localStorage: { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) },
    GM_xmlhttpRequest: (o) => { pedidos.push(o); setTimeout(() => (status ? o.onload({ status, responseText: JSON.stringify({ v: 1, vips }) }) : o.onerror()), 1); },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  const ws = new ctx.WebSocket('wss://hotel');
  fakeServer(ws);
  const entra = async (nome, id = 1) => { ws.dispatchEvent(new MessageEvent('message', { data: packet(2725, (w) => w.int(id).str(nome)).slice().buffer })); await sleep(60); };
  await entra(nick);
  const R = ctx.__roomCopier.paste.floorObserve.raros;
  const trancado = async () => {
    assert.throws(() => R.comprar(1), /é VIP/); assert.throws(() => R.testar(), /é VIP/);
    await assert.rejects(R.ligar(() => true), /é VIP/); await assert.rejects(R.medir(), /é VIP/);
  };
  const aberto = () => assert.throws(() => R.comprar(1), /não está mais na lista/);
  return { ctx, ls, pedidos, entra, trancado, aberto, aviso: R.avisoVip };
}

test('nenhuma outra função tem nível de acesso', () => {
  assert.match(src, /S\.bloqueado = false;\n  S\.liberado = true;\n  S\.nivel = 'total';/);
  for (const c of ['nivel', 'bloqueado', 'liberado']) assert.equal((src.match(new RegExp('S\\.' + c + ' = (?!=)', 'g')) || []).length, 1, c);
  assert.doesNotMatch(src, /vip-users\.json|checkTrava|const TRAVA/);
});
test('sem VIP, o Comprar Raros fica trancado por dentro e escondido no menu', async () => {
  const t = await abre('Fulano', {});
  await t.trancado();
  assert.match(src, /<button class="fab fabrr" hidden /, 'o botão nasce escondido');
  assert.match(src, /ui\.fabrr\.hidden = !pode/);
  assert.doesNotMatch(src, /ui\.fabrr\.hidden = false/, 'nada mostra o botão sem conferir o VIP');
});
test('com VIP funciona, ignorando maiúsculas e o @; a lista não leva nicks', async () => {
  const t = await abre('@FULANO', { [hash('fulano')]: 0 });
  t.aberto();
  assert.ok(t.pedidos.length >= 1);
  for (const p of t.pedidos) { // ninguém conta ao servidor quem está usando
    assert.equal(p.url, 'https://chatdoscrip.shardweb.app/app-chat/vip');
    assert.equal(p.method, 'GET'); assert.equal(p.data, undefined); assert.equal(p.headers['x-app-token'], undefined);
    assert.doesNotMatch(JSON.stringify(p), /fulano/i);
  }
});
test('prazo vencido, outra conta e lista estragada não liberam', async () => {
  await (await abre('Fulano', { [hash('fulano')]: Date.now() - 1 })).trancado();
  const t = await abre('Fulano', { [hash('fulano')]: Date.now() + 60000 });
  t.aberto();
  await t.entra('Beltrano', 2);
  await t.trancado();
  await (await abre('Fulano', { fulano: 0 })).trancado();
  await (await abre('Fulano', { [hash('fulano')]: 0 }, { status: 500 })).trancado();
});
test('sem internet vale a última lista por 7 dias', async () => {
  const guarda = (dias) => new Map([['copiadorDeQuarto.vip.v1', JSON.stringify({ em: Date.now() - dias * 86400000, vips: { [hash('fulano')]: 0 } })]]);
  (await abre('Fulano', {}, { status: 0, ls: guarda(6) })).aberto();
  await (await abre('Fulano', {}, { status: 0, ls: guarda(8) })).trancado();
});
test('quem é dono sempre tem', async () => { (await abre('Maffi.', {}, { status: 0 })).aberto(); });
test('VIP fixo vale sem servidor, só para o nick exato', async () => {
  const t = await abre('.Maffi', {}, { status: 0 });
  t.aberto(); assert.equal(t.aviso.mostra(), false);
  (await abre('.Maffi', {})).aberto();
  for (const n of ['Maffi', '.Maffi.', '..Maffi', '.Maffi1']) await (await abre(n, {}, { status: 0 })).trancado();
});
test('aviso no topo: só para quem com certeza não tem VIP', async () => {
  assert.equal((await abre('Fulano', {})).aviso.mostra(), true, 'sem VIP');
  assert.equal((await abre('Fulano', { [hash('fulano')]: 0 })).aviso.mostra(), false, 'com VIP');
  assert.equal((await abre('Fulano', { [hash('fulano')]: Date.now() - 1 })).aviso.mostra(), true, 'VIP vencido');
  assert.equal((await abre('Maffi.', {})).aviso.mostra(), false, 'quem é dono');
  assert.equal((await abre('Fulano', {}, { status: 0 })).aviso.mostra(), false, 'sem a lista, não dá para saber: não mostra');
  assert.equal((await abre('', {})).aviso.mostra(), false, 'antes de saber o nick');
});
test('aviso no topo: fechado no ✕, só volta depois de 24 horas', async () => {
  const t = await abre('Fulano', {});
  t.aviso.fecha();
  assert.equal(t.aviso.mostra(), false);
  const depois = (h) => new Map([['copiadorDeQuarto.vipTopo.v1', JSON.stringify(Date.now() - h * 3600000)]]);
  assert.equal((await abre('Fulano', {}, { ls: depois(23) })).aviso.mostra(), false);
  assert.equal((await abre('Fulano', {}, { ls: depois(25) })).aviso.mostra(), true);
});
test('aviso no topo: texto certo, nasce escondido e não tapa os cliques do jogo', () => {
  assert.match(src, /<div class="viptopo" role="note" hidden>/);
  assert.match(src, /Quer acesso VIP\?<\/b> Entre em contato com DC <b>Vinipetter<\/b>/);
  assert.match(src, /\.viptopo \{[^}]*pointer-events: none/);
});
test('a aba Colar começa com o convite do gerador ultra-realista', () => {
  assert.match(src, /<div class="paste" hidden>\s*<div class="geraviso" role="note">🏰&ensp;Quer um gerador que crie quartos ultra-realistas para impressionar seu amigo\? Contate DC <b>ViniPetter<\/b><\/div>\s*<section class="flstep">/);
  assert.match(src, /\.paste\[data-tab="map"\] \.geraviso \{display:none;\}/, 'a aba Floor usa a mesma área e não mostra');
});
test('lista antiga do GitHub continua válida (a pasta de VIPs pode trazer de lá)', () => {
  const data = JSON.parse(fs.readFileSync('vip-users.json', 'utf8'));
  assert.equal(data.version, 1);
  for (const [nick, entry] of Object.entries(data.users)) {
    assert.match(nick, /^[a-z0-9._-]{2,40}$/);
    assert.ok(['vip', 'revogado'].includes(entry.status), nick);
  }
});
