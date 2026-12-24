// Teste geral: os fluxos principais do Copiador de Quarto contra o hotel simulado.
// Uso: node testes/test-geral.js copiador-de-quarto.user.js
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer, floorItem, cat } = require('./fake-packets.js');

// Nos testes de fluxo a função floor fica liberada (o login/upgrade tem o teste próprio: test-login.js).
const code = fs.readFileSync(process.argv[2], 'utf8').replace('const canFloor = () => AUTH.logged &&', 'const canFloor = () => true || AUTH.logged &&');
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}

// Um navegador novo com o script carregado.
async function boot() {
  const notices = [];
  const ctx = {
    console: { ...console, info: () => {}, warn: (...a) => notices.push(a.join(' ')) },
    TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS,
    fetch: async () => new Response(JSON.stringify(furnidata)),
    XMLHttpRequest: class { open() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  const P = api.paste;
  const mk = P.makeCtx;
  P.makeCtx = (o = {}) => mk({
    placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300, heightTimeout: 300, commandDelay: 1,
    inventoryTimeout: 500, parkWait: 1, walkStep: 1, planTimeout: 1000, log: () => {}, confirm: () => true, ...o,
  });
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...chunks) => { for (const c of chunks) ws.dispatchEvent(new MessageEvent('message', { data: c.slice().buffer })); };
  return { api, P, ws, send, notices, ctx };
}

const enterRoom = (send, id, map = room.heightmap, floorPkt = packet(1778, (w) => w.int(0).int(0))) =>
  send(packet(2031, (w) => w.str('model_custom').int(id)), map, floorPkt, packet(1369, (w) => w.int(0).int(0)));

const tests = {
  async 'copiar: lê mobis, nomes, LTD, vírgula na altura, atualizações e headers diferentes'() {
    const { api, send, ctx } = await boot();
    const fl = room.floorList();
    send(cat(room.ready, room.paintFloor, room.paintWall, room.noise), room.heightmap.subarray(0, 9), room.heightmap.subarray(9));
    send(fl.subarray(0, 50), cat(fl.subarray(50), room.wallList().subarray(0, 3)), room.wallList().subarray(3));
    let s = api.snapshot();
    assert.strictEqual(J([s.room.id, s.floor.length, s.wall.length]), J([123456, 7, 2]));
    assert.strictEqual(s.floor.find((f) => f.id === 104).z, 0.75);
    assert.strictEqual(s.floor.find((f) => f.id === 104).name, 'Mesa Quadrada');
    assert.strictEqual(s.floor.find((f) => f.id === 106).stuff.limitedNumber, 3);
    assert.strictEqual(s.floor.find((f) => f.id === 103).height, 0.75, 'guarda a altura de empilhar');
    send(cat(room.floorAdd, room.floorUpdate, room.floorRemove, room.itemData, room.wallRemove));
    s = api.snapshot();
    assert.strictEqual(J([s.floor.length, s.wall.length]), J([7, 1]));
    const ws2 = new ctx.WebSocket('wss://outro');
    ws2.dispatchEvent(new MessageEvent('message', { data: room.ready.slice().buffer }));
    ws2.dispatchEvent(new MessageEvent('message', { data: cat(room.floorList(9001), room.wallList(9002)).buffer }));
    assert.strictEqual(J({ ...api.state.learned }), J({ floorList: 9001, wallList: 9002 }));
    assert.ok(api.toText().includes('== LISTA DE COMPRAS =='));
  },

  async 'colar: compra o que falta, ignora o que não vende, aplica decoração e coloca'() {
    const { api, P, ws, send, notices } = await boot();
    send(room.ready, room.paintFloor, room.paintWall, room.paintLandscape, room.heightmap, room.floorList(), room.wallList());
    P.saveCurrentRoom();
    enterRoom(send, 999);
    const srv = fakeServer(ws, { blocked: [[1, 1]] });
    srv.door = { x: 0, y: 2, dir: 2 }; // a porta em outro lugar (o mobi bloqueado em 1,1 não é a porta)
    const logs = [];
    const res = await P.pasteAll(P.makeCtx({ buyMode: 'always', log: (m) => logs.push(m) }));
    assert.strictEqual(J(srv.purchases.map((p) => `${p.sprite}x${p.amount}`).sort()), J(['13x1', '20x2', '3001x1', '3002x1', '31x1', '4001x1', '55x1']));
    assert.ok(logs.includes('– Ignorados (não estão à venda): Lâmpada Dragão, Paisagem 1.1'));
    assert.strictEqual(J(srv.paint), J({ floor: '110', wallpaper: '2203' }));
    assert.strictEqual(res.ok, 7);
    assert.strictEqual(res.fail.length, 1, 'regulador num lugar bloqueado');
    assert.ok(srv.walks.length >= 1, 'tirou o avatar do caminho e tentou de novo');
    assert.ok(notices.some((n) => n.includes('Montagem terminada')));
    // de novo: o que já está no lugar não é comprado nem colocado outra vez
    const plan = await P.makePlan(P.makeCtx());
    assert.strictEqual(J(plan.groups.filter((g) => g.missing).map((g) => g.classname).sort()), J(['landscape', 'rare_dragonlamp']));
  },

  async 'quarto novo compra sozinho; quarto já começado não compra'() {
    const { P, ws, send } = await boot();
    send(room.ready, room.heightmap, room.floorList(), room.wallList());
    P.saveCurrentRoom();
    enterRoom(send, 999);
    const srv = fakeServer(ws);
    await P.pasteAll(P.makeCtx());
    assert.ok(srv.purchases.length > 0, 'quarto novo: comprou');
    const n = srv.purchases.length;
    const lamp = srv.roomItems.find((o) => o.sprite === 31);
    srv.roomItems.splice(srv.roomItems.indexOf(lamp), 1);
    send(packet(2703, (w) => w.str(String(lamp.id)).bool(false).int(1).int(0)));
    const logs = [];
    await P.pasteAll(P.makeCtx({ log: (m) => logs.push(m) }));
    assert.strictEqual(srv.purchases.length, n, 'quarto começado: não comprou');
    assert.ok(logs.some((l) => l.startsWith('Quarto já começado')));
  },

  async ':up ensinado, anti-flood e só um comando por altura'() {
    const { api, P, ws, send } = await boot();
    const chair = { id: 50, sprite: 13, x: 8, y: 8, z: 0, rot: 0, owner: 1, state: '0' };
    send(packet(2725, (w) => w.int(1).str('eu')));
    enterRoom(send, 900, room.heightmap, packet(1778, (w) => { w.int(1).int(1).str('eu').int(1); floorItem(w, chair); }));
    const srv = fakeServer(ws);
    srv.roomItems.push({ ...chair });
    const learning = P.learnHeight(3000);
    ws.send(packet(3301, (w) => w.int(8).int(8)).buffer);
    ws.send(packet(4100, (w) => w.int(50)).buffer);
    ws.send(packet(1314, (w) => w.str(':up 0,5').int(0)).buffer);
    const m = await learning;
    assert.strictEqual(J([m.command, m.decimal, m.mode, m.steps.map((s) => s.header)]), J([':up {altura}', ',', 'abs', [3301, 4100, 1314]]));
    // hotel que guarda a altura: cadeiras no chão e 2 flutuando → 1 :up só
    const F = (classname, x, y, z, height) => ({ name: classname, classname, x, y, z, rot: 0, height });
    P.setCopy(P.normalizeCopy({ room: { id: 1 }, wall: [], floor: [
      F('chair_plasto', 1, 1, 0, 1), F('chair_plasto', 3, 1, 1.5, 1), F('chair_plasto', 4, 1, 1.5, 1), F('chair_plasto', 5, 1, 0, 1),
    ] }));
    enterRoom(send, 1000);
    srv.roomItems.length = 0;
    srv.inventory = [1, 2, 3, 4].map((i) => ({ id: 100 + i, type: 'S', sprite: 13, state: '0' }));
    srv.stickyMode = 'place';
    srv.commands.length = 0;
    srv.floodNext = true;
    const res = await P.placeAll(await P.makePlan(P.makeCtx({ reuseRoom: false })), P.makeCtx({ reuseRoom: false }));
    assert.strictEqual(J(srv.commands), J([':up 1,5', ':up 1,5']), 'bloqueado pelo anti-flood e repetido; nenhum :up para os do chão');
    assert.strictEqual(res.zDiff.length, 0);
    assert.strictEqual(J(srv.roomItems.map((o) => o.z).sort()), J([0, 0, 1.5, 1.5]));
    assert.ok(api.state.heightMacro);
  },

  async 'quarto de amigo: não mexe nos mobis dele e compra os seus'() {
    const { P, ws, send } = await boot();
    send(packet(2725, (w) => w.int(1).str('eu')));
    send(room.ready, room.heightmap, room.floorList(), room.wallList());
    P.saveCurrentRoom();
    const friend = [
      { id: 60, sprite: 13, x: 3, y: 4, z: 0, rot: 2, owner: 2, state: '0' },
      { id: 61, sprite: 20, x: 7, y: 7, z: 0, rot: 0, owner: 2, state: '' },
    ];
    enterRoom(send, 555, room.heightmap, packet(1778, (w) => { w.int(1).int(2).str('amigo').int(friend.length); friend.forEach((it) => floorItem(w, it)); }));
    const srv = fakeServer(ws);
    srv.roomItems.push(...friend.map((o) => ({ ...o })));
    const logs = [];
    await P.pasteAll(P.makeCtx({ log: (m) => logs.push(m) }));
    assert.ok(logs.includes('Quarto novo: vou comprar o que falta da lista de mobis.'));
    assert.strictEqual(srv.moves.length, 0, 'não moveu a mesa do amigo');
    assert.ok(srv.purchases.some((p) => p.sprite === 20 && p.amount === 2), 'comprou as 2 mesas');
  },

  async 'mobis que não entram: motivo no jogo e segunda tentativa'() {
    const { P, ws, send, notices } = await boot();
    send(packet(2725, (w) => w.int(1).str('eu')));
    const F = (classname, x, y, z, height) => ({ name: classname, classname, x, y, z, rot: 0, height });
    P.setCopy(P.normalizeCopy({ room: { id: 1 }, wall: [], floor: [F('room_dimmer_x', 2, 2, 0, 0.1), F('chair_plasto', 0, 5, 0, 1)] }));
    const dimmer = { id: 77, sprite: 55, x: 7, y: 7, z: 0, rot: 0, owner: 2, state: '' };
    enterRoom(send, 1001, room.heightmap, packet(1778, (w) => { w.int(1).int(2).str('amigo').int(1); floorItem(w, dimmer); }));
    const srv = fakeServer(ws);
    srv.roomItems.push({ ...dimmer });
    srv.inventory = [{ id: 601, type: 'S', sprite: 55, state: '' }, { id: 401, type: 'S', sprite: 13, state: '0' }];
    const res = await P.placeAll(await P.makePlan(P.makeCtx()), P.makeCtx());
    assert.strictEqual(J(res.fail.map(([t, w]) => w.text)), J(['o quarto só pode ter 1 regulador de luz']));
    assert.strictEqual(J(res.skipped.map(([, w]) => w)), J(['não existe piso nessa posição neste quarto']));
    assert.ok(notices.some((n) => n.includes('Não coloquei Regulador de Luz (x=2 y=2): o quarto só pode ter 1 regulador de luz.')));
  },

  async 'planta: lê em outros formatos, aplica pelo editor e explica quando não pode'() {
    const { api, P, ws, send, notices } = await boot();
    const A = ['xxxxxxxxxx', 'x111100000', '0111100000', 'x222200000', 'x000000000'].join('\r');
    const B = ['xxxxxxxxxx', 'x000000000', '0000000000', 'x000000000', 'x000000000'].join('\r');
    const srv = fakeServer(ws);
    srv.door = { x: 0, y: 2, dir: 2 };
    send(packet(2725, (w) => w.int(1).str('eu')));
    // com dados a mais / sem o 1º campo / outro número de pacote
    send(packet(2031, (w) => w.str('m').int(1)), packet(1301, (w) => w.bool(true).int(2).str(A).int(1).int(4)));
    assert.ok(P.samePlan(api.state.room.heightmap, A));
    send(packet(2031, (w) => w.str('m').int(2)), packet(1301, (w) => w.int(1).str(B)));
    assert.ok(P.samePlan(api.state.room.heightmap, B));
    send(packet(2031, (w) => w.str('m').int(3)), packet(5555, (w) => w.int(3).str(A).bool(false)));
    assert.ok(P.samePlan(api.state.room.heightmap, A));
    // copia o quarto com degraus e aplica num quarto plano meu
    const chair = { id: 10, sprite: 13, x: 2, y: 1, z: 1, rot: 2, owner: 1, state: '0' };
    send(packet(2031, (w) => w.str('m').int(123)), packet(1301, (w) => w.bool(true).int(3).str(A + '\r')),
      packet(1778, (w) => { w.int(1).int(1).str('eu').int(1); floorItem(w, chair); }), packet(1369, (w) => w.int(0).int(0)));
    await sleep(400);
    P.saveCurrentRoom();
    srv.roomId = 999;
    send(packet(2031, (w) => w.str('m').int(999)), packet(1301, (w) => w.bool(true).int(-1).str(B + '\r')),
      packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
    await sleep(400);
    let plan = await P.makePlan(P.makeCtx());
    assert.strictEqual(plan.targets[0].z, 0, 'sem a planta, a cadeira desce junto com o piso');
    assert.strictEqual(await P.applyFloorPlan(P.makeCtx()), true);
    assert.strictEqual(J(srv.planSaves[0].door), J([0, 2, 2]));
    plan = await P.makePlan(P.makeCtx());
    assert.strictEqual(plan.targets[0].z, 1);
    srv.owner = false;
    send(packet(2031, (w) => w.str('m').int(999)), packet(1301, (w) => w.bool(true).int(-1).str(B + '\r')),
      packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
    await sleep(400);
    assert.strictEqual(await P.applyFloorPlan(P.makeCtx()), false);
    assert.ok(notices.some((n) => n.includes('Não apliquei a planta')));
  },

  async ':floor ensinado (andando até o quadrado) e cópia dos níveis'() {
    const { P, ws, send } = await boot();
    const A = ['xxxxxxxxxx', 'x111100000', '0111100000', 'x222200000', 'x000000000'].join('\r');
    const B = ['xxxxxxxxxx', 'x000000000', '0000000000', 'x000000000', 'x000000000'].join('\r');
    const srv = fakeServer(ws);
    srv.heightmap = B;
    send(packet(2031, (w) => w.str('m').int(999)), packet(1301, (w) => w.bool(true).int(-1).str(B + '\r')),
      packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
    const learning = P.learnFloor(3000);
    ws.send(packet(3320, (w) => w.int(3).int(3)).buffer);
    ws.send(packet(1314, (w) => w.str(':floor 2').int(0)).buffer);
    const m = await learning;
    assert.strictEqual(J([m.mode, m.value, m.walks]), J(['tile', 'abs', true]));
    P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: A, floorExact: true, door: { x: 0, y: 2, dir: 2 } }, floor: [], wall: [] }));
    await P.copyFloorLevels(P.makeCtx());
    assert.ok(P.samePlan(srv.heightmap, A));
  },
};

(async () => {
  let fail = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try {
      await fn();
      console.log('✓ ' + name);
    } catch (e) {
      fail++;
      console.log('✗ ' + name + '\n   ' + (e.stack || e).split('\n').slice(0, 6).join('\n   '));
    }
  }
  console.log(fail ? `\nFALHOU: ${fail} de ${Object.keys(tests).length}` : `\nOK: ${Object.keys(tests).length} testes gerais passaram.`);
  process.exit(fail ? 1 : 0);
})();
