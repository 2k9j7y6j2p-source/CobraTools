const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const fp = require('./fake-packets.js');
const { furnidata, packet, floorItem } = fp;

// 🏃 Autoclick "atravessar desviando dos mobis que se mexem": quarto de mentira com 3 faixas, cada uma com um mobi que
// anda de um lado para o outro (como um wired que move, pelo pacote 3207). Se um mobi pega o boneco, o "jogo" manda o
// boneco de volta para o começo. O boneco tem que chegar do outro lado.
const code = fs.readFileSync(process.argv[2], 'utf8').replace('DV_LEARN_MS = 180000', 'DV_LEARN_MS = 1500') /* aprende por 3 min de propósito; aqui basta pouco */;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PASSO = 250; // os mobis andam 1 quadrado a cada 250 ms; o boneco também

function quarto() {
  const rows = ['x'.repeat(12)];
  for (let y = 1; y <= 10; y++) rows.push('x' + '0'.repeat(10) + 'x');
  rows.push('x'.repeat(12));
  return rows.join('\r');
}

async function rodar(desviar) {
  const doc = new EventTarget();
  doc.getElementById = () => null;
  doc.querySelector = () => null;
  let server = null;
  class FakeWS extends EventTarget {
    constructor(url) { super(); this.url = url; this.readyState = 1; }
    send(buf) { if (server) server(buf); }
  }
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    CustomEvent, document: doc,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const A = ctx.__roomCopier.autoclick;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const chega = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };

  // mobis: 5 faixas (y = 7, 6, 5, 4 e 3; a 7 e a 6 grudadas), algumas com 2 mobis em sentidos contrários,
  // andando no x de 1 a 10 e voltando
  const movers = [
    { id: 801, x: 2, y: 7, dx: 1 }, { id: 802, x: 8, y: 7, dx: -1 },
    { id: 803, x: 9, y: 6, dx: -1 }, { id: 804, x: 3, y: 6, dx: 1 },
    { id: 805, x: 4, y: 5, dx: 1 },
    { id: 806, x: 7, y: 4, dx: -1 }, { id: 807, x: 1, y: 4, dx: 1 },
    { id: 808, x: 5, y: 3, dx: 1 },
  ];
  const inicio = { x: 5, y: 9 };
  const boneco = { x: inicio.x, y: inicio.y, alvo: null, andando: false };
  let colisoes = 0;
  let fim = false;
  chega(packet(2725, (w) => w.int(1).str('Cobra')));
  chega(packet(2031, (w) => w.str('model_custom').int(999)),
    packet(1301, (w) => w.bool(true).int(-1).str(quarto())),
    packet(1778, (w) => { w.int(0).int(movers.length); movers.forEach((m) => floorItem(w, { id: m.id, sprite: 13, x: m.x, y: m.y, z: 0, rot: 0, owner: 1, state: '0' })); }),
    packet(1369, (w) => w.int(0).int(0)),
    packet(374, (w) => { w.int(1).int(1).str('Cobra').str('').str('hd-180').int(5).int(boneco.x).int(boneco.y).str('0.0').int(2).int(1); w.str('M').int(0).int(0).str('').str('').int(0).bool(false); }));
  const status = (st) => chega(packet(1640, (w) => w.int(1).int(5).int(boneco.x).int(boneco.y).str('0.0').int(2).int(2).str(st)));
  const pegou = () => movers.some((m) => m.x === boneco.x && m.y === boneco.y);
  const volta = () => { colisoes++; boneco.x = inicio.x; boneco.y = inicio.y; boneco.alvo = null; status('//'); };

  // o "jogo": os mobis andam e o boneco anda um quadrado por vez até onde foi pedido
  (async function mobis() {
    while (!fim) {
      await sleep(PASSO);
      for (const m of movers) {
        const de = { x: m.x, y: m.y };
        if (m.x + m.dx < 1 || m.x + m.dx > 10) m.dx = -m.dx;
        m.x += m.dx;
        chega(packet(3207, (w) => w.int(de.x).int(de.y).int(m.x).int(m.y).int(1).int(m.id).str('0.0').str('0.0').int(-1)));
      }
      if (pegou()) volta();
    }
  })();
  (async function anda() {
    await sleep(PASSO / 2);
    while (!fim) {
      if (boneco.alvo && (boneco.alvo.x !== boneco.x || boneco.alvo.y !== boneco.y)) {
        const nx = boneco.x + Math.sign(boneco.alvo.x - boneco.x), ny = boneco.y + Math.sign(boneco.alvo.y - boneco.y);
        status(`/mv ${nx},${ny},0.0/`);
        await sleep(PASSO * 0.8);
        boneco.x = nx; boneco.y = ny;
        status('//');
        if (pegou()) volta();
        await sleep(PASSO * 0.2);
      } else await sleep(PASSO / 5);
    }
  })();
  const pedidos = [];
  server = (buf) => {
    const dv = new DataView(buf);
    if (dv.getInt16(4) === 3320) { boneco.alvo = { x: dv.getInt32(6), y: dv.getInt32(10) }; pedidos.push(boneco.alvo); }
  };

  if (desviar) {
    A.iniciar({ modo: 'desviar', limite: 0.5, espera: 0 });
    assert.strictEqual(A.estado.pick, 'desviar', A.estado.msg);
    ws.send(packet(3320, (w) => w.int(5).int(2)).slice().buffer); // o clique no quadrado do outro lado (o boneco não anda)
    assert.ok(A.estado.on);
    assert.ok(pedidos.every((p) => Math.max(Math.abs(p.x - inicio.x), Math.abs(p.y - inicio.y)) <= 1), 'o clique do destino não vai para o hotel; só passos de 1 quadrado');
    for (let t = 0; t < 300 && A.estado.on; t++) await sleep(100);
  } else {
    // sem o modo: andar direto para o outro lado, sem olhar os mobis
    boneco.alvo = { x: 5, y: 2 };
    for (let t = 0; t < 100 && !(boneco.x === 5 && boneco.y === 2); t++) { await sleep(100); if (!boneco.alvo) boneco.alvo = { x: 5, y: 2 }; }
  }
  fim = true;
  await sleep(PASSO * 2);
  const umPorVez = pedidos.length > 0 && pedidos.every((p, i) => i === 0 || Math.max(Math.abs(p.x - pedidos[i - 1].x), Math.abs(p.y - pedidos[i - 1].y)) <= 2);
  return { chegou: boneco.x === 5 && boneco.y === 2, colisoes, msg: A.estado.msg, dv: A.estado.dv, umPorVez };
}

(async () => {
  const direto = await rodar(false);
  const r = await rodar(true);
  console.log(`andando direto: ${direto.colisoes} vezes pego · com o modo: ${r.colisoes} vezes pego, ${r.dv && r.dv.passos} passos — ${r.msg}`);
  assert.ok(r.chegou, 'chegou do outro lado');
  assert.match(r.msg, /cheguei do outro lado/);
  assert.ok(r.colisoes <= 1, `pego ${r.colisoes} vezes`);
  assert.ok(r.umPorVez, 'anda um quadrado por vez');
  assert.ok(r.colisoes < direto.colisoes || direto.colisoes === 0, 'desvia melhor que andar direto');
  console.log('ok: atravessar desviando dos mobis que se mexem');
})().catch((e) => { console.error(e); process.exit(1); });
