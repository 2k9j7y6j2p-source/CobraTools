// Anticópia: com o selo © na descrição, quem não é dono não copia nem exporta; o dono copia; obra registrada acha cópia.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, floorItem } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send() {}
}
const store = new Map();
const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

(async () => {
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, localStorage,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  const info = (id, name, ownerId, owner, desc) => packet(687, (w) => w.bool(true).int(id).str(name).int(ownerId).str(owner).int(0).int(1).int(25).str(desc)
    .int(2).int(0).int(0).int(1).int(0).int(0));
  const items = (owner) => Array.from({ length: 30 }, (_, n) => ({ id: 10 + n, sprite: n % 3 === 0 ? 13 : 13 + (n % 2), x: 1 + (n % 6), y: 1 + Math.floor(n / 6), z: (n % 4) * 0.5, rot: (n % 2) * 2, owner, state: '0' }));
  const enter = (id, list, owner) => send(packet(2031, (w) => w.str('model_custom').int(id)), room.heightmap,
    packet(1778, (w) => { w.int(1).int(owner).str('dono').int(list.length); list.forEach((it) => floorItem(w, it)); }),
    packet(1369, (w) => w.int(0).int(0)));

  send(packet(2725, (w) => w.int(1).str('eu')));
  // quarto de outra pessoa com o selo: nada sai
  send(info(500, 'Mansão', 77, 'outra', 'Quarto autoral © 2026'));
  enter(500, items(77), 77);
  await sleep(20);
  const s1 = api.snapshot();
  assert.strictEqual(s1.protected, true, 'quarto com selo de outra pessoa fica protegido');
  assert.strictEqual(s1.floor.length, 0, 'snapshot sem mobis');
  assert.ok(!s1.room.heightmap, 'snapshot sem planta');
  assert.throws(() => api.paste.saveCurrentRoom(), /protegeu/, 'não guarda a cópia');

  // o meu quarto com selo: o dono copia normalmente e registra como obra
  send(info(600, 'Minha Chácara #autoral', 1, 'eu', ''));
  enter(600, items(1), 1);
  await sleep(20);
  assert.strictEqual(api.snapshot().protected, false, 'o dono não é bloqueado');
  assert.ok(api.snapshot().floor.length === 30, 'o dono vê os mobis');
  api.paste.saveCurrentRoom();
  const O = api.paste.floorObserve.obras;
  const ob = O.register();
  assert.strictEqual(ob.total, 30, 'registra a obra com todos os mobis contados');
  assert.ok(store.get('copiadorDeQuarto.obras.v1'), 'obra fica salva');

  // cópia da obra em outro lugar do quarto (deslocada 3,2) com mobis a mais: avisa
  const copia = items(99).map((it) => ({ ...it, id: it.id + 1000, x: it.x + 3, y: it.y + 2 }))
    .concat([{ id: 5000, sprite: 14, x: 12, y: 12, z: 0, rot: 0, owner: 99, state: '0' }]);
  send(info(800, 'Quarto do copiador', 99, 'copiador', ''));
  enter(800, copia, 99);
  await sleep(1700);
  assert.ok(api.state.copyAlert && api.state.copyAlert.name === 'Minha Chácara #autoral', 'acha a cópia');
  assert.ok(api.state.copyAlert.ratio > 0.9, 'quase tudo bate: ' + api.state.copyAlert.ratio);

  // sem selo: copia normal
  send(info(700, 'Sala comum', 88, 'fulano', 'bem-vindo'));
  enter(700, items(88).map((it, n) => ({ ...it, x: 1 + ((n * 7) % 11), y: 1 + ((n * 5) % 9), rot: ((n + 1) % 2) * 2 })), 88); // outro arranjo
  await sleep(20);
  assert.strictEqual(api.snapshot().protected, false, 'sem selo não protege');
  await sleep(1700);
  assert.ok(!api.state.copyAlert, 'quarto diferente não acusa cópia');
  console.log('ok: selo protege, dono copia, obra acha cópia deslocada, sem selo copia');
})().catch((e) => { console.error(e); process.exit(1); });
