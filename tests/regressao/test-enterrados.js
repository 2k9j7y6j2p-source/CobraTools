// Quartos montados: mobis enterrados (z abaixo do piso, colados com :up negativo) e mobis em
// quadrados sem piso (o dono tirou o piso depois de montar → código para montar + código final).
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}

(async () => {
  const mem = new Map([['copiadorDeQuarto.atrasoMobis.v2', '0']]);
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} },
    location: { host: 'www.habblet.city' },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  const P = api.paste;
  const F = P.floorObserve;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));

  // quarto original: piso plano 0; em x=5 y=5 o dono tirou o piso, mas a cadeira ficou lá
  const rows = ['xxxxxxxxxx', 'x000000000', 'x000000000', 'x000000000', 'x000000000', 'x0000x0000', 'x000000000', 'x000000000', 'x000000000'];
  const hm = (r) => packet(1301, (w) => w.bool(true).int(-1).str(r.join('\r') + '\r'));
  const items = [
    { id: 1, sprite: 13, x: 5, y: 5, z: 0, rot: 0, owner: 7, state: '0' },      // em cima do quadrado sem piso
    { id: 2, sprite: 20, x: 3, y: 3, z: -2, rot: 0, owner: 7, state: '' },      // enterrada 2: aparece em x=5 y=5
    { id: 3, sprite: 31, x: 7, y: 2, z: -1.5, rot: 0, owner: 7, state: '0' },   // enterrada 1,5
    { id: 4, sprite: 13, x: 2, y: 7, z: 0, rot: 0, owner: 7, state: '0' },      // normal, no chão
  ];
  send(packet(2031, (w) => w.str('model_custom').int(500)), hm(rows), packet(1664, (w) => w.int(1).int(1).int(2)),
    packet(1778, (w) => { w.int(1).int(7).str('dono').int(items.length); items.forEach((it) => floorItem(w, it)); }), packet(1369, (w) => w.int(0).int(0)));
  await sleep(10);

  const fin = F.planForImport(false).split('\n');
  assert.strictEqual(fin[5][5], 'x', 'código final: sem piso onde o dono tirou');
  const b = F.floorForBuild(false);
  assert.strictEqual(J([b.tiles, b.mobis]), J([1, 1]), 'um quadrado sem piso com um mobi em cima');
  assert.strictEqual(b.code.split('\n')[5][5], '0', 'código para montar: com piso embaixo da cadeira');
  assert.strictEqual(b.code.split('\n').filter((r, y) => r !== fin[y]).length, 1, 'o resto do código é igual');

  const sk = F.sunkStats();
  assert.strictEqual(J([sk.n, sk.min]), J([2, -2]), 'dois mobis enterrados, o mais fundo em z -2');
  assert.strictEqual(J(F.looksAt({ x: 3, y: 3, z: -2 })), J({ x: 5, y: 5, d: 2 }), 'enterrada 2 aparece 2 quadrados para a frente');
  assert.strictEqual(J(F.sunkSeenAt(5, 5).map((f) => f.id)), J([2]), 'em x=5 y=5 aparece a mesa enterrada');

  P.saveCurrentRoom();
  const c = api.state.copy;
  assert.ok(c.room.buildHeightmap, 'a cópia guarda o código para montar');
  assert.strictEqual(c.room.buildHeightmap.split('\r')[5][5], '0');
  assert.strictEqual(c.room.heightmap.split('\r')[5][5], 'x');

  // no meu quarto, já com o código final importado (x em 5,5): colando sem o floor da cópia, o plugin põe piso só
  // embaixo da cadeira, coloca e volta o floor do quarto (x em 5,5) — a cadeira fica, como no original
  send(packet(2031, (w) => w.str('model_custom').int(999)), hm(rows), packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.stickyMode = 'place';
  srv.habbletUp = true;
  srv.inventory = [];
  const logs = [];
  const opts = { buyMode: 'always', applyPlan: false, placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300,
    commandDelay: 1, inventoryTimeout: 500, parkWait: 1, log: (m) => logs.push(m), confirm: () => true };
  const r1 = await P.pasteAll(P.makeCtx(opts));
  await sleep(20);
  const placed = () => srv.roomItems.filter((o) => o.x != null).map((o) => [o.sprite, o.x, o.y, o.z]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  assert.strictEqual(J(placed()), J([[13, 2, 7, 0], [13, 5, 5, 0], [20, 3, 3, -2], [31, 7, 2, -1.5]]), 'enterrados com :up negativo e a cadeira do quadrado sem piso');
  assert.ok(srv.commands.includes(':up -2') && srv.commands.includes(':up -1.5'), ':up negativo enviado: ' + J(srv.commands));
  assert.strictEqual(srv.upMode, 'off', ':up desligado no fim');
  assert.ok(!r1.skipped.length, 'nada pulado: ' + J(r1.skipped.map(([t, w]) => w)));
  assert.strictEqual(J(srv.planSaves.map((p) => p.map.split('\r')[5][5])), J(['0', 'x']), 'piso em 5,5 só para montar, depois o floor do quarto volta');
  assert.ok(logs.some((l) => l.includes('Ponho piso só embaixo deles')), J(logs));

  // importei o código para montar: agora a cadeira entra
  const buildRows = c.room.buildHeightmap.split('\r');
  const roomNow = srv.roomItems.filter((o) => o.x != null);
  send(packet(2031, (w) => w.str('model_custom').int(999)), hm(buildRows),
    packet(1778, (w) => { w.int(1).int(1).str('eu').int(roomNow.length); roomNow.forEach((o) => floorItem(w, { ...o, owner: 1 })); }), packet(1369, (w) => w.int(0).int(0)));
  await sleep(10);
  logs.length = 0;
  await P.pasteAll(P.makeCtx(opts));
  assert.strictEqual(J(placed()), J([[13, 2, 7, 0], [13, 5, 5, 0], [20, 3, 3, -2], [31, 7, 2, -1.5]]), 'cadeira colocada depois do código para montar');

  // automático: com "pôr o floor da cópia antes de colar", aplica o código para montar, cola e volta o floor do quarto
  srv.roomId = 998;
  srv.heightmap = rows.join('\r');
  srv.roomItems = [];
  srv.planSaves.length = 0;
  srv.commands.length = 0;
  srv.inventory = [];
  send(packet(2031, (w) => w.str('model_custom').int(998)), hm(rows), packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  await sleep(10);
  logs.length = 0;
  const asked = [];
  await P.pasteAll(P.makeCtx({ ...opts, applyPlan: true, planTimeout: 1000, confirm: (q) => { asked.push(q); return true; } }));
  await sleep(20);
  const saves = srv.planSaves.map((p) => p.map.split('\r')[5][5]);
  assert.strictEqual(J(saves), J(['0', 'x']), 'primeiro com piso em 5,5, no fim sem: ' + J(saves));
  assert.strictEqual(J(srv.planSaves.map((p) => p.door)), J([srv.planSaves[0].door, srv.planSaves[0].door]), 'a mesma porta nas duas');
  assert.strictEqual(J(placed()), J([[13, 2, 7, 0], [13, 5, 5, 0], [20, 3, 3, -2], [31, 7, 2, -1.5]]), 'tudo colocado, inclusive a cadeira sem piso');
  assert.ok(asked.some((q) => q.includes('piso a mais em 1 quadrado')), 'a pergunta explica o piso a mais');
  assert.ok(logs.some((l) => l.includes('Planta final aplicada')), 'avisa a planta final');
  assert.strictEqual(api.state.room.heightmap.split(/\r/)[5][5], 'x', 'o quarto ficou com o floor do original');
  assert.strictEqual(J(srv.planSaves[1].map.split('\r')), J(rows), 'sem piso novo: o floor final é igual ao do original');

  // cópia antiga com o código do piso errado (níveis 5 onde o quarto era 0): não aplica a planta dela
  // e coloca cada mobi na altura que veio do hotel (sem "descer junto com o piso")
  const bad = rows.map((r) => r.replace(/0/g, '5'));
  const many = Array.from({ length: 24 }, (_, i) => ({ name: 'Cadeira de Plástico', spriteId: 13, x: 1 + (i % 8), y: 1 + Math.floor(i / 8), z: 0, rot: 0, state: '0' }));
  P.setCopy(P.normalizeCopy({ room: { id: 700, heightmap: bad.join('\r'), door: { x: 1, y: 1, dir: 2 } }, floor: many, wall: [] }));
  srv.roomId = 997;
  srv.heightmap = rows.join('\r');
  srv.roomItems = [];
  srv.planSaves.length = 0;
  srv.inventory = [];
  send(packet(2031, (w) => w.str('model_custom').int(997)), hm(rows), packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  await sleep(10);
  logs.length = 0;
  await P.pasteAll(P.makeCtx({ ...opts, applyPlan: true, planTimeout: 1000 }));
  await sleep(20);
  assert.strictEqual(srv.planSaves.length, 0, 'não aplicou a planta errada da cópia');
  const zs = [...new Set(srv.roomItems.filter((o) => o.x != null).map((o) => o.z))];
  assert.strictEqual(J([srv.roomItems.length, zs]), J([24, [0]]), 'todas no chão (z 0), e não 5 abaixo: ' + J(zs));

  // quarto de outra pessoa: o hotel não manda a porta; a cópia usa onde o seu boneco nasceu ao entrar
  const me = packet(374, (w) => { w.int(1).int(1).str('eu').str('missão').str('hd-180-1').int(5).int(1).int(4).str('0.0').int(2).int(1);
    w.str('m').int(-1).int(0).str('').str('').int(10).bool(false); });
  send(packet(2031, (w) => w.str('model_custom').int(800)), hm(rows), me,
    packet(1778, (w) => { w.int(1).int(7).str('dono').int(items.length); items.forEach((it) => floorItem(w, it)); }), packet(1369, (w) => w.int(0).int(0)));
  await sleep(10);
  assert.ok(!api.state.room.door, 'o hotel não mandou a porta');
  const c2 = P.saveCurrentRoom();
  assert.strictEqual(J([c2.room.door.x, c2.room.door.y, c2.room.door.dir, c2.room.door.from]), J([1, 4, 2, 'entrada']), 'porta pela entrada: ' + J(c2.room.door));
  // entrou por teleporte (no meio do quarto, longe da borda): não é a porta
  const tele = packet(374, (w) => { w.int(1).int(1).str('eu').str('missão').str('hd-180-1').int(5).int(4).int(3).str('0.0').int(2).int(1);
    w.str('m').int(-1).int(0).str('').str('').int(10).bool(false); });
  send(packet(2031, (w) => w.str('model_custom').int(801)), hm(rows), tele,
    packet(1778, (w) => { w.int(1).int(7).str('dono').int(items.length); items.forEach((it) => floorItem(w, it)); }), packet(1369, (w) => w.int(0).int(0)));
  await sleep(10);
  assert.ok(!P.saveCurrentRoom().room.door, 'teleporte no meio do quarto não vira porta');

  console.log('OK: mobis enterrados e mobis em quadrados sem piso passaram.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
