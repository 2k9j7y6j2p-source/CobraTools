// Copiar e colar wired: cola TODOS os lidos (compra o que falta, tenta de novo o que o hotel não respondeu, não repete
// o que já entrou) e a 1ª pilha cai exatamente no quadrado clicado.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer, floorItem, CATALOG, TREE } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}
const TRG = 7001, ACT = 7002;
const WIRED = [
  { id: TRG, classname: 'wf_trg_says_something', name: 'ATIVADOR WIRED: Diz Algo', xdim: 1, ydim: 1 },
  { id: ACT, classname: 'wf_act_teleport_to', name: 'EFEITO WIRED: Teleportar para Mobi', xdim: 1, ydim: 1 },
  { id: 13, classname: 'chair_plasto', name: 'Cadeira de Plástico', xdim: 1, ydim: 1, offerid: 13 }, // o índice do catálogo diz a página dela
];
const defPacket = (header, id, sprite, o) => packet(header, (w) => {
  w.bool(false).int(20).int(o.ids.length); o.ids.forEach((x) => w.int(x));
  w.int(sprite).int(id).str(o.s).int(0).int(0);
  w.int(1).int(100).int(1).int(0).int(0).int(0).int(0).int(0).int(0).int(0);
  if (header === 1434) w.int(0).int(0); else w.int(0);
});

