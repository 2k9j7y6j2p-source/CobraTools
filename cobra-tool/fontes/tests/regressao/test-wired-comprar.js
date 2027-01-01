// Montar wired com o inventário vazio: o clique no chão compra o que falta e monta, sem nenhuma pergunta.
// Vale para os Avançados prontos / Wired Visual (antes paravam com "Faltam no inventário") e para os modelos comuns.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer, floorItem, TREE, CATALOG } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}
const TRG = 7001, TP = 7002, MSG = 7003;
const WIRED = [
  { id: TRG, classname: 'wf_trg_says_something', name: 'ATIVADOR WIRED: Diz Algo', xdim: 1, ydim: 1 },
  { id: TP, classname: 'wf_act_teleport_to', name: 'EFEITO WIRED: Teleportar para Mobi', xdim: 1, ydim: 1 },
  { id: MSG, classname: 'wf_act_alll_message', name: 'EFEITO WIRED: Mensagem para Todos', xdim: 1, ydim: 1 },
];
const defPacket = (header, id, sprite, o) => packet(header, (w) => {
  w.bool(false).int(20).int(o.ids.length); o.ids.forEach((x) => w.int(x));
  w.int(sprite).int(id).str(o.s).int(0).int(0);
  w.int(1).int(100).int(1).int(0).int(0).int(0).int(0).int(0).int(0).int(0);
  if (header === 1434) w.int(0).int(0); else w.int(0);
});

