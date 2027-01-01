const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet } = require('./fake-packets.js');

// Áreas sem piso no código copiado: buracos dentro do quarto, lugares fora da planta e hotéis que marcam
// "sem piso" com outro número na altura de empilhar.
const code = fs.readFileSync(process.argv[2], 'utf8').replace('const MARKERS_ON = false', 'const MARKERS_ON = true') /* marcadores (desligados no app) */;
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; this.binaryType = 'arraybuffer'; }
  send() {}
}
const mem = new Map([['copiadorDeQuarto.atrasoMobis.v2', '0']]);
const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS, localStorage, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const O = ctx.__roomCopier.paste.floorObserve;
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  // o quarto de verdade: um buraco no meio (x) e um recorte no canto
  const truth = ['xxxxxxx', 'x111122', '0111x22', 'x11xx22', 'x112222'];
  // empilhar com uma coluna a mais que a planta (com piso 0 nela: só a planta diz que ali não tem piso)
  const stackOf = (voidValue, extra = voidValue) => packet(2753, (w) => {
    w.int(8).int(40);
    truth.forEach((r) => [...r].concat('e').forEach((c) => w.short(c === 'e' ? extra : c === 'x' ? voidValue : parseInt(c, 36) * 256)));
  });
  const tail = [packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0))];

  // 1) com a planta do hotel: vale a planta (a coluna a mais do empilhar fica sem piso)
  send(packet(2031, (w) => w.str('model_custom').int(1)), packet(1301, (w) => w.bool(true).int(-1).str(truth.join('\r') + '\r')), stackOf(32767, 0), ...tail);
  assert.strictEqual(O.planForImport(), truth.map((r) => r + 'x').join('\n'), 'fora da planta = sem piso');

  // 2) sem a planta, hotel que marca "sem piso" com -1 na altura de empilhar
  send(packet(2031, (w) => w.str('model_custom').int(2)), stackOf(-1), ...tail);
  await sleep(300);
  assert.strictEqual(O.planForImport(), truth.map((r) => r + 'x').join('\n'), 'buracos com -1 viram x');

  // 3) sem a planta, com o 32767 de sempre
  send(packet(2031, (w) => w.str('model_custom').int(3)), stackOf(32767), ...tail);
  await sleep(300);
  assert.strictEqual(O.planForImport(), truth.map((r) => r + 'x').join('\n'));

  // 3b) sem a planta, como o Habblet: "sem piso" = 16191 na altura de empilhar
  send(packet(2031, (w) => w.str('model_custom').int(31)), stackOf(16191), ...tail);
  await sleep(300);
  assert.strictEqual(O.planForImport(), truth.map((r) => r + 'x').join('\n'), 'Habblet: 16191 = sem piso');

  // 4) sem a planta, hotel que manda "sem piso" como bloqueado (16384) — bloqueado sem mobi em cima não é piso
  send(packet(2031, (w) => w.str('model_custom').int(4)), stackOf(16384), ...tail);
  await sleep(300);
  assert.strictEqual(O.planForImport(), truth.map((r) => r + 'x').join('\n'), 'bloqueado sem mobi = sem piso');

  // 5) buracos que o hotel não informa: você marca (clicando no jogo) e digita MARCADOR X
  const r5 = ['xxxxx', 'x1111', '01111', 'x1111'];
  send(packet(2031, (w) => w.str('model_custom').int(5)), packet(1301, (w) => w.bool(true).int(-1).str(r5.join('\r') + '\r')),
    packet(2753, (w) => { w.int(5).int(20); r5.forEach((r) => [...r].forEach((c) => w.short(c === 'x' ? 32767 : parseInt(c, 36) * 256))); }), ...tail);
  const toGame = [];
  ws.send = ((orig) => function (d) { toGame.push(d); return orig.call(this, d); })(ws.send);
  const say = (t) => ws.send(packet(1314, (w) => w.str(t).int(0)).slice().buffer);
  const click = (x, y) => ws.send(packet(3320, (w) => w.int(x).int(y)).slice().buffer);
  say('MARCADOR');
  click(2, 2); click(3, 2);
  say('marcador x');
  assert.strictEqual(O.planForImport(), ['xxxxx', 'x1111', '01xx1', 'x1111'].join('\n'), 'os buracos marcados viram x');
  assert.strictEqual(O.planForImport(true), ['xxxxx', 'x1111', '01111', 'x1111'].join('\n'), 'sem os ajustes: leitura pura');
  // voltar a ter piso: MARCADOR 1 SÓ num deles
  click(3, 2);
  say('MARCADOR 1 SÓ');
  assert.strictEqual(O.planForImport(), ['xxxxx', 'x1111', '01x11', 'x1111'].join('\n'));
  // a cópia do quarto leva o código da aba Piso (com os buracos marcados), igual ao que aparece lá
  send(packet(1778, (w) => { w.int(1).int(2).str('dono').int(1); require('./fake-packets.js').floorItem(w, { id: 9, sprite: 13, x: 1, y: 1, z: 1, rot: 0, owner: 2, state: '0' }); }));
  const copy = ctx.__roomCopier.paste.saveCurrentRoom();
  assert.ok(ctx.__roomCopier.paste.samePlan(copy.room.heightmap, O.planForImport().split('\n').join('\r')), copy.room.heightmap);
  say('MARCADOR');

  console.log('OK: áreas sem piso no código do floor passaram.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
