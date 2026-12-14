const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet } = require('./fake-packets.js');

// Trava da versão do GitHub: só os nicks liberados usam; os outros ficam sem o plugin.
// Uso: node testes/test-trava.js publicar/copiador-de-quarto.user.js
const src = fs.readFileSync(process.argv[2], 'utf8');
const temTrava = !src.includes('  const TRAVA = null;');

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
  const a = abrir('Cobra');
  await sleep(20);
  if (!temTrava) {
    assert.strictEqual(a.S.bloqueado, false, 'sem trava ninguém é bloqueado');
    assert.strictEqual(a.S.room.id, 42, 'e o plugin lê o quarto');
    console.log('ok: cópia sem trava funciona para qualquer nick');
    return;
  }
  assert.strictEqual(a.S.bloqueado, false, 'Cobra está liberada');
  assert.strictEqual(a.S.liberado, true);
  assert.strictEqual(a.S.room.id, 42, 'para a Cobra o plugin lê o quarto');
  const sf = abrir('SugarFriend');
  await sleep(20);
  assert.strictEqual(sf.S.nivel, 'total', 'SugarFriend é VIP: tudo');
  const sp = abrir('sp1nt');
  await sleep(20);
  assert.strictEqual(sp.S.nivel, 'total', 'sp1nt é VIP: tudo, com o copiador');
  const m = abrir('Martinha');
  await sleep(20);
  assert.strictEqual(m.S.liberado, true, 'Martinha está liberada');
  assert.strictEqual(a.S.nivel, 'total', 'Cobra tem tudo');
  const cr = abrir('Criminoso');
  await sleep(20);
  assert.strictEqual(cr.S.liberado, true, 'Criminoso entra');
  assert.strictEqual(cr.S.nivel, 'total', 'Criminoso é VIP: tudo, com o copiador');
  assert.strictEqual(cr.S.room.id, 42, 'e o plugin lê o quarto');
  // abrir o jogo de novo com a mesma conta (o nick vem guardado do dia anterior)
  const m2 = abrir('Martinha', m.mem);
  await sleep(20);
  assert.strictEqual(m2.S.liberado, true, 'Martinha continua liberada ao abrir de novo');
  assert.strictEqual(m2.S.room.id, 42, 'e o plugin lê o quarto');
  const xa = abrir('outraconta');
  await sleep(20);
  const x2 = abrir('outraconta', xa.mem);
  await sleep(20);
  assert.strictEqual(x2.S.bloqueado, false, 'outro nick, ao abrir de novo, continua com o ajudante');
  assert.strictEqual(x2.S.nivel, 'construcao', 'e só com o ajudante de construção');
  const h = abrir('Halloween.');
  await sleep(20);
  assert.strictEqual(h.S.nivel, 'wired', 'Halloween. (com ponto): versão básica (wired + ajudante)');
  assert.throws(() => h.api.paste.saveCurrentRoom(), /só aos wired/, 'Halloween. não copia quarto');
  const h2 = abrir('Halloween');
  await sleep(20);
  assert.strictEqual(h2.S.nivel, 'construcao', 'Halloween sem ponto é outra pessoa: só o ajudante');
  const c0 = abrir('Construtora');
  await sleep(20);
  assert.strictEqual(c0.S.nivel, 'construcao', 'Construtora sem @ é outra pessoa: só o ajudante');
  const c = abrir('@Construtora');
  await sleep(20);
  assert.strictEqual(c.S.bloqueado, false, 'Construtora saiu da lista de bloqueio');
  assert.strictEqual(c.S.nivel, 'wired', 'Construtora: wired + ajudante de construção');
  assert.throws(() => c.api.paste.saveCurrentRoom(), /só aos wired/, 'e não guarda o quarto como cópia');
  const x = abrir('qualquerum');
  await sleep(20);
  assert.strictEqual(x.S.bloqueado, false, 'quem não está na lista usa o plugin');
  assert.strictEqual(x.S.nivel, 'construcao', 'mas só o ajudante de construção');
  assert.strictEqual(x.S.room.id, 42, 'o ajudante lê o quarto (alturas do clique)');
  assert.throws(() => x.api.paste.saveCurrentRoom(), /ajudante de construção/, 'e não guarda o quarto como cópia');
  // o ajudante funciona: ligar o modo e mudar a altura manda o :up
  const C = x.api.paste.floorObserve.construtor;
  C.modo(true);
  C.digita('up', 2, true);
  await sleep(1200);
  const chats = x.ws.sent.filter((d) => new DataView(d).getInt16(4) === 1314).map((d) => new TextDecoder().decode(new Uint8Array(d).subarray(8, 8 + new DataView(d).getUint16(6))));
  assert.ok(chats.includes(':up 2'), 'o ajudante mandou :up 2 (' + JSON.stringify(chats) + ')');
  // os pacotes do jogo continuam passando para o hotel
  const n0 = c.ws.sent.length;
  c.ws.send(new Uint8Array([0, 0, 0, 2, 0, 1]).buffer);
  assert.strictEqual(c.ws.sent.length, n0 + 1, 'o que o jogo manda continua chegando ao hotel');
  console.log('ok: Cobra, Martinha e os outros VIP (Criminoso, SugarFriend, sp1nt) têm tudo; Halloween. e Construtora wired + ajudante; os outros só o ajudante');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
