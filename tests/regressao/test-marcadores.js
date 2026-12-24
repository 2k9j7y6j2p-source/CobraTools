const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, floorItem } = require('./fake-packets.js');

// Marcadores (só no plugin) e o seu boneco no mapa.
const code = fs.readFileSync(process.argv[2], 'utf8').replace('const MARKERS_ON = false', 'const MARKERS_ON = true') /* marcadores (desligados no app) */
  .replace('const canFloor = () => AUTH.logged &&', 'const canFloor = () => true || AUTH.logged &&')
  .replace('  W.__roomCopier = {', '  W.__cdTest = { claudeContext, applyLesson };\n  W.__roomCopier = {');
const toServer = [];
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; this.binaryType = 'arraybuffer'; }
  send(buf) { toServer.push(new Uint8Array(buf)); }
}
const mem = new Map([['copiadorDeQuarto.atrasoMobis.v1', '3'], ['copiadorDeQuarto.atrasoMobis.v2', '0']]); // v1 antigo é apagado; aqui o "jogo" é o teste: sem atraso
const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS, localStorage, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const send = (ws, ...chunks) => { for (const c of chunks) ws.dispatchEvent(new MessageEvent('message', { data: c.slice().buffer })); };
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// o jogo mandando "andar até x,y" (como o Nitro faz quando você clica no chão)
const gameWalk = (ws, x, y) => ws.send(packet(3320, (w) => w.int(x).int(y)).slice().buffer);
const status = (id, x, y, z, st) => packet(1640, (w) => w.int(1).int(id).int(x).int(y).str(String(z)).int(2).int(2).str(st));
// lista de quem está no quarto: uma pessoa (você), outra pessoa, um pet e um bot
const usersPkt = packet(374, (w) => {
  w.int(4);
  const head = (userId, name, idx, x, y, type) => w.int(userId).str(name).str('missão').str('hd-180-1').int(idx).int(x).int(y).str('0.0').int(2).int(type);
  head(77, 'outro', 3, 1, 1, 1); w.str('m').int(-1).int(0).str('').str('').int(10).bool(false);
  head(1, 'eu', 5, 4, 2, 1); w.str('f').int(-1).int(0).str('').str('').int(20).bool(false);
  head(300, 'Totó', 6, 2, 3, 2); w.int(1).int(77).str('outro').int(0); for (let k = 0; k < 6; k++) w.bool(false); w.int(3).str('std');
  head(-9, 'Robô', 7, 6, 3, 4); w.str('m').int(1).str('eu').int(2).short(1).short(2);
});

