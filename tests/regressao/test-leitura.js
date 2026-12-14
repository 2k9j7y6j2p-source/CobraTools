const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet } = require('./fake-packets.js');

// Modo atual: marcadores desligados (o código do floor é só a leitura) e o aprendizado dos testes em uso.
const code = fs.readFileSync(process.argv[2], 'utf8');
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; this.binaryType = 'arraybuffer'; }
  send(d) { toHotel.push(d); }
}
const toHotel = [];
// o aprendizado que está no navegador da usuária (com o "0" guardado como 7)
const learned = { levels: { 2: { chars: ['2'], stacks: [512] }, 3: { chars: ['3'], stacks: [768] }, 7: { chars: ['7', '0'], stacks: [1792, 0] },
  9: { chars: ['9', 'a', 'i'], stacks: [2304, 2560, 4608] } }, votes: {} };
const mem = new Map([['copiadorDeQuarto.atrasoMobis.v2', '0'], ['copiadorDeQuarto.pisoAprendido.v1', JSON.stringify(learned)],
  ['copiadorDeQuarto.alturaExata.v1', JSON.stringify({ q1: { '1,1': 5 } })], ['copiadorDeQuarto.leitura.v1', '232']]);
const learnedOnByDefault = false;
const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS, localStorage, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);

(async () => {
  const O = ctx.__roomCopier.paste.floorObserve;
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  const rows = ['xxxxx', 'x0023', '00023', 'x00xa'];
  send(packet(2031, (w) => w.str('model_custom').int(1)), packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r')),
    packet(2753, (w) => { w.int(5).int(20); rows.forEach((r) => [...r].forEach((c) => w.short(c === 'x' ? 16191 : parseInt(c, 36) * 256))); }),
    packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));

  // padrão: aprendizado DESLIGADO → igual à planta do jogo (a altura exata guardada do marcador também não entra)
  assert.strictEqual(O.planForImport(), rows.join('\n'), 'desligado por padrão: igual ao Editor de Chão');
  // ligado (botão na aba Piso): "0" → 7, "a" → 9
  O.setUseLearned(true);
  assert.strictEqual(O.planForImport(), ['xxxxx', 'x7723', '77723', 'x77x9'].join('\n'));
  assert.strictEqual(JSON.stringify(O.learnedConflicts().map((k) => k.c)), JSON.stringify(['0', 'a', 'i']));
  // desligar o aprendizado: conta do jogo
  O.setUseLearned(false);
  assert.strictEqual(O.planForImport(), rows.join('\n'));
  // MARCADOR no chat vai para o hotel como mensagem normal (marcadores desligados)
  ws.send(packet(1314, (w) => w.str('MARCADOR 5').int(0)).slice().buffer);
  ws.send(packet(3320, (w) => w.int(2).int(2)).slice().buffer);
  assert.strictEqual(toHotel.length, 2);
  console.log('OK: só a leitura + aprendizado dos testes passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