(async () => {
  const perguntas = [];
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: (m) => { perguntas.push(m); return false; },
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
  const planta = Array(30).fill('0'.repeat(30)).join('\r'), cadeira = { id: 1, sprite: 13, x: 1, y: 1, z: 0, rot: 0, owner: 1, state: '0' };
  send(packet(2725, (w) => w.int(1).str('eu')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), packet(1301, (w) => w.bool(true).int(0).str(planta)),
    packet(1778, (w) => { w.int(1).int(1).str('eu').int(1); floorItem(w, cadeira); }), packet(1369, (w) => w.int(0).int(0)));
  api.state.roomInfo.set(999, { id: 999, name: 'meu', ownerId: 1, ownerName: 'eu', description: '' });
  const srv = fakeServer(ws);
  srv.roomId = 999; srv.heightmap = planta;
  srv.roomItems.push({ ...cadeira });
  srv.inventory.length = 0;
  TREE.children.push({ id: 70, name: 'wired', caption: 'Wired', children: [] });
  CATALOG[70] = [TRG, TP, MSG].map((sprite, k) => ({ offerId: 701 + k, sprite, type: 's', credits: 3, bundle: true }));

  const cfg = {}, compras = () => srv.purchases.reduce((a, p) => a + p.amount, 0);
  let vende = true, escondido = false, escondeu = 0;
  const base = ws.onServer;
  ws.onServer = (buf) => {
    const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset), header = dv.getInt16(4);
    if (header === 1314 && new TextDecoder().decode(u8.subarray(8, 8 + dv.getUint16(6))) === ':hidewired') { escondido = !escondido; escondeu++; return; }
    if (header === 1258 && escondido) { // com os wired escondidos o hotel recusa colocar
      setTimeout(() => send(packet(1992, (w) => w.str('generic').int(2).str('display').str('BUBBLE').str('message').str('Você não pode colocar wireds enquanto eles estiverem escondidos!'))), 2);
      return;
    }
    if (header === 3492 && !vende) { setTimeout(() => send(packet(3914, () => {})), 2); return; }
    if (header === 99) {
      const id = dv.getInt32(6), it = srv.roomItems.find((o) => o.id === id);
      if (it && it.sprite >= TRG) { setTimeout(() => send(defPacket(it.sprite === TRG ? 383 : 1434, id, it.sprite, cfg[id] || { s: '', ids: [] })), 2); return; }
    }
    if (header === 1520 || header === 2281) {
      let q = 6; const id = dv.getInt32(q); q += 4; q += 4 + 4 * dv.getInt32(q);
      const s = new TextDecoder().decode(u8.subarray(q + 2, q + 2 + dv.getUint16(q))); q += 2 + dv.getUint16(q);
      const n = dv.getInt32(q); q += 4; const ids = []; for (let k = 0; k < n; k++) { ids.push(dv.getInt32(q)); q += 4; }
      cfg[id] = { s, ids };
      setTimeout(() => send(packet(1155, () => {})), 2);
      return;
    }
    base(buf);
  };
  const W = api.paste.floorObserve.wired;
  const espera = async () => { for (let t = 0; t < 1200 && W.state.step; t++) await sleep(50); assert.strictEqual(W.state.step, null, 'terminou'); };
  const em = (x, y) => srv.roomItems.filter((o) => o.x === x && o.y === y);
  const dump = () => api.state.log.slice(-25).join('\n');

  // Avançado pronto: 1 ativador + 4 mensagens, nada no inventário
  W.start('pr-largada');
  assert.strictEqual(W.state.step, 'tile');
  assert.strictEqual(compras(), 0, 'antes do clique não compra nada');
  W.tap(10, 10); await espera();
  assert.deepStrictEqual(em(10, 10).map((o) => o.sprite).sort(), [TRG, MSG, MSG, MSG, MSG], 'pilha inteira no quadrado clicado\n' + dump());
  assert.strictEqual(compras(), 5, 'comprou as 5 caixas');
  assert.ok(em(10, 10).every((o) => cfg[o.id]), 'todas programadas');
  assert.strictEqual(em(10, 10).map((o) => cfg[o.id].s).filter((s) => s === ':largada').length, 1);

  // só o que falta: já tenho o ativador e uma mensagem
  srv.inventory.push({ id: 9001, type: 'S', sprite: TRG, state: '0' }, { id: 9002, type: 'S', sprite: MSG, state: '0' });
  W.start('pr-largada'); W.tap(14, 10); await espera();
  assert.strictEqual(em(14, 10).length, 5, dump());
  assert.strictEqual(compras(), 8, 'comprou só as 3 que faltavam');

  // com tudo no inventário não compra
  srv.inventory.push(...[TRG, MSG, MSG, MSG, MSG].map((sprite, k) => ({ id: 9100 + k, type: 'S', sprite, state: '0' })));
  W.start('pr-largada'); W.tap(18, 10); await espera();
  assert.strictEqual(em(18, 10).length, 5, dump());
  assert.strictEqual(compras(), 8, 'nada a comprar');

  // modelo comum: escolhe o alvo e pronto, compra e monta
  W.start('senha'); W.tap(10, 14); assert.strictEqual(W.state.step, 'role'); W.tap(1, 1); await espera();
  assert.deepStrictEqual(em(10, 14).map((o) => o.sprite).sort(), [TRG, TP], dump());
  assert.strictEqual(compras(), 10);
  assert.deepStrictEqual(cfg[em(10, 14).find((o) => o.sprite === TP).id].ids, [1], 'aponta para a cadeira');

  // o hotel recusou a compra: não deixa pilha pela metade
  vende = false;
  W.start('pr-largada'); W.tap(22, 10); await espera();
  assert.strictEqual(em(22, 10).length, 0, 'nada colocado');
  assert.ok(api.state.log.some((l) => /Não consegui comprar/.test(l)), dump());

  // voltou a vender: o mesmo pedido compra e monta (a recusa de antes não trava por 24 h)
  vende = true;
  W.start('pr-largada'); W.tap(22, 10); await espera();
  assert.strictEqual(em(22, 10).length, 5, dump());

  // quarto com os wired escondidos: mostra, monta e esconde de novo
  escondido = true;
  W.start('pr-largada'); W.tap(22, 14); await espera();
  assert.strictEqual(em(22, 14).length, 5, 'monta com os wired escondidos\n' + dump());
  assert.ok(em(22, 14).every((o) => cfg[o.id]), 'todas programadas');
  assert.deepStrictEqual([escondido, escondeu], [true, 2], 'escondeu de novo no fim');
  escondido = false;

  // em cima de uma pilha que já tem a mesma caixa: a antiga fica como estava
  const antiga = em(10, 14).find((o) => o.sprite === TRG).id;
  cfg[antiga] = { s: ':antigo', ids: [] };
  W.start('senha', { palavra: ':vip' }); W.tap(10, 14); W.tap(1, 1); await espera();
  assert.strictEqual(cfg[antiga].s, ':antigo', 'não reprograma a caixa que já estava lá');
  const nova = em(10, 14).find((o) => o.sprite === TRG && o.id !== antiga);
  assert.ok(nova && cfg[nova.id] && cfg[nova.id].s, 'a caixa nova fica programada');

  // escolher um sistema com outra montagem armada: vale o último escolhido
  Object.assign(W.state, { step: 'tile', mode: 'copy', target: 5, max: 3 });
  W.start('senha');
  assert.deepStrictEqual([W.state.step, W.state.mode, W.state.target, W.state.max], ['tile', null, null, 0], 'não herda a cópia armada');

  // o clique para montar não atravessa de um quarto para o outro; recarregar o mesmo quarto não cancela
  const antes = compras();
  send(packet(2031, (w) => w.str('model_custom').int(999)));
  assert.strictEqual(W.state.step, 'tile', 'mesmo quarto: continua esperando o clique');
  send(packet(2031, (w) => w.str('model_custom').int(998)));
  assert.strictEqual(W.state.step, null, 'outro quarto: desarma');
  assert.ok(!W.tap(12, 12), 'o clique volta a ser só para andar');
  await sleep(100);
  assert.strictEqual(compras(), antes, 'nada comprado no outro quarto');

  assert.deepStrictEqual(perguntas, [], 'nenhuma pergunta');
  assert.ok(api.state.log.some((l) => /🛒 Comprando 5 mobis/.test(l)), 'o registro diz o que comprou');
  console.log('ok: clicou no chão, compra só o que falta e monta, sem perguntar');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
