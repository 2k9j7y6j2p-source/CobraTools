const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const fp = require('./fake-packets.js');
const { furnidata, packet, room, floorItem } = fp;

// 🖱 Autoclick (janela própria, 3.0.56): sequência de pontos, clique duplo, a cada X, voltas, limite de tempo,
// espera antes de começar, ponto fixo e usar um mobi. O "quarto do jogo" aqui é um canvas de mentira que anota os cliques.
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cliques = []; // [tipo, x, y, hora]
const canvas = { tagName: 'CANVAS', dispatchEvent: (ev) => { cliques.push([ev.type, ev.clientX, ev.clientY, Date.now()]); return true; } };
const doc = new EventTarget();
doc.getElementById = () => null;
doc.querySelector = () => null;
doc.elementFromPoint = (x) => (x < 1000 ? canvas : { tagName: 'DIV' }); // x ≥ 1000: fora do quarto (uma janela)
class MouseEvent { constructor(type, init) { this.type = type; Object.assign(this, init); } }
const enviados = [];
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { const dv = new DataView(buf); enviados.push({ h: dv.getInt16(4), a: buf.byteLength >= 10 ? dv.getInt32(6) : null, b: buf.byteLength >= 14 ? dv.getInt32(10) : null }); }
}
(async () => {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    CustomEvent, MouseEvent, document: doc,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  const A = api.autoclick;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('Fulano')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap,
    packet(1778, (w) => { w.int(0).int(1); floorItem(w, { id: 700, sprite: 13, x: 3, y: 3, z: 0, rot: 0, owner: 1, state: '0' }); }),
    packet(1369, (w) => w.int(0).int(0)));
  const base = { duplo: false, valor: 1, unidade: 's', vezes: 0, limite: 0, espera: 0 };
  const esperaParar = async (ms) => { for (let t = 0; t < ms / 20 && A.estado.on; t++) await sleep(20); };

  // 1) sequência sem pontos: avisa
  A.iniciar({ ...base, modo: 'seq' });
  assert.ok(!A.estado.on && /marque os pontos/.test(A.estado.msg), A.estado.msg);

  // 2) sequência de 3 pontos, clique duplo, 2 voltas, a cada 400 ms
  A.cfg.modo = 'seq';
  A.marcar();
  A.marcou(10, 20); A.marcou(30, 40); A.marcou(50, 60);
  assert.strictEqual(A.estado.pontos.length, 3);
  A.iniciar({ ...base, modo: 'seq', duplo: true, valor: 400, unidade: 'ms', vezes: 2 });
  assert.ok(A.estado.on);
  await esperaParar(6000);
  const cl = cliques.filter((c) => c[0] === 'click');
  assert.deepStrictEqual(cl.map((c) => `${c[1]},${c[2]}`), ['10,20', '10,20', '30,40', '30,40', '50,60', '50,60', '10,20', '10,20', '30,40', '30,40', '50,60', '50,60']);
  for (let i = 0; i < cl.length; i += 2) assert.ok(cl[i + 1][3] - cl[i][3] < 300, 'os 2 cliques do duplo vêm em menos de 300 ms');
  assert.ok(cl[2][3] - cl[0][3] >= 380, 'a cada 400 ms');
  assert.strictEqual(cliques.filter((c) => c[0] === 'mousedown').length, 12);
  assert.strictEqual(A.estado.voltas, 2);
  assert.match(A.estado.msg, /terminei \(2 voltas, 6 cliques\)/);

  // 3) onde o mouse estiver, sem o mouse em cima do quarto: não clica; para no limite de tempo escolhido
  cliques.length = 0;
  A.iniciar({ ...base, modo: 'mouse', valor: 300, unidade: 'ms', limite: 0.005 }); // 0,3 s
  await esperaParar(3000);
  assert.strictEqual(cliques.length, 0);
  assert.ok(A.estado.fora >= 1);
  assert.match(A.estado.msg, /acabou o tempo que você escolheu/);

  // 4) ponto fixo sem ponto: o próximo clique no quarto marca e começa; espera 0,5 s antes do 1º clique
  cliques.length = 0;
  A.estado.pontos = [];
  A.iniciar({ ...base, modo: 'ponto', valor: 300, unidade: 'ms', vezes: 1, espera: 0.5 });
  assert.strictEqual(A.estado.pick, 'ponto');
  const t0 = Date.now();
  A.marcou(200, 150);
  assert.ok(A.estado.on);
  await esperaParar(3000);
  assert.deepStrictEqual(cliques.filter((c) => c[0] === 'click').map((c) => `${c[1]},${c[2]}`), ['200,150']);
  assert.ok(cliques[0][3] - t0 >= 450, 'esperou antes de começar');

  // 5) usar um mobi: o clique no mobi escolhe; manda "usar" 3 vezes (o duplo não vale aqui)
  enviados.length = 0;
  A.iniciar({ ...base, modo: 'mobi', duplo: true, valor: 500, unidade: 'ms', vezes: 3 });
  assert.strictEqual(A.estado.pick, 'mobi');
  ws.send(packet(355, (w) => w.int(700)).slice().buffer); // o clique do jogo no mobi
  assert.ok(A.estado.on && A.estado.id === 700 && !A.estado.duplo);
  await esperaParar(4000);
  assert.strictEqual(enviados.filter((e) => e.h === 99 && e.a === 700).length, 3);

  // 6) parar no meio
  A.iniciar({ ...base, modo: 'seq', valor: 300, unidade: 'ms' });
  await sleep(50);
  A.parar('você mandou parar');
  assert.ok(!A.estado.on && /você mandou parar/.test(A.estado.msg));
  console.log('ok: autoclick (sequência + duplo, voltas, limite, espera, ponto fixo, mobi, parar)');
})().catch((e) => { console.error(e); process.exit(1); });