(async () => {
  const api = ctx.__roomCopier;
  const S = api.state;
  const O = api.paste.floorObserve;
  const T = ctx.__cdTest;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  send(ws, packet(2725, (w) => w.int(1).str('eu')));
  const rows = ['xxxxxxxx', 'x2222111', '02222111', 'x3333000'];
  const enter = (id) => send(ws, packet(2031, (w) => w.str('model_custom').int(id)), packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r')),
    packet(2753, (w) => { w.int(8).int(32); rows.forEach((r, y) => [...r].forEach((c, x) => w.short(c === 'x' ? 32767 : (parseInt(c, 36) + (x === 2 && y === 1 ? 1 : 0)) * 256))); }),
    packet(1778, (w) => { w.int(1).int(2).str('dono').int(1); floorItem(w, { id: 900, sprite: 13, x: 2, y: 1, z: 2, rot: 0, owner: 2, state: '0' }); }),
    packet(1369, (w) => w.int(0).int(0)));

  // 1) o seu boneco pela lista de quem está no quarto (pessoas, pet e bot no mesmo pacote)
  enter(42);
  send(ws, usersPkt);
  assert.strictEqual(J(O.me()), J({ x: 4, y: 2, z: 0, t: O.me().t, name: 'eu', type: 1, dir: 2, userId: 1 }));
  assert.strictEqual(S.floorObs.units.size, 4);
  send(ws, packet(2661, (w) => w.str('3')));
  assert.strictEqual(S.floorObs.units.size, 3, 'quem saiu some do mapa');

  // 2) sem a lista: o seu boneco é quem chega onde você clicou
  enter(43);
  assert.strictEqual(O.me(), null);
  gameWalk(ws, 4, 2);
  assert.strictEqual(toServer.length, 1, 'fora do modo marcar, o clique vai para o jogo');
  send(ws, status(8, 1, 1, 0, '/flatctrl 4/'), status(9, 3, 2, 2, '/mv 4,2,2.0/'));
  assert.strictEqual(S.floorObs.me, 9);

  // 3) MARCADOR no chat e o modo marcador: nada disso vai para o hotel
  const notices = [];
  ws.addEventListener('message', (ev) => { if (ev.fromCopier) notices.push(new TextDecoder().decode(new Uint8Array(ev.data)).replace(/[^\x20-\u{1F9FF}]+/gu, ' ')); });
  const say = (text, header = 1314) => ws.send(packet(header, (w) => w.str(text).int(0)).slice().buffer);
  say('oi gente');
  assert.strictEqual(toServer.length, 2, 'conversa normal vai para o hotel');
  say('MARCADOR');
  assert.strictEqual(S.markMode, 'game');
  assert.ok(notices.pop().includes('modo marcador ligado'));
  // um quadrado marcado → todos os do mesmo nível (padrão do quarto); planta: '2' = 8 quadrados, '1' = 6, '3' = 4, '0' = 4
  gameWalk(ws, 2, 1); // tem cadeira em cima
  say('marcador 9', 2085); // gritando também funciona
  assert.ok(notices.pop().includes('✓ altura 9 em 8 quadrados: x=2 y=1 e todos os que eu lia como nível 2'));
  assert.strictEqual(toServer.length, 2, 'nem os cliques nem o MARCADOR foram para o hotel');
  assert.strictEqual(J([[1, 1], [2, 1], [4, 1], [1, 2], [4, 2]].map(([x, y]) => O.tileObs(x, y).level)), J([9, 9, 9, 9, 9]));
  assert.strictEqual(O.tileObs(5, 1).level, 1, 'outro nível continua como era');
  assert.strictEqual(O.decodeChar('2'), 2, 'não muda a leitura dos outros quartos');
  // quantos quadrados quiser, de níveis diferentes; clicar de novo desmarca
  for (const [x, y] of [[6, 1], [1, 3], [7, 3]]) gameWalk(ws, x, y);
  gameWalk(ws, 7, 3);
  assert.ok(notices.pop().includes('− x=7 y=3 · 2 quadrados marcados'));
  say('MARCADOR 7');
  assert.ok(notices.pop().includes('✓ altura 7 em 10 quadrados: 2 quadrados marcados e todos os que eu lia como nível 1, 3'));
  assert.strictEqual(J([O.tileObs(5, 2).level, O.tileObs(4, 3).level, O.tileObs(7, 3).level]), J([7, 7, 0]));
  // SÓ: apenas o marcado (MARCADO sem o R e com + também valem)
  gameWalk(ws, 6, 3);
  say('MARCADO +8 SÓ');
  assert.ok(notices.pop().includes('✓ altura 8 só em x=6 y=3'));
  assert.strictEqual(J([O.tileObs(6, 3).level, O.tileObs(5, 3).level]), J([8, 0]));
  // sem marcados: o quadrado onde você está (e o padrão atualiza)
  say('MARCADOR 5');
  assert.ok(notices.pop().includes('✓ altura 5 em 8 quadrados: onde você está (x=3 y=2) e todos os que eu lia como nível 2'));
  assert.strictEqual(J(O.pattern()), J({ 2: 5, 1: 7, 3: 7 }));
  say('marcador 2.5');
  assert.ok(notices.pop().includes('número inteiro'));
  say('MARCADOR');
  assert.strictEqual(S.markMode, null);
  gameWalk(ws, 3, 3);
  assert.strictEqual(toServer.length, 3, 'modo desligado: o clique volta a andar');
  assert.ok(mem.get('copiadorDeQuarto.padraoPiso.v1').includes('"q43"'), 'o padrão fica guardado');
  assert.ok(mem.get('copiadorDeQuarto.alturaExata.v1').includes('"q43"'), 'a altura exata (SÓ) fica guardada');
  // o piso mudou ao vivo num quadrado vazio: lê o novo nível (o padrão é do nível antigo)
  send(ws, packet(558, (w) => { w.int(1).parts.push(Uint8Array.of(1, 1)); w.short(4 * 256); }));
  assert.strictEqual(J([O.tileObs(1, 1).level, O.tileObs(2, 1).level]), J([4, 5]));
  // quadrados selecionados no mapa do plugin também valem para o MARCADOR
  S.lvPick = new Set(['5,2']);
  say('marcador 3');
  assert.strictEqual(J([O.tileObs(7, 1).level, O.tileObs(7, 2).level]), J([3, 3]));
  // a cópia do quarto leva o código da aba Piso, com os ajustes ensinados (pedido dela, 3.0.11)
  const copy = api.paste.saveCurrentRoom();
  assert.ok(api.paste.samePlan(copy.room.heightmap, O.planForImport().split('\n').join('\r')), copy.room.heightmap);
  // a planta no formato do jogo, para o Importar do editor de planta
  assert.strictEqual(O.planForImport(), ['xxxxxxxx', 'x4555333', '05555333', 'x7777080'].join('\n'));
  // marcadores com letra (mapa)
  O.markers.toggle(2, 1);
  O.markers.toggle(5, 3);

  assert.ok(!mem.has('copiadorDeQuarto.atrasoMobis.v1'), 'o ajuste do atraso dos mobis (tirado) foi apagado');
  // 4) marcar no mapa e guardar por quarto
  O.markers.toggle(6, 1);
  assert.strictEqual(J(O.markers.list().map((m) => m.n)), J(['A', 'B', 'C']));
  assert.ok(mem.get('copiadorDeQuarto.marcadores.v1').includes('"q43"'));
  enter(42);
  assert.strictEqual(O.markers.list().length, 0, 'outro quarto, outros marcadores');
  enter(43);
  assert.strictEqual(O.markers.list().length, 3);

  // 5) o Claude vê os marcadores e o seu boneco, e ensina pelos marcadores
  send(ws, usersPkt); // ao entrar de novo, o hotel manda a lista de quem está no quarto
  const txt = T.claudeContext('o marcador A é altura 2');
  assert.ok(txt.includes('Meu boneco está em x=4 y=2'));
  assert.ok(txt.includes('- A x=2 y=1: leitura 5 · planta "2" → 2 · empilhar 768 (topo do mobi) · mobi mais baixo → 2 · padrão do quarto: lido 2 → 5'), txt);
  assert.ok(txt.includes('- B x=5 y=3: leitura 0'));
  const out = T.applyLesson('```json\n' + J({ quarto: 43, acoes: [
    { tipo: 'ensinar_altura', altura: 2, marcadores: ['a', 'C'] },
    { tipo: 'marcar', quadrado: [1, 3] },
    { tipo: 'desmarcar', nome: 'B' },
    { tipo: 'ensinar_altura', altura: 5, marcadores: ['Z'] },
  ] }) + '\n```');
  assert.strictEqual(J(out.map((r) => r.text)), J([
    'altura 2: 1 quadrado ensinado (1 diferente ficou de fora)', 'marcador D em x=1 y=3', 'marcador B tirado', 'não existe o marcador Z']));
  assert.strictEqual(J(O.markers.list()), J([{ n: 'A', x: 2, y: 1 }, { n: 'C', x: 6, y: 1 }, { n: 'D', x: 1, y: 3 }]));

  // 6) forma fechada: marca a borda e MARCADOR N preenche a área de dentro
  enter(60);
  send(ws, packet(1301, (w) => w.bool(true).int(-1).str(['xxxxxxx', 'x000000', '0000000', 'x000000', 'x000000', 'x000000'].join('\r') + '\r')));
  say('MARCADOR');
  for (const [x, y] of [[1, 1], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [1, 3], [1, 2]]) gameWalk(ws, x, y);
  assert.strictEqual(J(O.enclosedTiles([...S.lvPick]).sort()), J(['2,2', '2,3', '3,2', '3,3']));
  say('MARCADOR 6');
  assert.ok(notices.pop().includes('✓ altura 6 na área fechada: 16 quadrados (4 dentro)'));
  assert.strictEqual(J([O.tileObs(2, 2).level, O.tileObs(3, 3).level, O.tileObs(5, 2).level]), J([6, 6, 0]));
  // forma aberta (falta um lado): continua sendo o padrão do nível
  for (const [x, y] of [[1, 1], [2, 1], [3, 1]]) gameWalk(ws, x, y);
  assert.strictEqual(O.enclosedTiles([...S.lvPick]).length, 0);
  say('MARCADOR');

  // 7) arrastar marcador, limite de 10000 e nada selecionado ao entrar no quarto
  enter(43);
  send(ws, packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r')));
  O.markers.move('a', 3, 1);
  assert.strictEqual(J(O.markers.list()[0]), J({ n: 'A', x: 3, y: 1 }));
  assert.throws(() => O.markers.move('A', 6, 1), /já tem o marcador C/);
  assert.throws(() => O.markers.move('A', 0, 0), /não tem piso/);
  O.markers.clear();
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) if (!O.tileObs(x, y).void) O.markers.toggle(x, y);
  const names = O.markers.list().map((m) => m.n);
  assert.ok(names.length === 22 && new Set(names).size === 22, 'um marcador em cada quadrado com piso (passou dos 60 de antes não seria problema)');
  S.lvPick = new Set(['1,1', '2,1']);
  S.markMode = 'game';
  enter(43); // entrar (ou recarregar) o quarto
  assert.strictEqual(J([S.lvPick.size, S.markMode, S.lvSel]), J([0, null, null]), 'nada selecionado ao entrar');

  console.log(S.log.filter((l) => l.includes('Claude:')).join('\n'));
  console.log('\nOK: marcadores e o seu boneco passaram.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
