const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer, room } = require('./fake-packets.js');

// Preencher área: 2 cliques no chão marcam os cantos (o boneco não anda), ela põe 1 mobi e o ajudante põe o mesmo
// mobi em todos os outros quadrados, no mesmo giro; o que falta no inventário ele compra depois de perguntar.
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}
(async () => {
  const perguntas = [];
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
    confirm: (m) => { perguntas.push(m); return true; },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('Cobra')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.inventory = [900, 901].map((id) => ({ id, type: 'S', sprite: 13, state: '0' })); // só 2 cadeiras
  const C = api.paste.floorObserve.construtor;
  const jogo = (p) => ws.send(p.slice().buffer); // o que o jogo manda (passa pelo plugin)
  C.modo(true);
  for (let t = 0; t < 60 && !C.compra.carregado; t++) await sleep(50);
  C.area.seleciona();
  assert.strictEqual(C.area.state.modo, 'canto1');
  jogo(packet(3320, (w) => w.int(3).int(3)));   // 1º canto
  jogo(packet(3320, (w) => w.int(5).int(4)));   // canto oposto: área 3x2 = 6 quadrados
  await sleep(20);
  assert.deepStrictEqual(srv.walks, [], 'marcando os cantos o boneco não anda');
  assert.strictEqual(C.area.state.modo, 'esperando');
  assert.strictEqual(C.area.state.keys.size, 6, 'área de 6 quadrados');
  jogo(packet(1258, (w) => w.str('900 3 3 2')));  // ela põe a primeira cadeira, girada (2)
  for (let t = 0; t < 200 && C.area.state.modo; t++) await sleep(50);
  assert.strictEqual(perguntas.length, 1, 'perguntou antes de comprar (' + perguntas.join(' | ') + ')');
  assert.ok(/precisa de 5/.test(perguntas[0]) && /tem 1/.test(perguntas[0]), 'faltam 4: ' + perguntas[0]);
  assert.deepStrictEqual(srv.purchases.map((p) => [p.sprite, p.amount]), [[13, 4]], 'comprou só as 4 que faltavam');
  const cadeiras = srv.roomItems.filter((o) => o.sprite === 13).map((o) => [o.x, o.y, o.rot]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  assert.deepStrictEqual(cadeiras, [[3, 3, 2], [4, 3, 2], [5, 3, 2], [3, 4, 2], [4, 4, 2], [5, 4, 2]], 'a área toda com a mesma cadeira, no mesmo giro');
  assert.ok(/6 Cadeira de Plástico|5 Cadeira/.test(C.area.state.msg) || /colocados/.test(C.area.state.msg), C.area.state.msg);
  // cancelar antes de pôr o mobi: nada acontece
  C.area.seleciona();
  jogo(packet(3320, (w) => w.int(6).int(6)));
  C.area.limpa();
  assert.strictEqual(C.area.state.modo, null);
  const n = srv.roomItems.length;
  jogo(packet(3320, (w) => w.int(7).int(7)));
  await sleep(50);
  assert.deepStrictEqual(srv.walks.length, 1, 'depois de cancelar, o clique volta a andar');
  assert.strictEqual(srv.roomItems.length, n);
  console.log('ok: preencher área — 2 cantos, 1 mobi, o resto no mesmo giro; compra só o que falta depois de perguntar');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
