const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, floorItem } = require('./fake-packets.js');

// Calibrar com quartos de altura conhecida (1…16) e ler quartos de outras pessoas, com mobis em cima.
const code = fs.readFileSync(process.argv[2], 'utf8').replace("store.get('copiadorDeQuarto.usarAprendido.v2') === true", 'true') /* modo antigo (aprendido ligado) */.replace('const canFloor = () => AUTH.logged &&', 'const canFloor = () => true || AUTH.logged &&');
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send() {}
}
// um sofá 2×2 para testar mobi que ocupa mais de um quadrado
const fd = JSON.parse(JSON.stringify(furnidata));
fd.roomitemtypes.furnitype.push({ id: 70, classname: 'sofa_grande', name: 'Sofá Grande', xdim: 2, ydim: 2 });
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS,
  fetch: async () => new Response(JSON.stringify(fd)),
  XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const send = (ws, ...chunks) => { for (const c of chunks) ws.dispatchEvent(new MessageEvent('message', { data: c.slice().buffer })); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (v) => JSON.stringify(v);

const ch = (n) => n.toString(36);
const lvOf = (c) => parseInt(c, 36);
// Como cada hotel mostra a altura: padrão do Habbo, e um hotel inventado fora do padrão.
const STD = { stack: (n) => n * 256, z: (n) => n };
const ODD = { stack: (n) => n * 200 + 50, z: (n) => n * 0.5 };

let roomId = 1000;
// Entra num quarto: rows = planta (níveis), furni = mobis (z na escala do hotel), units = avatares.
function enter(ws, rows, { enc = STD, plan = true, furni = [], units = [], heights = {} } = {}) {
  const w0 = rows[0].length;
  const top = new Map(); // quadrado → topo da pilha (para a altura de empilhar)
  for (const f of furni) {
    const dims = f.sprite === 70 ? 2 : 1;
    for (let dx = 0; dx < dims; dx++) for (let dy = 0; dy < dims; dy++) {
      const k = (f.x + dx) + ',' + (f.y + dy);
      top.set(k, Math.max(top.get(k) ?? -1, lvOf(rows[f.y + dy][f.x + dx]) + (f.lvz - lvOf(rows[f.y + dy][f.x + dx])) + (heights[f.sprite] ?? 1)));
    }
  }
  const id = ++roomId;
  send(ws, packet(2031, (w) => w.str('model_custom').int(id)));
  if (plan) send(ws, packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r')));
  send(ws, packet(2753, (w) => {
    w.int(w0).int(rows.length * w0);
    rows.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === 'x') return w.short(32767);
      const t = top.get(x + ',' + y);
      w.short(Math.round(enc.stack(t ?? lvOf(c))));
    }));
  }));
  send(ws, packet(1778, (w) => {
    w.int(1).int(2).str('conta2').int(furni.length);
    furni.forEach((f, i) => floorItem(w, { id: 500 + i, sprite: f.sprite, x: f.x, y: f.y, z: enc.z(f.lvz), rot: 0, owner: 2, state: '0', height: heights[f.sprite] ?? 1 }));
  }), packet(1369, (w) => w.int(0).int(0)));
  for (const u of units) send(ws, packet(1640, (w) => w.int(1).int(u.id).int(u.x).int(u.y).str(String(enc.z(u.lvz))).int(2).int(2).str(u.sit ? '/sit 0.5/' : '/flatctrl 4/')));
  return id;
}
// quarto de calibração: piso todo na altura n, porta mais baixa (0) em (0,2)
const uniform = (n) => ['xxxxxxxx', ...Array.from({ length: 5 }, (_, i) => (i === 1 ? '0' : 'x') + ch(n).repeat(7))];

