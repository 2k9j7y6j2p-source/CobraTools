const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet } = require('./fake-packets.js');

// Aba Construtor: as setas e o número mandam :up / :state por você, um comando só depois da última mudança.
const src = fs.readFileSync(process.argv[2], 'utf8');
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; this.sent = []; }
  send(d) { this.sent.push(d); }
}
const mem = new Map();
const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS, localStorage, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src, ctx);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chats = (ws) => ws.sent.map((d) => (Object.prototype.toString.call(d) === '[object ArrayBuffer]' ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength)))
  .filter((u) => u.length >= 8 && new DataView(u.buffer, u.byteOffset).getInt16(4) === 1314)
  .map((u) => { const n = new DataView(u.buffer, u.byteOffset).getUint16(6); return new TextDecoder().decode(u.subarray(8, 8 + n)); });

(async () => {
  const ws = new ctx.WebSocket('wss://hotel');
  ws.dispatchEvent(new MessageEvent('message', { data: packet(2725, (w) => w.int(7).str('Cobra')).slice().buffer }));
  ws.dispatchEvent(new MessageEvent('message', { data: packet(2031, (w) => w.str('model_a').int(42)).slice().buffer }));
  const C = ctx.__roomCopier.paste.floorObserve.construtor;
  C.muda('up', 0.5);
  await sleep(700);
  assert.strictEqual(chats(ws).length, 0, 'com o modo construtor desligado não manda nada');
  C.modo(true);
  C.state.up = 0;
  C.muda('up', 0.5);
  C.muda('up', 0.5);           // duas setinhas seguidas
  await sleep(1200);
  assert.deepStrictEqual(chats(ws), [':up 1'], 'duas setinhas viram um :up só, com a soma');
  C.muda('up', -0.25);
  await sleep(1600);
  assert.strictEqual(chats(ws).pop(), ':up 0.75', 'a seta para baixo diminui');
  C.digita('st', '3', true);   // digitou 3 e apertou Enter
  await sleep(1300);
  assert.strictEqual(chats(ws).pop(), ':state 3', 'o estado digitado vai como :state');
  C.digita('up', '200', true); // passou do limite do :up
  await sleep(1300);
  assert.strictEqual(chats(ws).pop(), ':up 63', 'altura acima do máximo vira 63');
  C.desliga('st');
  assert.strictEqual(chats(ws).pop(), ':state', 'desligar o estado');
  C.muda('sp', 2);
  C.muda('sp', 2);
  await sleep(1600);
  assert.strictEqual(chats(ws).pop(), ':spin 4', 'girar: duas setinhas (de 2 em 2) viram :spin 4');
  C.digita('sp', '9', true);
  await sleep(1300);
  assert.strictEqual(chats(ws).pop(), ':spin 6', 'direção acima do último giro vira 6');
  C.digita('sp', '3', true);
  await sleep(1300);
  assert.strictEqual(chats(ws).pop(), ':spin 4', 'número ímpar vai para o giro par mais perto');
  C.desliga('sp');
  assert.strictEqual(chats(ws).pop(), ':spin', 'desligar o giro');
  console.log('ok: construtor manda :up, :state e :spin pelas setas e pelo número');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
