const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const fp = require('./fake-packets.js');
const { furnidata, packet, fakeServer, room } = fp;

// 👁 Prévia do :up negativo: com a altura abaixo de 0, o colocar fica esperando e o mobi aparece só na tela de quem
// está colocando (o hotel não recebe nada) até confirmar.
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; this.binaryType = 'arraybuffer'; }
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
  srv.roomId = 999; srv.habbletUp = true; srv.stickyMode = 'place';
  srv.inventory = [900, 901, 902, 903].map((id) => ({ id, type: 'S', sprite: 13, state: '0' }));
  // o que o script desenha só nesta tela
  const tela = [];
  ws.addEventListener('message', (ev) => {
    if (!ev.fromCopier) return;
    const dv = new DataView(ev.data); const h = dv.getInt16(4);
    if (h === 1534) tela.push({ t: 'poe', id: dv.getInt32(6), sprite: dv.getInt32(10), x: dv.getInt32(14), y: dv.getInt32(18), rot: dv.getInt32(22), z: new TextDecoder().decode(new Uint8Array(ev.data, 28, dv.getUint16(26))) });
    if (h === 2703) tela.push({ t: 'tira', id: Number(new TextDecoder().decode(new Uint8Array(ev.data, 8, dv.getUint16(6)))) });
  });
  const noHotel = [];
  const onServer = ws.onServer;
  ws.onServer = (buf) => { const dv = new DataView(buf); if (dv.getInt16(4) === 1258) noHotel.push(new TextDecoder().decode(new Uint8Array(buf, 8, dv.getUint16(6)))); onServer(buf); };
  const jogo = (p) => ws.send(p.slice().buffer);
  const poe = (txt) => jogo(packet(1258, (w) => w.str(txt)));
  const up = async (v) => { jogo(packet(1314, (w) => w.str(`:up ${v}`).int(0))); await sleep(60); };
  const P = api.paste.floorObserve.construtor.previa;
  const espera = async (f) => { for (let t = 0; t < 80 && !f(); t++) await sleep(25); return f(); };
  const naTela = () => { const vivos = new Map(); for (const e of tela) { if (e.t === 'poe') vivos.set(e.id, e); else vivos.delete(e.id); } return [...vivos.values()]; };

  P.modo('previa');
  // :up positivo ou desligado: coloca direto, sem prévia
  await up(1);
  poe('900 3 3 0');
  await espera(() => noHotel.length === 1);
  assert.deepStrictEqual(noHotel, ['900 3 3 0'], ':up positivo coloca direto');
  assert.strictEqual(P.estado, null);

  // :up negativo: nada vai para o hotel; o mobi aparece só na tela, na altura negativa
  await up(-3);
  poe('901 4 3 2');
  assert.ok(await espera(() => naTela().length === 1), 'desenhou a prévia');
  assert.strictEqual(noHotel.length, 1, 'o hotel não recebeu nada');
  let g = naTela()[0];
  assert.deepStrictEqual([g.sprite, g.x, g.y, g.rot, Number(g.z)], [13, 4, 3, 2, -3]);
  assert.ok(![...api.state.floor.values()].some((f) => f.id === g.id), 'a prévia não entra na lista de mobis do quarto');

  // mover e girar: redesenha só na tela
  P.move(1, 0); P.gira();
  assert.strictEqual(naTela().length, 1, 'continua uma só');
  g = naTela()[0];
  assert.deepStrictEqual([g.x, g.y, g.rot], [5, 3, 4]);
  // mudou o :up: a prévia acompanha
  await up(-2);
  assert.ok(await espera(() => Number((naTela()[0] || {}).z) === -2), 'acompanha o :up');

  // cancelar: some e não vai nada para o hotel
  P.nao();
  assert.strictEqual(naTela().length, 0);
  assert.strictEqual(P.estado, null);
  assert.strictEqual(noHotel.length, 1);

  // confirmar: some a prévia e vai o mobi de verdade, no lugar ajustado
  poe('901 4 3 0');
  await espera(() => naTela().length === 1);
  P.move(0, 1);
  P.ok();
  assert.strictEqual(naTela().length, 0);
  assert.deepStrictEqual(noHotel.slice(1), ['901 4 4 0']);
  assert.ok(await espera(() => srv.roomItems.some((i) => i.id === 901)), 'o hotel colocou');
  assert.strictEqual(srv.roomItems.find((i) => i.id === 901).z, -2);

  // o clique no jogo: em outro quadrado muda a prévia de lugar (o boneco não anda); em cima dela, coloca
  const outros = [];
  const srvSend = ws.onServer;
  ws.onServer = (buf) => { const h = new DataView(buf).getInt16(4); if ([3320, 3301, 355].includes(h)) outros.push(h); srvSend(buf); };
  const anda = (x, y) => jogo(packet(3320, (w) => w.int(x).int(y)));
  srv.inventory.push({ id: 904, type: 'S', sprite: 13, state: '0' }, { id: 905, type: 'S', sprite: 13, state: '0' }, { id: 906, type: 'S', sprite: 13, state: '0' });
  poe('904 3 3 0'); assert.ok(await espera(() => naTela().length === 1));
  await sleep(350);
  anda(5, 4);
  g = naTela()[0];
  assert.deepStrictEqual([g.x, g.y], [5, 4], 'o clique levou a prévia');
  assert.strictEqual(noHotel.length, 2);
  await sleep(350);
  anda(5, 4);
  assert.deepStrictEqual(noHotel.slice(2), ['904 5 4 0'], 'clicar no quadrado dela coloca');
  jogo(packet(355, (w) => w.int(g.id))); // o 2º pacote do mesmo clique
  assert.deepStrictEqual(outros, [], 'nenhum clique da prévia chegou no hotel');
  await sleep(350);
  // clicar em cima do próprio mobi desenhado
  poe('905 3 4 0'); assert.ok(await espera(() => naTela().length === 1));
  await sleep(350);
  jogo(packet(355, (w) => w.int(naTela()[0].id)));
  assert.deepStrictEqual(noHotel.slice(3), ['905 3 4 0'], 'clicar no mobi da prévia coloca');
  await sleep(350);
  // e onde ele aparece na tela (altura -2: 2 quadrados para a frente)
  poe('906 3 3 0'); assert.ok(await espera(() => naTela().length === 1));
  await sleep(350);
  anda(5, 5);
  assert.deepStrictEqual(noHotel.slice(4), ['906 3 3 0'], 'clicar onde ele aparece coloca');
  await sleep(350);
  anda(3, 4);
  assert.deepStrictEqual(outros, [3320], 'sem prévia o clique volta a andar normal');
  noHotel.splice(2, 3);

  // clicar em outro quadrado troca a prévia de lugar; clicar de novo no mesmo confirma
  poe('902 3 3 0'); await espera(() => naTela().length === 1);
  poe('902 6 3 0'); await espera(() => (naTela()[0] || {}).x === 6);
  assert.strictEqual(naTela().length, 1);
  assert.strictEqual(noHotel.length, 2);
  poe('902 6 3 0');
  assert.deepStrictEqual(noHotel.slice(2), ['902 6 3 0'], 'segundo clique no mesmo lugar confirma');
  assert.strictEqual(naTela().length, 0);

  // trocar de quarto esquece a prévia
  poe('903 3 3 0'); await espera(() => naTela().length === 1);
  send(packet(2031, (w) => w.str('model_custom').int(1000)));
  assert.strictEqual(P.estado, null, 'trocou de quarto: sem prévia');
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));

  // desligada: coloca direto mesmo negativo
  P.modo('off');
  const n = noHotel.length;
  poe('903 3 4 0');
  assert.strictEqual(noHotel.length, n + 1, 'desligada coloca direto');

  // 🎯 fica onde aparece: 1 clique; vai n quadrados para trás com o :up n abaixo, e na tela cai no quadrado clicado
  P.modo('lugar');
  srv.inventory = [910, 911, 912, 913, 914, 915].map((id) => ({ id, type: 'S', sprite: 13, state: '0' }));
  await up(-2);
  const marca = noHotel.length;
  const novos = () => noHotel.slice(marca);
  const esperaN = async (k) => { for (let t = 0; t < 200 && novos().length < k; t++) await sleep(25); };
  const onde = (id) => { const i = srv.roomItems.find((q) => q.id === id); return [i.x - i.z, i.y - i.z]; }; // onde aparece na tela
  poe('910 5 4 0'); await esperaN(1);
  assert.deepStrictEqual(novos(), ['910 3 2 0'], '2 quadrados para trás');
  assert.deepStrictEqual(onde(910), [5, 4], 'na tela fica no quadrado clicado');
  assert.strictEqual(naTela().length, 0, 'sem prévia');
  // :up quebrado: o script corrige para ficar exato
  await up(-1.6);
  poe('911 6 4 0'); await esperaN(2);
  assert.deepStrictEqual(novos()[1], '911 4 2 0');
  assert.strictEqual(srv.commands[srv.commands.length - 1], ':up -2', 'corrigiu o :up');
  assert.deepStrictEqual(onde(911), [6, 4]);
  // o seguinte já usa o :up corrigido, sem mandar de novo
  const nc = srv.commands.length;
  poe('912 6 5 0'); await esperaN(3);
  assert.strictEqual(srv.commands.length, nc, 'não repete o :up');
  assert.deepStrictEqual(onde(912), [6, 5]);
  // não cabe n quadrados para trás: usa o mais perto que cabe e corrige o :up
  await up(-9);
  poe('913 5 4 0'); await esperaN(4);
  assert.deepStrictEqual(onde(913), [5, 4], 'continua no quadrado clicado');
  // positivo: normal
  await up(1);
  poe('914 5 5 0'); await esperaN(5);
  assert.deepStrictEqual(novos()[4], '914 5 5 0');

  // mover com o :up negativo: fica onde foi solto na tela
  srv.upMove = true;
  await up(-2);
  const mexe = (id, x, y, rot) => jogo(packet(248, (w) => w.int(id).int(x).int(y).int(rot)));
  const meu = () => srv.roomItems.find((q) => q.id === 910);
  // o mobi precisa estar na lista do quarto
  assert.ok(api.state.floor.has(910), 'o script conhece o mobi colocado');
  let nm = srv.moves.length;
  const esperaM = async (k) => { for (let t = 0; t < 200 && srv.moves.length < nm + k; t++) await sleep(25); await sleep(80); };
  mexe(910, 6, 5, 0); await esperaM(1);
  assert.deepStrictEqual([meu().x, meu().y, meu().z], [4, 3, -2]);
  assert.deepStrictEqual(onde(910), [6, 5], 'movido: na tela fica onde foi solto');
  // girar no lugar não muda a posição
  nm = srv.moves.length;
  mexe(910, 4, 3, 2); await esperaM(1);
  assert.deepStrictEqual([meu().x, meu().y, meu().rot], [4, 3, 2], 'girar não desloca');
  // o Habblet avisa duas vezes (altura normal e depois a do :up): continua corrigindo
  srv.upMove = 'dois';
  for (const [x, y] of [[5, 5], [6, 5], [5, 4]]) {
    nm = srv.moves.length;
    mexe(910, x, y, 2); await esperaM(1); await sleep(200);
    assert.deepStrictEqual(onde(910), [x, y], 'fica onde foi solto, todas as vezes');
    assert.strictEqual(srv.moves.length - nm, 1, 'um movimento só');
  }

  // girar um mobi enterrado: clicar nele mostra a barrinha; o giro não muda lugar nem altura
  srv.upMove = true;
  await up(-3);
  poe('915 6 5 0'); await esperaN(6);
  await espera(() => api.state.floor.has(915));
  const k915 = srv.roomItems.find((q) => q.id === 915);
  assert.deepStrictEqual([k915.x, k915.y, k915.z], [3, 2, -3]);
  jogo(packet(355, (w) => w.int(915)));
  assert.strictEqual(P.sel, 915, 'clicou num enterrado: pode girar');
  P.giraMobi(915); P.giraMobi(915);
  for (let t = 0; t < 200 && k915.rot !== 4; t++) await sleep(25);
  assert.deepStrictEqual([k915.x, k915.y, k915.z, k915.rot], [3, 2, -3, 4], 'girou duas vezes sem sair do lugar');
  // com o :up desligado: usa a altura do mobi só para girar e desliga de novo
  jogo(packet(1314, (w) => w.str(':up').int(0))); await sleep(60);
  assert.strictEqual(api.state.up.mode, 'off');
  P.giraMobi(915);
  for (let t = 0; t < 200 && k915.rot !== 6; t++) await sleep(25);
  assert.deepStrictEqual([k915.z, k915.rot], [-3, 6]);
  for (let t = 0; t < 400 && api.state.up.mode !== 'off'; t++) await sleep(25);
  assert.strictEqual(api.state.up.mode, 'off', 'devolveu o :up desligado');
  // com outro :up negativo ligado: gira na altura do mobi e o próximo mobi usa o :up da pessoa
  await up(-2);
  P.giraMobi(915);
  for (let t = 0; t < 200 && k915.rot !== 0; t++) await sleep(25);
  assert.strictEqual(k915.z, -3);
  srv.inventory.push({ id: 916, type: 'S', sprite: 13, state: '0' });
  poe('916 5 4 0'); await esperaN(7);
  await espera(() => srv.roomItems.some((q) => q.id === 916));
  assert.strictEqual(srv.roomItems.find((q) => q.id === 916).z, -2, 'o próximo usa o :up escolhido');
  // :up pequeno: também fica exato
  await up(-0.3);
  srv.inventory.push({ id: 917, type: 'S', sprite: 13, state: '0' });
  poe('917 5 6 0'); await esperaN(8);
  await espera(() => srv.roomItems.some((q) => q.id === 917));
  assert.deepStrictEqual(onde(917), [5, 6], ':up -0.3 fica no quadrado clicado');
  // mobi no chão não mostra a barrinha
  jogo(packet(355, (w) => w.int(914)));
  assert.strictEqual(P.sel, null);
  console.log('ok: :up negativo, fica onde aparece (colocar e mover) e prévia (só na tela, mover, girar, cancelar, confirmar, trocar de quarto, desligar)');
  process.exit(0);
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
