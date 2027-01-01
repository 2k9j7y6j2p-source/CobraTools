const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

// Nos testes de fluxo a função floor fica liberada (o login/upgrade tem o teste próprio: test-login.js).
const code = fs.readFileSync(process.argv[2], 'utf8').replace("store.get('copiadorDeQuarto.usarAprendido.v2') === true", 'true') /* modo antigo (aprendido ligado) */.replace('const canFloor = () => AUTH.logged &&', 'const canFloor = () => true || AUTH.logged &&');
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS,
  fetch: async () => new Response(JSON.stringify(furnidata)),
  XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const send = (ws, ...chunks) => { for (const c of chunks) ws.dispatchEvent(new MessageEvent('message', { data: c.slice().buffer })); };
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const B = ['xxxxxxxxxx', 'x000000000', '0000000000', 'x000000000', 'x000000000', 'x000000000'];
const setTile = (rows, x, y, c) => rows.map((r, i) => (i === y ? r.slice(0, x) + c + r.slice(x + 1) : r));
// pacotes como o hotel manda
const heightmapPkt = (rows) => packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r'));
const stackPkt = (rows, extra = {}) => packet(2753, (w) => {
  w.int(rows[0].length).int(rows.length * rows[0].length);
  rows.forEach((r, y) => [...r].forEach((c, x) => w.short(extra[x + ',' + y] ?? (c === 'x' ? 32767 : parseInt(c, 36) * 256))));
});
const unitPkt = (id, x, y, z) => packet(1640, (w) => w.int(1).int(id).int(x).int(y).str(String(z)).int(2).int(2).str('/flatctrl 4/'));
const stackUpd = (x, y, v) => packet(558, (w) => { w.int(1).parts.push(Uint8Array.of(x, y)); w.short(v); });

(async () => {
  const api = ctx.__roomCopier;
  const P = api.paste;
  const O = P.floorObserve;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const srv = fakeServer(ws);
  send(ws, packet(2725, (w) => w.int(1).str('eu')));

  // quarto do amigo (555): piso todo 0, cadeira dele em (6,4), ele (avatar 7) em pé em (3,3)
  const chair = { id: 60, sprite: 13, x: 6, y: 4, z: 0, rot: 0, owner: 2, state: '0' };
  const friendRoom = (rows, stackExtra) => send(ws, packet(2031, (w) => w.str('model_custom').int(555)), heightmapPkt(rows),
    stackPkt(rows, { '6,4': 256, ...stackExtra }), packet(1778, (w) => { w.int(1).int(2).str('amigo').int(1); floorItem(w, chair); }),
    packet(1369, (w) => w.int(0).int(0)));
  friendRoom(B);
  send(ws, unitPkt(7, 3, 3, '0.0'));
  assert.strictEqual(O.tileObs(3, 3).level, 0);
  assert.strictEqual(O.tileObs(6, 4).level, 0, 'quadrado com mobi: usa a planta, não a altura de empilhar');
  assert.strictEqual(O.tileObs(0, 0).void, true);

  // 1) você escolhe a altura 2 e observa; o amigo usa :floor 2 em cima de (3,3) → o quarto recarrega
  O.setLevel(2);
  O.start();
  const A = setTile(B, 3, 3, '2');
  friendRoom(A);
  send(ws, unitPkt(7, 3, 3, '2.0'));
  await sleep(1700);
  let L = api.state.floorLearn;
  assert.strictEqual(J(L.levels[2]), J({ chars: ['2'], stacks: [512], z: [2], n: 1 }));
  assert.strictEqual(J(L.votes), J({ abs: 1, rel: 0, room: 0, tile: 1, onTile: 1, offTile: 0 }));
  const copy = P.saveCurrentRoom();                               // guarda o quarto do amigo (com a planta nova)
  assert.ok(P.samePlan(copy.room.heightmap, A.join('\r')));

  // 2) altura 3 sem recarregar o quarto: o hotel só manda a altura de empilhar nova de (4,4)
  O.setLevel(3);
  send(ws, unitPkt(7, 4, 4, '0.0'), stackUpd(4, 4, 768), unitPkt(7, 4, 4, '3.0'));
  await sleep(1700);
  L = api.state.floorLearn;
  assert.strictEqual(J(L.levels[3]), J({ chars: [], stacks: [768], z: [3], n: 1 }));
  assert.strictEqual(O.tileObs(4, 4).level, 3, 'o observador mostra a altura nova ao vivo');

  // 3) ensinar sem mudar nada: "este quadrado é altura 0"
  O.teachTile(5, 2, 0);
  assert.strictEqual(J(api.state.floorLearn.levels[0]), J({ chars: ['0'], stacks: [0], z: [], n: 1 }));

  // 4) hotel que mostra a altura 4 de um jeito fora do padrão (empilhar 1000): depois de ensinar, reconhece
  O.setLevel(4);
  send(ws, stackUpd(2, 2, 1000));
  await sleep(1700);
  O.stop();
  assert.strictEqual(O.decodeStack(1000), 4);
  assert.strictEqual(O.decodeStack(1024), 4, 'padrão continua valendo');
  assert.strictEqual(O.decodeStack(1001), 3.91);

  // 5) hotel que não manda a planta normal: monta a planta pelas alturas de empilhar
  send(ws, packet(2031, (w) => w.str('model_custom').int(556)), stackPkt(setTile(B, 2, 1, '1')));
  assert.strictEqual(api.state.room.planDerived, true);
  assert.strictEqual(J(P.planInfo(api.state.room.heightmap)), J({ w: 10, h: 6, tiles: 46, min: 0, max: 1 }));

  // 6) usar o que aprendi para replicar no meu quarto (piso todo 0)
  const m = O.useForReplicate(':floor {altura}');
  assert.strictEqual(J([m.mode, m.value, m.walks, m.command]), J(['tile', 'abs', true, ':floor {altura}']));
  P.setCopy(copy);
  srv.heightmap = B.join('\r');
  srv.roomId = 999;
  send(ws, packet(2031, (w) => w.str('model_custom').int(999)), heightmapPkt(B), stackPkt(B),
    packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const logs = [];
  await P.copyFloorLevels(P.makeCtx({ walkStep: 1, commandDelay: 1, log: (x) => logs.push(x), confirm: () => true }));
  assert.strictEqual(J(srv.floorCommands), J([':floor 2']));
  assert.strictEqual(J(srv.walks[srv.walks.length - 1]), J([3, 3]), 'andou até o quadrado e mandou o comando');
  assert.ok(P.samePlan(srv.heightmap, A.join('\r')), 'meu piso ficou igual ao do amigo');

  console.log(logs.join('\n'));
  console.log('\n' + api.state.log.filter((l) => l.includes('Piso:')).join('\n'));
  console.log('\nOK: observar e aprender a altura do piso passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
