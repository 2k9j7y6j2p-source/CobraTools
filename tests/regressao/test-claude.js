const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet } = require('./fake-packets.js');

// Aba Claude: o texto copiado para o Claude e a lição colada de volta (sem API, sem internet).
const src = fs.readFileSync(process.argv[2], 'utf8').replace('const MARKERS_ON = false', 'const MARKERS_ON = true') /* marcadores (desligados no app) */;
assert.ok(!src.includes('api.anthropic.com'), 'nenhuma chamada de API paga');
const code = src
  .replace('const canFloor = () => AUTH.logged &&', 'const canFloor = () => true || AUTH.logged &&')
  .replace('  W.__roomCopier = {', '  W.__cdTest = { claudeContext, parseLesson, applyLesson, NOTES };\n  W.__roomCopier = {');
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send() {}
}
const mem = new Map([['copiadorDeQuarto.ia.chave.v1', '"sk-ant-antiga"']]); // chave que a versão 2.20 pode ter salvo
const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const calls = [];
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS, localStorage,
  fetch: async (url) => { calls.push(String(url)); return new Response(JSON.stringify(furnidata)); },
  XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const send = (ws, ...chunks) => { for (const c of chunks) ws.dispatchEvent(new MessageEvent('message', { data: c.slice().buffer })); };
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const T = ctx.__cdTest;
  const S = ctx.__roomCopier.state;
  assert.ok(!mem.has('copiadorDeQuarto.ia.chave.v1'), 'a chave antiga da API foi apagada');
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  send(ws, packet(2725, (w) => w.int(1).str('eu')));
  const rows = ['xxxxxxxxxxxx', 'x33333777777', '033333777777', 'x33333777777'];
  send(ws, packet(2031, (w) => w.str('model_custom').int(42)), packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r')),
    packet(2753, (w) => { w.int(12).int(48); rows.forEach((r) => [...r].forEach((c) => w.short(c === 'x' ? 32767 : parseInt(c, 36) * 256))); }),
    packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));

  // 1) o texto para o Claude: formato da resposta, o quarto (com x de 2 dígitos alinhado), o pedido
  const txt = T.claudeContext('a parte da esquerda é altura 3, aprenda');
  assert.ok(txt.includes('"quarto": 42'));
  assert.ok(txt.includes('      0  1  2  3  4  5  6  7  8  9 10 11'), 'cabeçalho com o x de cada coluna');
  assert.ok(txt.includes('y 2:  0  3  3  3  3  3  7  7  7  7  7  7'));
  assert.ok(txt.includes('## Meu pedido\na parte da esquerda é altura 3, aprenda'));

  // 2) a resposta do Claude (texto + bloco json) aplicada
  const reply = 'Entendi! A esquerda (x 1 a 5) é altura 3 e a direita é 7.\n\n```json\n' + J({
    copiador: 1, quarto: 42, acoes: [
      { tipo: 'ensinar_altura', altura: 3, retangulos: [[0, 1, 5, 3]] },
      { tipo: 'ensinar_altura', altura: 7, mesma_leitura_de: [8, 2] },
      { tipo: 'nota', texto: 'Neste hotel o :floor muda um quadrado só.' },
      { tipo: 'comando', qual: 'up', comando: ':alt {altura}' },
      { tipo: 'conferir' },
      { tipo: 'voar' },
    ] }, null, 2) + '\n```\nQualquer coisa me chame.';
  const out = T.applyLesson(reply);
  assert.strictEqual(J(out.map((r) => r.ok)), J([true, true, true, true, true, false]));
  assert.strictEqual(out[0].text, 'altura 3: 15 quadrados ensinados (1 diferente ficou de fora)');
  assert.strictEqual(out[1].text, 'altura 7: 18 quadrados ensinados');
  assert.ok(/desconhecida/.test(out[5].text));
  assert.strictEqual(J([S.floorLearn.levels[3].chars, S.floorLearn.levels[7].chars]), J([['3'], ['7']]));
  assert.strictEqual(S.heightMacro.command, ':alt {altura}');
  assert.strictEqual(T.NOTES.notes.length, 1);
  assert.ok(T.claudeContext('').includes('1. Neste hotel o :floor muda um quadrado só.'), 'a nota vai junto na próxima vez');
  assert.ok(T.claudeContext('').includes('Altura exata que eu já ensinei neste quarto (vale mais que a leitura): altura 3 (15 quadrados), altura 7 (18 quadrados)'));

  // 3) lição de outro quarto não ensina aqui; resposta sem bloco dá erro claro
  const other = T.applyLesson('```json\n{"copiador":1,"quarto":99,"acoes":[{"tipo":"ensinar_altura","altura":5,"quarto_todo":true},{"tipo":"apagar_nota","numero":1}]}\n```');
  assert.strictEqual(J(other.map((r) => r.ok)), J([false, true]));
  assert.ok(/quarto 99/.test(other[0].text));
  assert.throws(() => T.applyLesson('Claro! A esquerda é altura 3.'), /não achei a lição/);
  // json sem cercas também serve
  assert.strictEqual(T.applyLesson('{"acoes":[{"tipo":"selecionar","retangulos":[[6,1,20,20]]}]}')[0].text, '18 quadrados selecionados no mapa (aba Piso)');

  assert.ok(!calls.some((u) => !u.includes('FurnitureData')), 'nada foi enviado para fora');
  console.log(S.log.filter((l) => l.includes('Claude:')).join('\n'));
  console.log('\nOK: aba Claude (copiar e aplicar a lição) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
