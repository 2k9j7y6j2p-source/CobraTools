const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer, room, CATALOG, TREE } = require('./fake-packets.js');

// 💎 Compra rápida no catálogo: vigia uma aba (raros, a aba nova da liquidação…) e compra na hora os itens novos.
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const espera = async (cond, ms = 8000) => { for (let t = 0; t < ms / 50 && !cond(); t++) await sleep(50); return cond(); };
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}
function memoria() { // o localStorage do navegador (fica entre um carregamento e outro)
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
async function abre(ls) {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true, localStorage: ls,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  const srv = fakeServer(ws);
  send(packet(2725, (w) => w.int(1).str('Maffi.'))); // Comprar Raros é VIP: quem é dono sempre tem
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  return { api, ws, srv, send, R: api.paste.floorObserve.raros };
}
const ofertas = (srv, desde = 0) => srv.purchases.slice(desde).map((p) => [p.offerId, p.amount]);
const noLog = (R, re) => R.state.log.some((l) => re.test(l));

(async () => {
  // a aba Raros (com uma aba de dentro) já tem um item quando liga
  TREE.children.push({ id: 30, name: 'raros', caption: 'Raros', children: [{ id: 31, name: 'raros_ltd', caption: 'Raros LTD', children: [] }] });
  CATALOG[30] = [{ offerId: 101, sprite: 20, type: 's', credits: 5, bundle: true }];
  CATALOG[31] = [];
  const ls = memoria();
  const { R, srv, send, ws } = await abre(ls);
  R.config({ soAvisar: false, limite: 1000, qtd: 3, intervalo: 200, alvo: { tipo: 'nome', texto: 'raros' } });
  let pergunta = '';
  assert.ok(await R.ligar((m) => { pergunta = m; return true; }), 'ligou');
  assert.match(pergunta, /exigem confirmação manual\. Ligar\?/, 'comprar sozinho pede um OK ao ligar');
  assert.ok(noLog(R, /“Raros”/), 'registrou a aba');
  assert.ok(noLog(R, /Raros › Raros LTD/), 'a aba de dentro também é vigiada');
  assert.ok(noLog(R, /comprar 3 de cada item novo/));
  assert.strictEqual(JSON.stringify(R.state.paginas.map((p) => p.id)), "[30,31]");
  await sleep(700);
  assert.ok(R.state.olhadas >= 2, 'fica olhando as abas');
  assert.strictEqual(srv.purchases.length, 0, 'o que já estava na aba quando liguei não é comprado');

  // item novo sem pacote: 3 compras de 1
  CATALOG[30].push({ offerId: 102, sprite: 31, type: 's', credits: 4, bundle: false });
  assert.ok(await espera(() => srv.purchases.length >= 3), 'comprou o item novo: ' + JSON.stringify(ofertas(srv)));
  assert.deepStrictEqual(ofertas(srv), [[102, 1], [102, 1], [102, 1]], 'comprou 3 do item novo, um por compra');
  assert.ok(await espera(() => noLog(R, /Compra confirmada: 3x Luminária/), 2000), 'registrou a compra: ' + R.state.log.slice(-3).join(' | '));

  // item novo que deixa comprar vários de uma vez, na aba de dentro: 1 compra de 3
  let p0 = srv.purchases.length;
  CATALOG[31].push({ offerId: 103, sprite: 13, type: 's', credits: 3, bundle: true });
  assert.ok(await espera(() => srv.purchases.length > p0));
  assert.deepStrictEqual(ofertas(srv, p0), [[103, 3]], 'numa compra só');

  // a aba vem vazia por um instante e o mesmo item volta com outro número de oferta: não compra de novo
  p0 = srv.purchases.length;
  const salvo = CATALOG[30].splice(0);
  await sleep(500);
  CATALOG[30].push({ ...salvo[0], offerId: 201 }, salvo[1]);
  await sleep(700);
  assert.strictEqual(srv.purchases.length, p0, 'o que eu já vi não conta como novo');

  // edição limitada com 1 só: compra 1 e para quando esgota
  CATALOG[31].push({ offerId: 104, sprite: 44, type: 's', credits: 50, limited: true, stock: 1 });
  assert.ok(await espera(() => noLog(R, /esgotado/), 9000), 'parou quando esgotou: ' + R.state.log.slice(-4).join(' | '));
  assert.deepStrictEqual(ofertas(srv, p0), [[104, 1]], 'pegou o único que tinha');

  // liquidação: a aba ainda não existe; aparece depois e o hotel avisa que atualizou o catálogo (1866)
  R.desligar();
  for (let t = 0; t < 60 && R.state.rodando; t++) await sleep(50);
  R.config({ qtd: 2, alvo: { tipo: 'nome', texto: 'liquidação' } });
  pergunta = '';
  assert.ok(await R.ligar((m) => { pergunta = m; return true; }));
  assert.match(pergunta, /exigem confirmação manual\. Ligar\?/, 'comprar sozinho pede um OK ao ligar');
  assert.ok(noLog(R, /ainda não existem: espero elas aparecerem/));
  assert.strictEqual(R.state.paginas.length, 0);
  await sleep(400);
  p0 = srv.purchases.length;
  TREE.children.push({ id: 40, name: 'liquidacao', caption: 'Liquidação de Natal', children: [] });
  CATALOG[40] = [{ offerId: 401, sprite: 55, type: 's', credits: 10, bundle: false }, { offerId: 402, sprite: 20, type: 's', credits: 5, bundle: true }];
  const t0 = Date.now();
  send(packet(1866, (w) => w.bool(false)));
  assert.ok(await espera(() => srv.purchases.length > p0, 3000), 'achou a aba nova');
  assert.ok(Date.now() - t0 < 1500, `com o aviso do hotel, comprou rápido (${Date.now() - t0} ms)`);
  assert.ok(await espera(() => srv.purchases.length >= p0 + 3));
  // 1 de cada item primeiro (se for pouco estoque, garante todos), depois o resto
  assert.deepStrictEqual(ofertas(srv, p0), [[401, 1], [402, 2], [401, 1]], 'a aba nova inteira, 2 de cada');
  assert.ok(noLog(R, /Olhando Liquidação de Natal/), 'registrou a aba nova');

  // a aba já existe e já está cheia: "comprar também o que já está na aba" compra tudo na hora
  R.desligar();
  for (let t = 0; t < 60 && R.state.rodando; t++) await sleep(50);
  R.config({ qtd: 1, jaTem: true, alvo: { tipo: 'id', id: 40, nome: 'Liquidação de Natal' } });
  for (let t = 0; t < 40 && R.state.rodando; t++) await sleep(50);
  p0 = srv.purchases.length;
  pergunta = '';
  assert.ok(await R.ligar((m) => { pergunta = m; return true; }));
  assert.match(pergunta, /já compro agora 1 de cada um dos 2 itens que estão lá: cerca de 15 moedas/, pergunta);
  assert.ok(await espera(() => srv.purchases.length >= p0 + 2));
  assert.deepStrictEqual(ofertas(srv, p0).map((x) => x[0]).sort(), [401, 402], 'comprou o que já estava');
  await sleep(600);
  assert.strictEqual(srv.purchases.length, p0 + 2, 'e não compra de novo na próxima olhada');

  // limite de gasto: 25 moedas, item de 10, quer 3 → compra 2 e para
  R.desligar();
  for (let t = 0; t < 60 && R.state.rodando; t++) await sleep(50);
  R.config({ jaTem: false, qtd: 3, limite: 25 });
  for (let t = 0; t < 40 && R.state.rodando; t++) await sleep(50);
  assert.ok(await R.ligar(() => true));
  await sleep(400);
  p0 = srv.purchases.length;
  CATALOG[40].push({ offerId: 403, sprite: 31, type: 's', credits: 10, bundle: false });
  assert.ok(await espera(() => noLog(R, /orçamento atingido/), 8000), 'parou no limite');
  assert.deepStrictEqual(ofertas(srv, p0), [[403, 1], [403, 1]], 'gastou 20 de 25');

  // só avisar: não compra
  // (ao atingir o orçamento a vigia desliga: liga de novo)
  for (let t = 0; t < 60 && R.state.rodando; t++) await sleep(50);
  R.config({ soAvisar: true, limite: 0 });
  assert.ok(await R.ligar(() => true));
  await sleep(400);
  p0 = srv.purchases.length;
  CATALOG[40].push({ offerId: 404, sprite: 13, type: 's', credits: 3, bundle: true });
  assert.ok(await espera(() => noLog(R, /Cadeira de Plástico \(3 moedas\) · esperando você clicar em comprar/), 3000), 'mostrou com o preço: ' + R.state.log.slice(-2).join(' | '));
  await sleep(300);
  assert.strictEqual(srv.purchases.length, p0, 'o modo 👆 não compra sozinho');
  // 👆 clicou no botão comprar do item: compra só ele (qtd 3, vem de 1 em 1 num pacote → uma compra de 3)
  const esp = R.state.compras.find((c) => c.fim === 'espera');
  assert.ok(esp && esp.offerId === 404 && esp.preco === '3 moedas', JSON.stringify(esp));
  assert.ok(R.comprar(esp.id));
  assert.ok(await espera(() => srv.purchases.length > p0, 3000), 'clicou e comprou');
  assert.deepStrictEqual(ofertas(srv, p0), [[404, 3]]);
  assert.ok(await espera(() => noLog(R, /Compra confirmada: 3x Cadeira de Plástico/), 3000), R.state.log.slice(-2).join(' | '));
  p0 = srv.purchases.length;

  // O que vinha depois (religar sozinha após recarregar, aba padrão) mudou: hoje comprar exige orçamento e um OK ao ligar.
  R.desligar();
  console.log('ok: raros compra só o item novo, respeita o orçamento e, no modo avisar, só compra no clique');
  process.exit(0);
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
