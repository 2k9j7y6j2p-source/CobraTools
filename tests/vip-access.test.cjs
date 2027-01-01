'use strict';
// Todas as contas identificadas têm acesso, sem assinatura ou lista VIP.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
require('./regressao/ambiente.js'); // completa o navegador simulado
const { packet, fakeServer, furnidata } = require('./regressao/fake-packets.js');
const src = fs.readFileSync('legacy/copiador-de-quarto.user.js', 'utf8');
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
  const aberto = () => assert.throws(() => R.comprar(1), /não está mais na lista/);
  return { ctx, ws, ls, pedidos, entra, aberto, aviso: R.avisoVip };
}

test('nenhuma outra função tem nível de acesso', () => {
  assert.match(src, /S\.bloqueado = false;\n  S\.liberado = true;\n  S\.nivel = 'total';/);
  for (const c of ['nivel', 'bloqueado', 'liberado']) assert.equal((src.match(new RegExp('S\\.' + c + ' = (?!=)', 'g')) || []).length, 1, c);
  assert.doesNotMatch(src, /vip-users\.json|checkTrava|const TRAVA/);
});
test('Comprar Raros funciona para uma conta comum sem lista VIP', async () => {
  const t = await abre('ContaComum', {});
  t.aberto();
  assert.equal(t.pedidos.length, 0, 'não consulta o serviço VIP');
  assert.match(src, /ui\.fabrr\.hidden = !pode/);
});
test('prazo antigo, serviço indisponível e troca de conta não restringem acesso', async () => {
  const antiga = new Map([['copiadorDeQuarto.vip.v1', JSON.stringify({ em: 0, vips: { [hash('fulano')]: 1 } })]]);
  for (const status of [0, 500, 200]) {
    const t = await abre('@FULANO', {}, { status, ls: antiga });
    t.aberto();
    await t.entra('Beltrano', 2);
    t.aberto();
    assert.equal(t.pedidos.length, 0);
  }
});
test('a identificação da conta continua obrigatória', async () => {
  const t = await abre('', {});
  assert.throws(() => t.ctx.__roomCopier.paste.floorObserve.raros.comprar(1), /Aguarde a identificação/);
  await t.entra('ContaIdentificada', 3);
  t.aberto();
  t.ws.readyState = 3;
  t.ws.dispatchEvent(new Event('close'));
  assert.throws(() => t.ctx.__roomCopier.paste.floorObserve.raros.comprar(1), /Aguarde a identificação/);
});
test('contas comuns e antigas contas VIP recebem o mesmo acesso', async () => {
  for (const n of ['Maffi.', '.Maffi', 'Maffi', '.Maffi.', '..Maffi', '.Maffi1', 'Visitante']) {
    const t = await abre(n, {}, { status: 0 });
    t.aberto();
    assert.equal(t.aviso.mostra(), false);
    assert.equal(t.pedidos.length, 0);
  }
});
test('a oferta paga não aparece, mesmo com preferências antigas', async () => {
  for (const h of [0, 23, 25]) {
    const ls = new Map([['copiadorDeQuarto.vipTopo.v1', JSON.stringify(Date.now() - h * 3600000)]]);
    const t = await abre('ContaComum', {}, { ls });
    assert.equal(t.aviso.mostra(), false);
    t.aviso.fecha();
    assert.equal(t.aviso.mostra(), false);
  }
  assert.doesNotMatch(src, /Quer acesso VIP\?/);
  assert.doesNotMatch(src, /<div class="viptopo" role="note"/);
  assert.doesNotMatch(src, /\['vipadm',/);
});
test('operações administrativas legadas continuam restritas ao dono', () => {
  assert.match(src, /async function vipPasta[^]*?if \(!vipDono\(\) \|\| VIP\.ocupado\) return null;/);
  assert.match(src, /async function vipCodigo[^]*?if \(!vipDono\(\) \|\| VIP\.ocupado\) return;/);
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
