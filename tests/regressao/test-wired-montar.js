// Wired: "Pedir e montar" coloca a pilha no quadrado clicado e programa cada wired (abrir → configuração → salvar);
// "Ler wired" abre os wired e guarda a configuração. O hotel falso responde como o Habblet (383/1434 e 1155).
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}
const WIRED = [
  { id: 7001, classname: 'wf_trg_says_something', name: 'ATIVADOR WIRED: Diz Algo', xdim: 1, ydim: 1 },
  { id: 7002, classname: 'wf_act_teleport_to', name: 'EFEITO WIRED: Teleportar para Mobi', xdim: 1, ydim: 1 },
];
// configuração no formato do Habblet: base + fontes + o fim de cada tipo
function defPacket(header, id, o = {}) {
  return packet(header, (w) => {
    w.bool(false).int(20).int((o.ids || []).length);
    (o.ids || []).forEach((x) => w.int(x));
    w.int(o.sprite || 0).int(id).str(o.s || '').int(0).int(0);
    w.int(1).int(100).int(1).int(0).int(0); // fontes: mobis escolhidos / quem ativou; seleção 0
    w.int(0).int(0).int(0).int(0);           // fontes permitidas e padrão
    w.int(o.code || 0);
    if (header === 1434) w.int(0).int(0);    // atraso, conflitos
    if (header === 383) w.int(0);            // conflitos
  });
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
  api.ingestFurnidata(JSON.stringify({ roomitemtypes: { furnitype: WIRED } }), 'wired.json');
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap,
    packet(1778, (w) => { w.int(1).int(1).str('eu').int(1); floorItem(w, { id: 1, sprite: 13, x: 1, y: 1, z: 0, rot: 0, owner: 1, state: '0' }); }),
    packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.roomItems.push({ id: 1, sprite: 13, x: 1, y: 1, z: 0, rot: 0, owner: 1, state: '0' });
  srv.inventory.push({ id: 950, type: 'S', sprite: 7001, state: '0' }, { id: 951, type: 'S', sprite: 7002, state: '0' });
  // o hotel falso também abre e salva wired
  const saves = [];
  const cfg = {};
  const hidden = { on: false, chats: [] };
  const base = ws.onServer;
  ws.onServer = (buf) => {
    const u8 = new Uint8Array(buf);
    const dv = new DataView(u8.buffer, u8.byteOffset);
    const header = dv.getInt16(4);
    if (header === 99) {
      const id = dv.getInt32(6);
      const it = srv.roomItems.find((o) => o.id === id);
      if (it && (it.sprite === 7001 || it.sprite === 7002)) {
        setTimeout(() => send(defPacket(it.sprite === 7001 ? 383 : 1434, id, cfg[id] || {})), 5);
        return;
      }
    }
    if (header === 1314) { // chat: :hidewired mostra/esconde os wired
      const n = dv.getUint16(6); const txt = new TextDecoder().decode(u8.subarray(8, 8 + n));
      if (txt === ':hidewired') { hidden.chats.push(txt); hidden.on = !hidden.on; return; }
    }
    if (header === 1258 && hidden.on) { // colocar: com os wired escondidos o hotel recusa
      const n = dv.getUint16(6); const [invId] = new TextDecoder().decode(u8.subarray(8, 8 + n)).split(' ').map(Number);
      const inv = srv.inventory.find((o) => o.id === invId);
      if (inv && (inv.sprite === 7001 || inv.sprite === 7002)) {
        setTimeout(() => send(packet(1992, (w) => w.str('generic').int(2).str('display').str('BUBBLE').str('message')
          .str('Você não pode colocar wireds enquanto eles estiverem escondidos!'))), 5);
        return;
      }
    }
    if (header === 1520 || header === 2281) {
      saves.push({ header, body: u8.slice(6) });
      // o hotel guarda: texto e mobis escolhidos
      const b = new DataView(u8.buffer, u8.byteOffset + 6);
      let q = 0; const id = b.getInt32(q); q += 4; const ni = b.getInt32(q); q += 4 + 4 * ni;
      const sl = b.getUint16(q); const str = new TextDecoder().decode(u8.subarray(6 + q + 2, 6 + q + 2 + sl)); q += 2 + sl;
      const nids = b.getInt32(q); q += 4; const ids = []; for (let k = 0; k < nids; k++) { ids.push(b.getInt32(q)); q += 4; }
      cfg[id] = { s: str, ids };
      setTimeout(() => send(packet(1155, () => {})), 5);
      return;
    }
    base(buf);
  };

  const W = api.paste.floorObserve.wired;
  assert.ok(W.match('quero uma senha que leva pra sala vip')[0].id === 'senha', 'acha o sistema pelo pedido');
  assert.strictEqual(W.match('xyzabc').length, 0, 'pedido sem nada parecido não acha');
  W.start('senha');
  assert.strictEqual(W.state.step, 'tile');
  W.tap(3, 3);                 // quadrado da pilha
  assert.strictEqual(W.state.step, 'role');
  W.tap(1, 1);                 // o destino: a cadeira
  for (let t = 0; t < 200 && (W.state.step || saves.length < 2); t++) await sleep(50);
  assert.strictEqual(W.state.step, null, 'terminou');
  const placed = srv.roomItems.filter((o) => o.sprite === 7001 || o.sprite === 7002);
  assert.strictEqual(placed.length, 2, 'as duas peças foram colocadas');
  assert.ok(placed.every((o) => o.x === 3 && o.y === 3), 'na mesma pilha, no quadrado clicado');
  assert.strictEqual(saves.length, 2, 'os dois wired foram salvos');
  const trg = saves.find((x) => x.header === 1520), act = saves.find((x) => x.header === 2281);
  const txt = new TextDecoder().decode(trg.body);
  assert.ok(txt.includes(':vip'), 'a senha foi gravada no ativador');
  // efeito: id, 0 números, texto vazio, 1 mobi = a cadeira, atraso 0, seleção 0, fontes [100] / [0], 0 variáveis
  const dv = new DataView(act.body.buffer, act.body.byteOffset);
  assert.strictEqual(dv.getInt32(4), 0, 'sem números');
  assert.strictEqual(dv.getUint16(8), 0, 'sem texto');
  assert.strictEqual(dv.getInt32(10), 1, 'um mobi escolhido');
  assert.strictEqual(dv.getInt32(14), 1, 'o destino é a cadeira (id 1)');

  // área (dois cantos), atraso em segundos e o "Monte do seu jeito"
  const def0 = { kind: 'wiredSelector', id: 9, ids: [], s: '', i: [], fs: [100], us: [0], sel: 0, vars: [] };
  const pa = W.params(def0, { c: 'wf_slc_users_area', i: 'area:area' }, {}, { area: [{ x: 5, y: 2 }, { x: 3, y: 6 }] }, []);
  assert.strictEqual(JSON.stringify(pa.i), JSON.stringify([3, 2, 3, 5]), 'área = x, y, largura, altura');
  const pd = W.params({ ...def0, kind: 'wiredAction' }, { c: 'wf_act_unfreeze', ds: '{seg}' }, { seg: '2,5' }, {}, []);
  assert.strictEqual(pd.delay, 5, '2,5 s = 5 meios segundos');
  const faca = W.systems().find((x) => x.id === 'faca');
  const g = faca.gerar({ quando: 'pisar', se: 'grupo', faz: 'tp' });
  assert.strictEqual(JSON.stringify(g.pilhas[0].map((x) => x.c)), JSON.stringify(['wf_trg_walks_on_furni', 'wf_cnd_actor_in_group', 'wf_act_teleport_to']));
  assert.strictEqual(JSON.stringify(g.papeis.map((x) => x[0])), JSON.stringify(['gatilho', 'destino']));
  assert.ok(W.systems().length >= 50, 'mais de 50 sistemas');

  // ler os wired do quarto
  await W.read();
  assert.strictEqual(W.reading.defs.size, 2, 'leu a configuração dos 2 wired');
  // copiar a pilha lida (com a cadeira que ela usa) e colar em outro lugar, programada
  const cp = W.copy(['3,3']);
  assert.strictEqual(cp.items.length, 3, '2 wired + a cadeira de destino');
  assert.strictEqual(cp.items.filter((i) => i.def).length, 2);
  srv.inventory.push({ id: 960, type: 'S', sprite: 7001, state: '0' }, { id: 961, type: 'S', sprite: 7002, state: '0' }, { id: 962, type: 'S', sprite: 13, state: '0' });
  saves.length = 0;
  const r = await W.paste(cp, { x: 6, y: 6 });
  assert.strictEqual(r.ok, 2, 'os 2 wired colados foram programados');
  const novaCadeira = srv.roomItems.find((o) => o.sprite === 13 && o.id !== 1);
  assert.ok(novaCadeira, 'a cadeira foi colada junto');
  const act2 = saves.find((x) => x.header === 2281);
  const dv2 = new DataView(act2.body.buffer, act2.body.byteOffset);
  assert.strictEqual(dv2.getInt32(14), novaCadeira.id, 'o teleporte aponta para a cadeira nova, não a antiga');
  assert.ok(new TextDecoder().decode(saves.find((x) => x.header === 1520).body).includes(':vip'), 'a senha veio junto');
  // escolher de novo os mobis de um wired que já está no quarto: "Selecione…", clica no mobi, grava
  const tp = srv.roomItems.find((o) => o.sprite === 7002 && o.x === 3 && o.y === 3);
  await W.read();
  saves.length = 0;
  W.repick(tp.id);
  assert.strictEqual(W.state.step, 'role', 'pede para selecionar');
  assert.ok(/teleportar/.test(W.state.sys.papeis[0][1]), 'o texto diz o que escolher: ' + W.state.sys.papeis[0][1]);
  W.tap(0, 0, novaCadeira.id);   // clique no mobi (o hotel manda o id)
  W.tap(0, 0, 1);                // e na cadeira antiga
  W.undo();                      // desfaz a última
  W.done();
  for (let t = 0; t < 100 && W.state.step; t++) await sleep(50);
  const re = saves.find((x) => x.header === 2281);
  assert.ok(re, 'gravou o wired');
  const dv3 = new DataView(re.body.buffer, re.body.byteOffset);
  assert.strictEqual(dv3.getInt32(10), 1, 'um mobi escolhido');
  assert.strictEqual(dv3.getInt32(14), novaCadeira.id, 'o mobi clicado foi gravado');
  assert.ok(!srv.sent.includes(875), 'montar e colar wired não mexem no floor do quarto');
  // quarto com os wired escondidos: mostra, coloca, programa e esconde de novo
  hidden.on = true;
  srv.inventory.push({ id: 970, type: 'S', sprite: 7001, state: '0' }, { id: 971, type: 'S', sprite: 7002, state: '0' });
  saves.length = 0;
  W.start('senha');
  W.tap(8, 2);
  W.tap(1, 1);
  for (let t = 0; t < 1600 && (W.state.step || saves.length < 2); t++) await sleep(50);
  if (saves.length < 2) console.log(api.state.log.slice(-25).join('\n'));
  const p2 = srv.roomItems.filter((o) => (o.sprite === 7001 || o.sprite === 7002) && o.x === 8 && o.y === 2);
  assert.strictEqual(p2.length, 2, 'com os wired escondidos, colocou os dois depois de mostrar');
  assert.strictEqual(saves.length, 2, 'e programou os dois');
  assert.strictEqual(hidden.chats.length, 2, 'mandou :hidewired para mostrar e de novo para esconder');
  assert.strictEqual(hidden.on, true, 'no fim os wired ficam escondidos de novo');
  // um clique que chega em dois pacotes (clique no mobi + boneco olhando o quadrado) vale uma vez só
  W.start('senhacanto');
  W.tap(10, 2);                  // quadrado da pilha
  W.tap(novaCadeira.x, novaCadeira.y, novaCadeira.id);   // clique no mobi…
  W.tap(novaCadeira.x, novaCadeira.y);                   // …e o mesmo clique chegando de novo, sem o id
  assert.strictEqual(W.state.role, 1, 'o eco do clique não preencheu o passo seguinte');
  assert.ok(!(W.state.picks.destino || []).length, 'o destino continua vazio');
  Object.assign(W.state, { step: null, mode: null, sys: null, picks: {}, role: -1, tile: null });
  // aprender junto: lê os wired do quarto e percebe quando alguém muda um
  const A = api.paste.floorObserve.aprender;
  const esperaA = async () => { for (let t = 0; t < 300 && (A.state.lendo || A.state.fila.length); t++) await sleep(50); };
  A.toggle();
  await esperaA();
  const nw = [...api.state.floor.values()].filter((o) => o.spriteId === 7001 || o.spriteId === 7002).length;
  assert.ok(nw >= 2 && A.state.defs.size === nw, `aprendeu os wired do quarto (${A.state.defs.size} de ${nw})`);
  assert.ok(A.state.eventos.length >= nw && A.state.eventos.every((e) => e.tipo === 'novo'), 'cada wired lido entrou como novo');
  const dz = srv.roomItems.find((o) => o.sprite === 7001);
  cfg[dz.id] = { s: ':senhanova', ids: [] };   // alguém troca a senha do Diz algo
  A.toggle(); A.toggle();                       // desliga e liga: relê todos, sem esquecer o que já sabia
  await esperaA();
  assert.ok(A.state.eventos.some((e) => e.tipo === 'mudou' && e.it.id === dz.id), 'percebeu que o Diz algo mudou');
  assert.ok(A.texto().includes(':senhanova'), 'o texto do que aprendi tem a senha nova');
  A.toggle();
  assert.strictEqual(A.state.on, false, 'desliga');
  // jogo: um seletor "por tipo" leva todos os mobis daquele tipo; mobis de jogo (portão do Banzai) vão junto
  api.ingestFurnidata(JSON.stringify({ roomitemtypes: { furnitype: [
    { id: 7003, classname: 'wf_slc_furni_bytype', name: 'SELETOR WIRED: Mobi por Tipo', xdim: 1, ydim: 1 },
    { id: 7004, classname: 'colortile', name: 'Piso Colorido', xdim: 1, ydim: 1 },
    { id: 7005, classname: 'bb_gate_b', name: 'Portão Banzai Azul', xdim: 1, ydim: 1 },
    { id: 7006, classname: 'wf_slc_users_area', name: 'SELETOR WIRED: Usuários na Área', xdim: 1, ydim: 1 }] } }), 'jogo.json');
  const add = (it) => send(packet(1534, (w) => { floorItem(w, { rot: 0, state: '0', owner: 1, ...it }); w.str('eu'); }));
  add({ id: 801, sprite: 7003, x: 9, y: 9, z: 0 });
  add({ id: 802, sprite: 7004, x: 2, y: 8, z: 0 });
  add({ id: 803, sprite: 7004, x: 3, y: 8, z: 0 });
  add({ id: 804, sprite: 7005, x: 12, y: 12, z: 0 });
  add({ id: 805, sprite: 7006, x: 9, y: 10, z: 0 });
  add({ id: 806, sprite: 13, x: 7, y: 13, z: 0 });   // dentro da área do seletor
  add({ id: 807, sprite: 13, x: 1, y: 13, z: 0 });   // fora de tudo
  add({ id: 808, sprite: 20, x: 2, y: 8, z: 1 });    // em cima do piso que o seletor usa (como a munição no piso verde)
  await sleep(20);
  const D = W.reading.defs;
  D.set(801, { kind: 'wiredSelector', id: 801, ids: [802], s: '', i: [0], fs: [100], us: [0], sel: 0, vars: [] });
  D.set(805, { kind: 'wiredSelector', id: 805, ids: [], s: '', i: [6, 12, 3, 3], fs: [100], us: [0], sel: 0, vars: [] });
  const dp = W.deps(['9,9', '9,10']).why;
  assert.strictEqual(dp.get(803), 'tipo', 'o outro piso do mesmo tipo vai junto');
  assert.strictEqual(dp.get(804), 'jogo', 'o portão do Banzai vai junto');
  assert.strictEqual(dp.get(806), 'area', 'o que está dentro da área vai junto');
  assert.ok(!dp.has(807), 'o que não tem nada a ver fica');
  assert.strictEqual(dp.get(808), 'junto', 'o que está em cima do mobi usado vai junto');
  const dso = W.deps(['9,9', '9,10'], { so: true }).why;
  assert.ok(!dso.has(804) && dso.get(803) === 'tipo' && dso.get(808) === 'junto', 'só o sistema lido: sem os mobis de jogo do quarto');
  // só "Faz pilhas" (e "Mandar sinal", pela antena) puxa outras pilhas de wired; outro wired apontando não puxa
  api.ingestFurnidata(JSON.stringify({ roomitemtypes: { furnitype: [
    { id: 7007, classname: 'wf_act_call_stacks', name: 'EFEITO WIRED: Faz pilhas de Wireds', xdim: 1, ydim: 1 },
    { id: 7008, classname: 'wf_act_send_signal', name: 'EFEITO WIRED: Mandar Sinal', xdim: 1, ydim: 1 },
    { id: 7009, classname: 'wf_trg_recv_signal', name: 'ATIVADOR WIRED: Recebe Sinal', xdim: 1, ydim: 1 },
    { id: 7010, classname: 'wf_antenna2', name: 'Antena de Sinal Wired', xdim: 1, ydim: 1 }] } }), 'pilhas.json');
  add({ id: 820, sprite: 7003, x: 20, y: 20, z: 0 });   // seletor que aponta para um wired de outro sistema
  add({ id: 821, sprite: 7002, x: 22, y: 20, z: 0 });   // pilha de outro sistema
  add({ id: 822, sprite: 7007, x: 24, y: 20, z: 0 });   // Faz pilhas → 823
  add({ id: 823, sprite: 7002, x: 26, y: 20, z: 0 });
  add({ id: 824, sprite: 7008, x: 28, y: 20, z: 0 });   // Mandar sinal → antena 825
  add({ id: 825, sprite: 7010, x: 29, y: 20, z: 0 });
  add({ id: 826, sprite: 7009, x: 30, y: 20, z: 0 });   // recebe na antena 825
  add({ id: 827, sprite: 7010, x: 31, y: 20, z: 0 });   // antena de outro sistema
  await sleep(20);
  D.set(820, { kind: 'wiredSelector', id: 820, ids: [821], s: '', i: [0], fs: [100], us: [0], sel: 0, vars: [] });
  D.set(821, { kind: 'wiredAction', id: 821, ids: [], s: '', i: [], fs: [100], us: [0], sel: 0, vars: [] });
  D.set(822, { kind: 'wiredAction', id: 822, ids: [823], s: '', i: [], fs: [100], us: [0], sel: 0, vars: [] });
  D.set(823, { kind: 'wiredAction', id: 823, ids: [], s: '', i: [], fs: [100], us: [0], sel: 0, vars: [] });
  D.set(824, { kind: 'wiredAction', id: 824, ids: [825], s: '', i: [], fs: [100], us: [0], sel: 0, vars: [] });
  D.set(826, { kind: 'wiredTrigger', id: 826, ids: [825], s: '', i: [], fs: [100], us: [0], sel: 0, vars: [] });
  const so = W.deps(['20,20']);
  assert.ok(!so.why.has(821) && !so.tiles.has('22,20'), 'o seletor não puxa a pilha de outro sistema');
  const fp = W.deps(['24,20']);
  assert.ok(fp.tiles.has('26,20') && fp.why.get(823) === 'pilha', 'Faz pilhas puxa a pilha que ele chama');
  const si = W.deps(['28,20']);
  assert.ok(si.why.get(825) === 'usado' && si.tiles.has('30,20'), 'Mandar sinal leva a antena e a pilha que recebe');
  assert.ok(!si.why.has(827), 'a antena de outro sistema fica');
  const cpj = W.copy(['9,9', '9,10'], 'Meu jogo');
  assert.ok(W.personal.some((c) => c.id === cpj.id && c.name === 'Meu jogo'), 'foi para ⭐ PERSONALIZADOS');
  assert.ok(W.systems().some((x) => x.id === cpj.id && x.g === '⭐ PERSONALIZADOS'), 'aparece na lista de sistemas');
  // variáveis: as do hotel (@…) ficam com o mesmo número, as suas trocam pelo nome e os espaços vazios ficam no lugar
  ws.onServer = ((prev) => (buf) => {
    const dv = new DataView(new Uint8Array(buf).buffer, new Uint8Array(buf).byteOffset);
    if (dv.getInt16(4) !== 369) { prev(buf); return; }
    const wid = dv.getInt32(6), mode = dv.getInt32(10);
    setTimeout(() => send(packet(370, (w) => {
      w.int(wid).int(mode);
      if (mode !== 0) { w.int(0); return; }
      w.int(2);
      w.int(0).int(120948).int(1).str('cooldaw').bool(true).bool(false).bool(false);
      w.int(0).int(120947).int(1).str('jogador').bool(true).bool(false).bool(false);
    })), 5);
  })(ws.onServer);
  const varsOf = (body) => { // efeito: id, números, texto, mobis, atraso, seleção, fontes, fontes, variáveis
    const b = new DataView(body.buffer, body.byteOffset); let q = 4;
    const skip = () => { q += 4 + 4 * b.getInt32(q); };
    skip(); q += 2 + b.getUint16(q); skip(); q += 8; skip(); skip();
    const n = b.getInt32(q); q += 4; const out = []; for (let k = 0; k < n; k++) { out.push(b.getInt32(q)); q += 4; }
    return out;
  };
  const cpv = { id: 'pers:v', name: 'variáveis', anchor: { x: 0, y: 0 }, w: 1, h: 1, pilhas: 1,
    varNames: { 120: '@position_x', 230: '@position_x', 46565: 'cooldaw', 46568: 'jogador', 46999: 'sumiu' },
    items: [{ sid: 5001, classname: 'wf_act_teleport_to', spriteId: 7002, name: 'EFEITO WIRED: Mudar Valor Variável', dx: 0, dy: 0, rz: 0, rot: 0, state: '0',
      def: { kind: 'wiredAction', id: 5001, ids: [], s: '', i: [], fs: [100], us: [0], sel: 0, delay: 0, vars: [120, 46565, 0, 230, 46568, 46999] } }] };
  hidden.on = false;
  srv.inventory.push({ id: 980, type: 'S', sprite: 7002, state: '0' });
  saves.length = 0;
  await W.paste(cpv, { x: 5, y: 7 });
  const sv = saves.find((x) => x.header === 2281);
  assert.ok(sv, 'programou o wired com variáveis');
  assert.strictEqual(JSON.stringify(varsOf(sv.body)), JSON.stringify([120, 120948, 0, 230, 120947, 0]),
    'internas iguais, cooldaw/jogador pelo nome, vazio no lugar e a que não existe fica vazia');
  assert.ok(api.state.log.some((l) => /não achei a variável sumiu/.test(l)), 'avisa a variável que não existe neste quarto');
  // colar só as configurações: grava nos wired que já estão no quarto, sem colocar nem comprar nada
  const antes = srv.roomItems.length, compras = srv.purchases.length;
  saves.length = 0;
  W.pasteConfig(cpv);
  for (let t = 0; t < 100 && !saves.length; t++) await sleep(50);
  for (let t = 0; t < 100 && W.state.step; t++) await sleep(50);
  assert.ok(saves.length >= 1, 'gravou a configuração');
  assert.strictEqual(JSON.stringify(varsOf(saves[0].body)), JSON.stringify([120, 120948, 0, 230, 120947, 0]), 'com as variáveis religadas');
  assert.strictEqual(srv.roomItems.length, antes, 'não colocou nenhum mobi');
  assert.strictEqual(srv.purchases.length, compras, 'não comprou nada');
  // o mobi que o wired usa saiu do lugar (bala disparada): "só as configurações" acha o mais perto do mesmo tipo
  const cpm = { ...cpv, id: 'pers:m', items: [{ ...cpv.items[0], def: { ...cpv.items[0].def, ids: [7777], vars: [] } },
    { sid: 7777, classname: 'chair_plasto', spriteId: 13, name: 'Cadeira', dx: 2, dy: 0, rz: 0, rot: 0, state: '0', def: null }] };
  saves.length = 0;
  W.pasteConfig(cpm);
  for (let t = 0; t < 100 && !saves.length; t++) await sleep(50);
  for (let t = 0; t < 100 && W.state.step; t++) await sleep(50);
  const dvm = new DataView(saves[0].body.buffer, saves[0].body.byteOffset);
  const cadeiras = new Set(srv.roomItems.filter((o) => o.sprite === 13).map((o) => o.id));
  assert.ok(dvm.getInt32(10) === 1 && cadeiras.has(dvm.getInt32(14)), 'achou a cadeira fora do lugar');
  console.log('ok: pedir e montar coloca a pilha e programa; ler wired lê; copiar e colar religa os mobis e as variáveis; só as configurações também; o floor fica como estava');
})().catch((e) => { console.error(e); process.exit(1); });
