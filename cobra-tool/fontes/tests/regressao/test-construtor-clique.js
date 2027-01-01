const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const fp = require('./fake-packets.js');
const { furnidata, packet, fakeServer, room, floorItem, HEIGHTS } = fp;

// "Altura do clique": ela só clica para pôr o mobi e o plugin acerta o :up pela altura do que já está no quadrado.
// Sombra no chão vai a 0; sombra em cima de sombra vai 0,1 acima (as duas camadas da Martinha).
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
furnidata.roomitemtypes.furnitype.push({ id: 70, classname: 'square_shadow', name: 'Sombra quadrada', xdim: 1, ydim: 1 });
HEIGHTS[70] = 0.001;
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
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
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('Cobra')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.habbletUp = true;       // o :up do Habblet vale para os próximos mobis colocados
  srv.stickyMode = 'place';
  srv.heights[70] = 0.001;
  srv.inventory = [950, 951, 952].map((id) => ({ id, type: 'S', sprite: 70, state: '0' })).concat([{ id: 900, type: 'S', sprite: 13, state: '0' }]);
  // uma mesa (0,75 de altura) no quadrado 4,3
  srv.roomItems.push({ id: 600, sprite: 20, x: 4, y: 3, z: 0, rot: 0, state: '0' });
  send(packet(1534, (w) => { floorItem(w, { id: 600, sprite: 20, x: 4, y: 3, z: 0, rot: 0, owner: 1, state: '0' }); w.str('eu'); }));
  const C = api.paste.floorObserve.construtor;
  const jogo = (p) => ws.send(p.slice().buffer); // o que o jogo manda (passa pelo plugin)
  C.modo(true);
  C.clique(true);
  for (let t = 0; t < 60 && !C.compra.carregado; t++) await sleep(50);
  const ordem = [];
  const onServer = ws.onServer;
  ws.onServer = (buf) => { const dv = new DataView(buf); const hd = dv.getInt16(4); if (hd === 1258 || hd === 1314) ordem.push(hd); onServer(buf); };
  const poe = async (txt) => {
    const n = srv.roomItems.length;
    jogo(packet(1258, (w) => w.str(txt)));
    for (let t = 0; t < 80 && srv.roomItems.length === n; t++) await sleep(50);
    return srv.roomItems[srv.roomItems.length - 1];
  };
  const a = await poe('950 3 3 0');
  assert.ok(a && a.id === 950, 'a primeira sombra foi colocada');
  assert.deepStrictEqual(srv.commands, [':up 0'], 'sombra no chão: :up 0 antes de colocar');
  assert.deepStrictEqual(ordem.slice(0, 2), [1314, 1258], 'o :up vai antes do colocar');
  assert.strictEqual(a.z, 0, 'primeira camada no 0');
  const b = await poe('951 3 3 2');
  assert.strictEqual(b.id, 951);
  assert.strictEqual(srv.commands[srv.commands.length - 1], ':up 0.1', 'sombra em cima de sombra: :up 0.1');
  assert.strictEqual(b.z, 0.1, 'segunda camada 0,1 acima');
  const c = await poe('900 4 3 0');
  assert.strictEqual(c.id, 900);
  assert.strictEqual(srv.commands[srv.commands.length - 1], ':up 0.75', 'cadeira no quadrado da mesa: :up no topo da mesa');
  assert.strictEqual(c.z, 0.75, 'a cadeira ficou em cima da mesa');
  // desligado: o colocar passa direto, sem :up
  C.clique(false);
  const k = srv.commands.length;
  const d = await poe('952 6 3 0');
  assert.strictEqual(d.id, 952);
  assert.strictEqual(srv.commands.length, k, 'com a opção desligada não manda :up');
  console.log('ok: altura do clique — sombra 0, sombra sobre sombra 0,1, em cima da mesa 0,75');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