(async () => {
  const perguntas = [];
  const ctx = { location: {host:'www.habblet.city'},
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: (m) => { perguntas.push(m); return true; },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  api.ingestFurnidata(JSON.stringify({ roomitemtypes: { furnitype: WIRED } }), 'wired.json');
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  // duas pilhas e a cadeira que elas usam, que fica no canto de cima (antes o clique valia para esse canto)
  const inicio = [
    { id: 1, sprite: 13, x: 2, y: 2 },
    { id: 11, sprite: TRG, x: 5, y: 4 }, { id: 12, sprite: ACT, x: 5, y: 4, z: 0.5 },
    { id: 21, sprite: TRG, x: 3, y: 6 }, { id: 22, sprite: ACT, x: 3, y: 6, z: 0.5 }, { id: 23, sprite: ACT, x: 3, y: 6, z: 1 },
  ].map((o) => ({ z: 0, rot: 0, owner: 1, state: '0', ...o }));
  send(packet(2725, (w) => w.int(1).str('eu')));
  const planta = Array(40).fill('0'.repeat(40)).join('\r');
  send(packet(2031, (w) => w.str('model_custom').int(999)), packet(1301, (w) => w.bool(true).int(0).str(planta)),
    packet(1778, (w) => { w.int(1).int(1).str('eu').int(inicio.length); inicio.forEach((o) => floorItem(w, o)); }), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999; srv.heightmap = planta; srv.stickyMode='place'; srv.habbletUp=true;
  srv.roomItems.push(...inicio.map((o) => ({ ...o })));
  // nenhum wired no inventário: todos estão à venda na loja
  srv.inventory.length = 0;
  TREE.children.push({ id: 70, name: 'wired', caption: 'Wired', children: [] });
  CATALOG[70] = [{ offerId: 701, sprite: TRG, type: 's', credits: 3, bundle: true }, { offerId: 702, sprite: ACT, type: 's', credits: 3, bundle: true }];

  const cfg = { 11: { s: ':a', ids: [] }, 12: { s: '', ids: [1] }, 21: { s: ':b', ids: [] }, 22: { s: '', ids: [1] }, 23: { s: '', ids: [1] } };
  const mudo = new Set([21]);           // a 1ª vez que abro este, o hotel não responde
  let mudoNovo = 1, escondido = false;  // ao programar, o 1º que abro também não responde
  const base = ws.onServer;
  ws.onServer = (buf) => {
    const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset), header = dv.getInt16(4);
    const texto = (q) => new TextDecoder().decode(u8.subarray(q + 2, q + 2 + dv.getUint16(q)));
    if (header === 99) {
      const id = dv.getInt32(6), it = srv.roomItems.find((o) => o.id === id);
      if (it && (it.sprite === TRG || it.sprite === ACT)) {
        if (mudo.delete(id)) return;
        if (id > 100 && mudoNovo > 0) { mudoNovo--; return; }
        setTimeout(() => send(defPacket(it.sprite === TRG ? 383 : 1434, id, it.sprite, cfg[id] || { s: '', ids: [] })), 2);
        return;
      }
    }
    if (header === 1314 && texto(6) === ':hidewired') { escondido = !escondido; return; }
    if (header === 1258 && escondido) {
      const inv = srv.inventory.find((o) => o.id === +texto(6).split(' ')[0]);
      if (inv && (inv.sprite === TRG || inv.sprite === ACT)) {
        setTimeout(() => send(packet(1992, (w) => w.str('generic').int(2).str('display').str('BUBBLE').str('message').str('Você não pode colocar wireds enquanto eles estiverem escondidos!'))), 2);
        return;
      }
    }
    if (header === 1520 || header === 2281) {
      let q = 6; const id = dv.getInt32(q); q += 4; q += 4 + 4 * dv.getInt32(q);
      const s = texto(q); q += 2 + dv.getUint16(q);
      const n = dv.getInt32(q); q += 4; const ids = []; for (let k = 0; k < n; k++) { ids.push(dv.getInt32(q)); q += 4; }
      cfg[id] = { s, ids };
      setTimeout(() => send(packet(1155, () => {})), 2);
      return;
    }
    base(buf);
  };
  const W = api.paste.floorObserve.wired;
  const cola = async (x, y) => { W.start(W.copied.id); W.tap(x, y); for (let t = 0; t < 1500 && W.state.step; t++) await sleep(50); assert.strictEqual(W.state.step, null, 'terminou'); };
  const em = (x, y) => srv.roomItems.filter((o) => o.x === x && o.y === y).map((o) => o.sprite).sort();

  await W.read();
  assert.strictEqual(W.reading.defs.size, 5, 'leu todos, inclusive o que o hotel não respondeu na primeira vez');

  // escolhi primeiro a pilha de 5,4 e depois a de 3,6: a 1ª é a de 5,4
  const cp = W.copy(['5,4', '3,6'], 'teste');
  assert.strictEqual(cp.items.length, 6);
  await cola(20, 20);
  const dump = api.state.log.slice(-25).join('\n');
  assert.deepStrictEqual(em(20, 20), [TRG, ACT], 'a 1ª pilha ficou no quadrado clicado, inteira\n' + dump);
  assert.deepStrictEqual(em(18, 22), [TRG, ACT, ACT], 'a 2ª pilha no lugar dela em relação à 1ª, inteira');
  assert.deepStrictEqual(em(17, 18), [13], 'a cadeira foi junto');
  assert.strictEqual(srv.purchases.reduce((a, p) => a + p.amount, 0), 6, 'comprei só o que faltava');
  const novos = srv.roomItems.filter((o) => o.id > 100 && o.sprite !== 13), cadeira = srv.roomItems.find((o) => o.id > 100 && o.sprite === 13);
  assert.ok(novos.every((o) => cfg[o.id]), 'todos programados, inclusive o que não abriu na primeira vez');
  assert.ok(novos.filter((o) => o.sprite === ACT).every((o) => cfg[o.id].ids[0] === cadeira.id), 'apontando para a cadeira nova');
  assert.ok(perguntas.some(t=>t.startsWith('Comprar ')) && perguntas.some(t=>t.startsWith('Montar ')), 'confirma posição e valor antes da compra');

  // quartos com os wired escondidos: o que já entrou não é colocado de novo
  escondido = true;
  await cola(30, 20);
  assert.deepStrictEqual(em(30, 20), [TRG, ACT]);
  assert.deepStrictEqual(em(28, 22), [TRG, ACT, ACT]);
  assert.deepStrictEqual(em(27, 18), [13], 'uma cadeira só');
  assert.strictEqual(srv.purchases.reduce((a, p) => a + p.amount, 0), 12, 'sem compra repetida');

  // cópia antiga (sem a 1ª pilha marcada): vale a pilha mais de cima
  delete cp.primeira;
  await cola(10, 30);
  assert.deepStrictEqual(em(10, 30), [TRG, ACT]);

  // Plano inválido é rejeitado antes da primeira compra ou colocação.
  const antesParcial=[srv.roomItems.length,srv.purchases.length,perguntas.length];
  await cola(1,36);
  assert.deepStrictEqual(em(1,36),[]);
  assert.deepStrictEqual([srv.roomItems.length,srv.purchases.length,perguntas.length],antesParcial);
  assert.ok(api.state.log.some(l=>/fora do piso/.test(l)));
  console.log('ok: cola todos os wired lidos e a 1ª pilha cai no quadrado clicado');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