(async () => {
  const api = ctx.__roomCopier;
  const O = api.paste.floorObserve;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  send(ws, packet(2725, (w) => w.int(1).str('eu')));

  // ---------- 1) hotel no padrão: os seus 16 quartos (altura 1 … 16)
  // Antes: um ensino errado do sistema antigo ("3" guardado como altura 4).
  enter(ws, uniform(3));
  O.teachTile(3, 3, 4);
  assert.strictEqual(O.decodeChar('3'), 4, 'o erro antigo está lá');
  for (let n = 1; n <= 16; n++) {
    enter(ws, uniform(n), { furni: [{ sprite: 13, x: 3, y: 3, lvz: n }], units: [{ id: 9, x: 5, y: 4, lvz: n }] });
    const r = O.calibrate(n);
    assert.strictEqual(J([r.level, r.tiles, r.other, r.char, r.stack, r.z]), J([n, 36, 1, ch(n), n * 256, n]), 'quarto ' + n);
  }
  let f = O.formula();
  assert.strictEqual(J([f.stack.a, f.stack.b, f.stack.std, f.z.a, f.z.b, f.z.std, f.chars.length, f.charsStandard]),
    J([256, 0, true, 1, 0, true, 16, true]));
  assert.strictEqual(O.decodeChar('3'), 3, 'calibrar corrigiu o ensino errado');
  assert.strictEqual(J([api.state.floorLearn.levels[4].chars, api.state.floorLearn.levels[4].stacks]), J([['4'], [1024]]));

  // ---------- 2) quarto 17: alturas misturadas, mobis em cima (até um mobi de altura inteira), sofá 2×2, gente sentada
  const mixed = [
    'xxxxxxxxxx',
    'x123456789',
    '0abcdefg12',
    'x333344445',
    'x333344445',
    'x777700000',
  ];
  enter(ws, mixed, {
    furni: [
      { sprite: 13, x: 2, y: 1, lvz: 2 },          // cadeira (altura 1) no nível 2: topo 3 = parece nível 3
      { sprite: 20, x: 2, y: 1, lvz: 3 },          // mesa empilhada em cima da cadeira
      { sprite: 70, x: 1, y: 3, lvz: 3 },          // sofá 2×2 no nível 3
      { sprite: 31, x: 7, y: 2, lvz: 14.5 },       // luminária flutuando com :up (não está no chão)
      { sprite: 13, x: 8, y: 2, lvz: 1 },          // cadeira no nível 1
    ],
    units: [{ id: 9, x: 4, y: 5, lvz: 7 }, { id: 10, x: 8, y: 2, lvz: 1.5, sit: true }],
    heights: { 13: 1, 20: 0.75, 70: 1, 31: 1.2 },
  });
  const levelsNow = () => mixed.map((r, y) => [...r].map((c, x) => (c === 'x' ? 'x' : String(O.tileObs(x, y).level))).join(','));
  const truth = mixed.map((r) => [...r].map((c) => (c === 'x' ? 'x' : String(lvOf(c)))).join(','));
  assert.strictEqual(J(levelsNow()), J(truth), 'quarto 17: todos os níveis certos');
  let chk = O.check();
  assert.strictEqual(J([chk.tiles, chk.unknown, chk.bad.length, chk.agree === chk.compared]), J([46, 0, 0, true]));
  assert.strictEqual(O.tileObs(2, 1).src.furni, 2, 'mobi mais baixo = altura do piso');
  assert.strictEqual(O.tileObs(7, 2).src.furni, null, 'luminária flutuando não conta');
  assert.strictEqual(O.tileObs(8, 2).src.avatar, null, 'avatar sentado no mobi não conta');
  // o piso muda ao vivo (sem recarregar): a altura de empilhar nova vale mais que a planta velha
  send(ws, packet(558, (w) => { w.int(1).parts.push(Uint8Array.of(9, 5)); w.short(9 * 256); }));
  assert.strictEqual(O.tileObs(9, 5).level, 9);
  chk = O.check();
  assert.strictEqual(J(chk.bad.map((b) => [b.x, b.y, b.ref, b.k, b.v])), J([[9, 5, 0, 'stack', 9]]), 'conferir mostra a planta velha');

  // ---------- 3) quarto de outra pessoa sem a planta normal, cheio de mobis (o problema do sistema antigo)
  const other = [
    'xxxxxxxx',
    'x2222111',
    '02222111',
    'x3333000',
    'x3333000',
  ];
  enter(ws, other, {
    plan: false,
    furni: [
      { sprite: 13, x: 1, y: 1, lvz: 2 }, { sprite: 13, x: 2, y: 1, lvz: 2 }, // cadeiras no nível 2 (topo 3)
      { sprite: 70, x: 1, y: 3, lvz: 3 },                                    // sofá 2×2 no nível 3 (topo 4)
      { sprite: 20, x: 6, y: 1, lvz: 1 },                                    // mesa no nível 1
    ],
    heights: { 13: 1, 20: 0.75, 70: 1 },
  });
  await sleep(400); // a planta deduzida é refeita depois que os mobis chegam
  assert.strictEqual(api.state.room.planDerived, true);
  assert.strictEqual(J(api.state.room.heightmap.split('\r')), J(other), 'planta deduzida igual à verdadeira');
  assert.strictEqual(J(O.check().bad), '[]');

  // ---------- 4) hotel fora do padrão (empilhar = 200 × altura + 50, avatar z = metade): 3 alturas calibradas bastam
  O.clear();
  for (const n of [1, 2, 5]) {
    enter(ws, uniform(n), { enc: ODD, plan: false, units: [{ id: 9, x: 5, y: 4, lvz: n }] });
    O.calibrate(n);
  }
  f = O.formula();
  const k3 = (v) => Math.round(v * 1000) / 1000;
  assert.strictEqual(J([k3(f.stack.a), k3(f.stack.b), f.stack.std, k3(f.z.a), k3(f.z.b), f.z.std]), J([200, 50, false, 0.5, 0, false]));
  assert.strictEqual(O.decodeStack(200 * 9 + 50), 9, 'altura 9 sem ter calibrado: pela conta');
  assert.strictEqual(O.decodeZ(6.5), 13);
  const oddRoom = [
    'xxxxxxxx',
    'x9999111',
    '09999111',
    'x3333cc0',
    'x3333cc0',
  ];
  enter(ws, oddRoom, {
    enc: ODD, plan: false,
    furni: [{ sprite: 13, x: 1, y: 1, lvz: 9 }, { sprite: 70, x: 1, y: 3, lvz: 3 }, { sprite: 13, x: 5, y: 3, lvz: 12 }],
    units: [{ id: 11, x: 6, y: 4, lvz: 12 }],
    heights: { 13: 1, 70: 1 },
  });
  await sleep(400);
  assert.strictEqual(J(api.state.room.heightmap.split('\r')), J(oddRoom), 'hotel fora do padrão: planta certa');

  // ---------- 5) vários pisos no mesmo quarto, por seleção (arrastar no mapa): 3 à esquerda, 7 à direita
  O.clear();
  const two = [
    'xxxxxxxx',
    'x3337777',
    '03337777',
    'x3337777',
  ];
  enter(ws, two, { enc: ODD, plan: false, furni: [{ sprite: 13, x: 5, y: 2, lvz: 7 }], heights: { 13: 1 } });
  const area = (x0, x1) => { const k = []; for (let y = 1; y <= 3; y++) for (let x = x0; x <= x1; x++) k.push(x + ',' + y); return k; };
  let r = O.teachArea(3, [...area(1, 3), '0,2']);               // a porta (nível 0) entrou na seleção sem querer
  assert.strictEqual(J([r.used.length, r.other, r.stack]), J([9, 1, 650]), 'a porta ficou de fora');
  r = O.teachArea(7, area(4, 7));                               // o mobi em cima não atrapalha
  assert.strictEqual(J([r.used.length, r.other, r.stack]), J([12, 0, 1450]));
  f = O.formula();
  assert.strictEqual(J([k3(f.stack.a), k3(f.stack.b), f.stack.std]), J([200, 50, false]), 'a conta saiu de um quarto só');
  assert.strictEqual(O.decodeStack(200 * 5 + 50), 5);
  const marks = O.taught();
  assert.strictEqual(J([marks.size, marks.get('1,1'), marks.get('6,3'), marks.has('0,2')]), J([21, 3, 7, false]), 'altura de piso aprendida em cada quadrado');

  // ---------- 6) a planta velha (o piso mudou ao vivo) não é ensinada
  O.clear();
  enter(ws, ['xxxxx', 'x0000', '00000', 'x0000']);
  send(ws, packet(558, (w) => { w.int(1).parts.push(Uint8Array.of(2, 2)); w.short(5 * 256); }));
  r = O.teachArea(5, ['2,2']);
  assert.strictEqual(J([r.char, r.stack, api.state.floorLearn.levels[5].chars]), J([null, 1280, []]));

  console.log(api.state.log.filter((l) => l.includes('Piso:')).join('\n'));
  console.log('\nOK: calibração e leitura de quartos de outras pessoas passaram.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
