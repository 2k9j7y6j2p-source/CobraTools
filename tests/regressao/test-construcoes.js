// Aba Construções: Iniciar → montar → Parar guarda a construção; comprar N vezes; colocar em outro lugar.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}

(async () => {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  const P = api.paste;
  const B = P.floorObserve.builds;
  const fast = { placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300, heightTimeout: 300, commandDelay: 1,
    inventoryTimeout: 500, parkWait: 1, walkStep: 1, log: () => {} }; // sem confirm: a construção não pode pedir confirmação
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  // meu quarto: uma cadeira minha que já estava lá (não entra na construção)
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap,
    packet(1778, (w) => { w.int(1).int(1).str('eu').int(1); floorItem(w, { id: 1, sprite: 13, x: 1, y: 1, z: 0, rot: 0, owner: 1, state: '0' }); }),
    packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.roomItems.push({ id: 1, sprite: 13, x: 1, y: 1, z: 0, rot: 0, owner: 1, state: '0' });

  // 1) Iniciar → você monta → Parar
  B.start();
  const add = (it, owner = 1) => send(packet(1534, (w) => { floorItem(w, { rot: 0, state: '0', owner, ...it }); w.str(owner === 1 ? 'eu' : 'outro'); }));
  add({ id: 501, sprite: 13, x: 3, y: 4, z: 0, rot: 2 });                // cadeira
  add({ id: 502, sprite: 20, x: 4, y: 4, z: 0, state: '' });             // mesa
  add({ id: 503, sprite: 20, x: 4, y: 4, z: 0.75, state: '' });          // mesa em cima da mesa
  add({ id: 504, sprite: 31, x: 5, y: 5, z: 0 });                        // luminária que você tirou depois
  add({ id: 505, sprite: 31, x: 6, y: 6, z: 0 }, 7);                     // mobi de outra pessoa: não entra
  send(packet(2703, (w) => w.str('504').bool(false).int(1).int(0)));
  const b = B.stop();
  assert.strictEqual(J(b.items.map((i) => [i.spriteId, i.dx, i.dy, i.rz, i.rot])), J([[13, 0, 0, 0, 2], [20, 1, 0, 0, 0], [20, 1, 0, 0.75, 0]]));
  assert.strictEqual(J([b.w, b.h]), J([2, 1]));
  assert.strictEqual(J(B.counts(b).map((c) => [c.name, c.qty])), J([['Mesa Quadrada', 2], ['Cadeira de Plástico', 1]]));
  assert.strictEqual(B.list().length, 1);

  // 2) comprar 3 vezes: 3 cadeiras e 6 mesas
  await B.job('buy', b, { times: 3, ctx: fast });
  const bought = {};
  for (const p of srv.purchases) bought[p.sprite] = (bought[p.sprite] || 0) + p.amount;
  assert.strictEqual(J(bought), J({ 13: 3, 20: 6 }));
  const n = srv.purchases.length;

  // 3) colocar 3 de uma vez, lado a lado (→, 1 quadrado de espaço), sem confirmação: usa os 3 jogos comprados
  B.setPlace({ n: 3, dir: 'x', gap: 1 });
  assert.strictEqual(J(B.anchors(b, 1, 6)), J([{ x: 1, y: 6 }, { x: 4, y: 6 }, { x: 7, y: 6 }]));
  await B.job('place', b, { anchors: B.anchors(b, 1, 6), ctx: fast });
  assert.strictEqual(srv.purchases.length, n, 'colocou com o que já tinha no inventário');
  const at = (y) => srv.roomItems.filter((o) => o.id !== 1 && o.y === y).map((o) => [o.sprite, o.x, o.z, o.rot]).sort((a, c) => a[1] - c[1] || a[2] - c[2]);
  assert.strictEqual(J(at(6)), J([[13, 1, 0, 2], [20, 2, 0, 0], [20, 2, 0.75, 0], [13, 4, 0, 2], [20, 5, 0, 0], [20, 5, 0.75, 0], [13, 7, 0, 2], [20, 8, 0, 0], [20, 8, 0.75, 0]]));
  // 4) mais uma, para baixo: acabou o inventário → compra o que falta sozinho, sem perguntar
  B.setPlace({ n: 1, dir: 'y', gap: 0 });
  await B.job('place', b, { anchors: B.anchors(b, 6, 8), buy: true, ctx: fast });
  assert.ok(srv.purchases.length > n, 'comprou o que faltava sem confirmação');
  assert.strictEqual(J(at(8)), J([[13, 6, 0, 2], [20, 7, 0, 0], [20, 7, 0.75, 0]]));
  assert.ok(srv.roomItems.some((o) => o.id === 1 && o.x === 1 && o.y === 1), 'a cadeira que já estava no quarto não foi mexida');

  // 5) clique para colocar: o quadrado clicado é o 1º mobi da construção e ela tem que caber inteira no quarto
  //    (o quarto de teste vai de x 1..9 e y 1..8; a coluna 0 e a linha 0 são x)
  assert.strictEqual(J(B.fit(b, 5, 5)), J({ x: 5, y: 5, z: 0, moved: false }), 'cabe: o 1º mobi (a cadeira) vai no clique');
  assert.strictEqual(J(B.fit(b, 9, 3)), J({ x: 8, y: 3, z: 0, moved: true }), 'não cabe (a mesa sairia em x 10): empurra para dentro');
  assert.strictEqual(J(B.fit(b, 0, 0)), J({ x: 1, y: 1, z: 0, moved: true }), 'clique na borda x: vai para o lugar mais perto que cabe');
  const b3 = { name: 'deslocada', items: [{ spriteId: 13, dx: 2, dy: 1, rz: 0, rot: 0 }, { spriteId: 20, dx: 0, dy: 0, rz: 0, rot: 0 }] };
  assert.strictEqual(J(B.fit(b3, 4, 4)), J({ x: 2, y: 3, z: 0, moved: false }), 'o clique é o 1º mobi da lista, não o canto');
  const alta = { name: 'alta', items: [{ spriteId: 20, dx: 0, dy: 0, rz: 0, rot: 0 }, { spriteId: 20, dx: 0, dy: 0, rz: 70, rot: 0 }] };
  assert.strictEqual(B.fit(alta, 3, 3).z, -8, 'alta demais: desce com :up negativo para o topo caber no 63');
  // colocar pelo clique usa o lugar ajustado e a mesma altura para todos os mobis
  const antes = srv.roomItems.length;
  B.setPlace({ buy: true });
  await B.placeAt(b, 8, 2, { ctx: fast }); // fora do quarto agora é recusado com aviso; 8 é o último que cabe
  assert.strictEqual(J(at(2)), J([[13, 8, 0, 2], [20, 9, 0, 0], [20, 9, 0.75, 0]]), 'colocou inteira dentro do quarto');
  assert.strictEqual(srv.roomItems.length, antes + 3);

  console.log('OK: construções (gravar, comprar N vezes e colocar) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
