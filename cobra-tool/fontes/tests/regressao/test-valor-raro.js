const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const fp = require('./fake-packets.js');
const { furnidata, packet, room, floorItem } = fp;

// 💎 Valor do raro: clicar num mobi que está na tabela do Império Habblet (embutida pelo gerar_versoes.py a partir do
// arquivo do bot) mostra o valor num balão só na tela de quem clicou. O clique segue para o hotel normalmente.
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
furnidata.roomitemtypes.furnitype.push(
  { id: 80, classname: 'vikings_throne', name: 'A Guerra dos Habblets', xdim: 1, ydim: 1 },
  { id: 81, classname: 'rare_colourable_pillow*3', name: 'Almofada Água-Marinha', xdim: 1, ydim: 1 },
);
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; this.sent = []; }
  send(buf) { this.sent.push(new DataView(buf).getInt16(4)); }
}
(async () => {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  const R = api.raros;

  // a tabela veio do arquivo do bot
  assert.ok(R.total > 2000, `tabela com ${R.total} raros`);
  assert.match(R.fonte, /^\d\d\/\d\d\/\d{4}$/);
  assert.strictEqual(JSON.stringify(R.valor('vikings_throne')), JSON.stringify({ preco: 4, lotes: 0 }));
  assert.strictEqual(JSON.stringify(R.valor('HOGWARTS_DARKMARK')), JSON.stringify({ preco: 15, lotes: 600 }), 'LTD com lotes, sem ligar para maiúsculas');
  assert.strictEqual(R.valor('chair_plasto'), null, 'mobi comum não tem valor');

  // formato igual ao do bot: R$ 2.500 / R$ 0,20
  R.mostrar('Lareira', 'hween_c16_fireplace');
  assert.ok(R.ultimo.texto.includes('R$ 2.500') && R.ultimo.texto.includes('LTD 1 lotes'), R.ultimo.texto);
  R.mostrar('Abajur', 'pj_c26_nightlightbunny');
  assert.ok(R.ultimo.texto.endsWith('R$ 0,20'), R.ultimo.texto);

  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('Fulano')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap,
    packet(1778, (w) => {
      w.int(0).int(3);
      floorItem(w, { id: 700, sprite: 80, x: 3, y: 3, z: 0, rot: 0, owner: 1, state: '0' });
      floorItem(w, { id: 701, sprite: 13, x: 4, y: 3, z: 0, rot: 0, owner: 1, state: '0' });
      floorItem(w, { id: 702, sprite: 81, x: 5, y: 3, z: 0, rot: 0, owner: 1, state: '0' });
    }),
    packet(1369, (w) => w.int(0).int(0)));
  const jogo = (p) => ws.send(p.slice().buffer); // o que o jogo manda (passa pelo plugin)

  // clicar no raro: o valor aparece e o clique segue para o hotel
  const antes = ws.sent.length;
  jogo(packet(355, (w) => w.int(700)));
  assert.strictEqual(R.ultimo.nome, 'A Guerra dos Habblets');
  assert.strictEqual(R.ultimo.texto, 'A Guerra dos Habblets: R$ 4');
  assert.strictEqual(ws.sent.slice(antes).join(','), '355', 'o clique foi para o hotel');

  // clicar num mobi comum: nada muda
  const t = R.ultimo.t;
  await sleep(5);
  jogo(packet(355, (w) => w.int(701)));
  assert.strictEqual(R.ultimo.t, t, 'mobi sem valor não abre balão');

  // raro de cor (com *) e LTD
  jogo(packet(355, (w) => w.int(702)));
  assert.strictEqual(R.ultimo.texto, 'Almofada Água-Marinha: R$ 15 · LTD 100 lotes');

  // nenhum pacote foi mandado para o quarto (é só na tela de quem clicou)
  assert.ok(!ws.sent.some((h) => h === 1314 || h === 1543 || h === 2085), 'nada no chat');
  console.log('ok: valor do raro no clique (', R.total, 'raros, valores de', R.fonte, ')');
})().catch((e) => { console.error(e); process.exit(1); });
