const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer, room, floorItem } = require('./fake-packets.js');

// Modo construtor: o mobi que você está colocando acabou → o próximo clique no jogo compra mais dele
// (a quantidade que a pessoa escolhe na aba; padrão 50, 0 = não compra).
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
  srv.inventory = [{ id: 900, type: 'S', sprite: 13, state: '0' }]; // só 1 cadeira
  const C = api.paste.floorObserve.construtor;
  const jogo = (p) => ws.send(p.slice().buffer); // o que o jogo manda (passa pelo plugin)
  C.modo(true);
  for (let t = 0; t < 60 && !C.compra.carregado; t++) await sleep(50);
  assert.ok(C.compra.carregado, 'leu o inventário ao ligar o modo');
  jogo(packet(1258, (w) => w.str('900 2 2 0')));         // coloca a última cadeira
  await sleep(50);
  assert.strictEqual(C.compra.pendente, 13, 'acabou a cadeira: espera o clique');
  assert.strictEqual(srv.purchases.length, 0, 'ainda não comprou');
  jogo(packet(3320, (w) => w.int(3).int(3)));            // clica no jogo
  for (let t = 0; t < 200 && !srv.purchases.length; t++) await sleep(50);
  assert.strictEqual(srv.purchases.length, 1, 'comprou depois do clique');
  assert.deepStrictEqual([srv.purchases[0].sprite, srv.purchases[0].amount], [13, 50], 'mais 50 do mesmo mobi, numa compra só');
  for (let t = 0; t < 100 && (C.compra.comprando || (C.compra.conta.get(13) || 0) < 50); t++) await sleep(50);
  assert.strictEqual(C.compra.conta.get(13), 50, 'as 50 cadeiras novas entraram na conta do inventário');
  jogo(packet(3320, (w) => w.int(4).int(4)));            // outro clique, ainda tem: não compra
  await sleep(300);
  assert.strictEqual(srv.purchases.length, 1, 'com mobi no inventário, clicar não compra');
  // clicar num mobi que está no alto (z 1.5, tamanho 1) com "em cima" ligado: :up no topo dele
  send(packet(1534, (w) => { floorItem(w, { id: 777, sprite: 13, x: 1, y: 1, z: 1.5, rot: 0, owner: 1, state: '0', height: 1 }); w.str('eu'); }));
  await sleep(20);
  C.emCima(true);
  const antes = srv.commands.length;
  jogo(packet(355, (w) => w.int(777)));
  for (let t = 0; t < 60 && srv.commands.length === antes; t++) await sleep(50);
  assert.ok(srv.commands.slice(antes).includes(':up 2.5'), 'clicou no mobi do alto: :up no topo dele (' + JSON.stringify(srv.commands.slice(antes)) + ')');
  // "mesma altura" (sombras): clicar no mesmo mobi põe o :up na altura dele (1.5)
  C.mesma(true);
  const antes2 = srv.commands.length;
  jogo(packet(355, (w) => w.int(777)));
  for (let t = 0; t < 60 && srv.commands.length === antes2; t++) await sleep(50);
  assert.ok(srv.commands.slice(antes2).includes(':up 1.5'), 'mesma altura: :up 1.5 (' + JSON.stringify(srv.commands.slice(antes2)) + ')');
  C.mesma(false);
  // a pessoa escolhe 3; a luminária não deixa comprar várias numa compra: 3 compras de 1
  assert.strictEqual(C.lote(3), 3);
  srv.inventory.push({ id: 960, type: 'S', sprite: 31, state: '0' });
  await C.compra.carregando; C.compra.carregado = false; jogo(packet(3150, () => {})); // relê o inventário
  for (let t = 0; t < 60 && !C.compra.inv.has(960); t++) await sleep(50);
  const p0 = srv.purchases.length;
  jogo(packet(1258, (w) => w.str('960 7 7 0')));
  await sleep(50);
  assert.strictEqual(C.compra.pendente, 31, 'acabou a luminária');
  jogo(packet(3320, (w) => w.int(3).int(3)));
  for (let t = 0; t < 160 && srv.purchases.length < p0 + 3; t++) await sleep(50);
  assert.deepStrictEqual(srv.purchases.slice(p0).map((x) => [x.sprite, x.amount]), [[31, 1], [31, 1], [31, 1]], 'escolheu 3: comprou 3');
  for (let t = 0; t < 100 && C.compra.comprando; t++) await sleep(50);
  // 0 = não compra
  C.lote(0);
  const p1 = srv.purchases.length;
  const lum = srv.inventory.filter((i) => i.sprite === 31);
  for (const it of lum) jogo(packet(1258, (w) => w.str(`${it.id} 8 ${lum.indexOf(it)} 0`)));
  await sleep(50);
  jogo(packet(3320, (w) => w.int(3).int(3)));
  await sleep(300);
  assert.strictEqual(srv.purchases.length, p1, 'com 0 não compra');
  C.lote(50);
  // modo desligado: acabar e clicar não compra
  C.modo(false);
  const nova = srv.inventory.find((i) => i.sprite === 13);
  jogo(packet(1258, (w) => w.str(`${nova.id} 5 5 0`)));
  jogo(packet(3320, (w) => w.int(6).int(6)));
  await sleep(400);
  assert.strictEqual(srv.purchases.length, p1, 'com o modo desligado não compra');
  console.log('ok: modo construtor compra a quantidade escolhida (50, 3, ou 0 = nada) do mobi que acabou, no clique seguinte');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
