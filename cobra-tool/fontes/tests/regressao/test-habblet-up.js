// :up do Habblet: ":up N" liga a altura dos PRÓXIMOS mobis colocados; ":up" sozinho desliga.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer, floorItem } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const J = (v) => JSON.stringify(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send(buf) { if (this.onServer) this.onServer(buf); }
}

(async () => {
  // um macro antigo (clicar + "quanto subir") guardado: no Habblet ele é trocado pelo modo testado
  const old = { steps: [{ header: 355, body: [0, 0, 0, 1], subs: [] }], mode: 'rel', decimal: '.', command: ':up {altura}', clicks: 1 };
  const mem = new Map([['copiadorDeQuarto.altura.v1', JSON.stringify(old)]]);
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
  assert.strictEqual(api.state.heightMacro, null, 'o :up antigo (errado) foi descartado');
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));

  // o quarto copiado: cadeira e mesa no chão; luminária flutuando em 1.5; duas cadeiras em 3
  const items = [
    { id: 1, sprite: 13, x: 2, y: 2, z: 0, rot: 0, owner: 7, state: '0' },
    { id: 2, sprite: 20, x: 3, y: 2, z: 0, rot: 0, owner: 7, state: '' },
    { id: 3, sprite: 31, x: 4, y: 2, z: 1.5, rot: 0, owner: 7, state: '0' },
    { id: 4, sprite: 13, x: 5, y: 3, z: 3, rot: 0, owner: 7, state: '0' },
    { id: 5, sprite: 13, x: 6, y: 3, z: 3, rot: 0, owner: 7, state: '0' },
  ];
  send(packet(2031, (w) => w.str('model_custom').int(500)), room.heightmap,
    packet(1778, (w) => { w.int(1).int(7).str('dono').int(items.length); items.forEach((it) => floorItem(w, it)); }), packet(1369, (w) => w.int(0).int(0)));
  P.saveCurrentRoom();

  // no meu quarto: colar
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.stickyMode = 'place';
  srv.habbletUp = true;
  const logs = [];
  await P.pasteAll(P.makeCtx({ buyMode: 'always', applyPlan: false, placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300,
    commandDelay: 1, inventoryTimeout: 500, parkWait: 1, log: (m) => logs.push(m), confirm: () => true }));
  const placed = srv.roomItems.filter((o) => o.x != null).map((o) => [o.sprite, o.x, o.y, o.z]).sort((a, b) => a[1] - b[1]);
  assert.strictEqual(J(placed), J([[13, 2, 2, 0], [20, 3, 2, 0], [31, 4, 2, 1.5], [13, 5, 3, 3], [13, 6, 3, 3]]), 'todos na altura certa');
  assert.strictEqual(J(srv.commands), J([':up 1.5', ':up 3', ':up']), 'já estava desligado: não manda :up no começo; uma vez por altura; desliga no fim');
  await sleep(20); // a resposta do último :up
  assert.strictEqual(srv.upMode, 'off', 'terminou desligado (sem modo de teste)');
  assert.strictEqual(api.state.up.mode, 'off', 'o script leu a resposta do hotel');
  assert.ok(!srv.sent.includes(4100), 'não clica nos mobis');
  assert.ok(logs.some((l) => l.includes('liga a altura dos próximos mobis colocados')));

  // eu liguei ":up 2" na mão antes: o primeiro mobi no chão desliga antes de colocar
  ws.send(packet(1314, (w) => w.str(':up 2').int(0)).slice().buffer);
  await sleep(20);
  assert.strictEqual(J([api.state.up.mode, api.state.up.z]), J(['on', 2]), 'leu o :up 2 que digitei');
  for (const o of srv.roomItems.filter((i) => i.x != null)) srv.inventory.push({ id: o.id, type: 'S', sprite: o.sprite, state: o.state || '' });
  srv.roomItems = srv.roomItems.filter((i) => i.x == null);
  // lista vazia no mesmo quarto é lista parcial (não apaga): entra de novo no quarto
  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  srv.commands.length = 0;
  await P.pasteAll(P.makeCtx({ buyMode: 'always', applyPlan: false, placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300,
    commandDelay: 1, inventoryTimeout: 500, parkWait: 1, log: () => {}, confirm: () => true }));
  const again = srv.roomItems.filter((o) => o.x != null).map((o) => [o.sprite, o.x, o.y, o.z]).sort((a, b) => a[1] - b[1]);
  assert.strictEqual(J(again), J([[13, 2, 2, 0], [20, 3, 2, 0], [31, 4, 2, 1.5], [13, 5, 3, 3], [13, 6, 3, 3]]), 'de novo, todos certos');
  assert.strictEqual(J(srv.commands), J([':up', ':up 1.5', ':up 3', ':up']), 'desligou o meu :up 2 antes dos mobis do chão');
  await sleep(20);
  assert.strictEqual(srv.upMode, 'off');

  // o script achava que estava ligado, mas estava desligado: o :up liga o modo de teste e ele desliga de novo
  api.state.up.mode = 'on'; api.state.up.z = 5;
  srv.upMode = 'off';
  srv.commands.length = 0;
  const hsUp = P.makeCtx({ commandDelay: 1, log: () => {} });
  api.state.sticky = { z: null, clickOnly: null, placeKeeps: false, commands: 0, placeZ: undefined, touched: false };
  await api.paste.placeHeight(null, hsUp);
  assert.strictEqual(J(srv.commands), J([':up', ':up']), 'modo de teste desligado na hora');
  assert.strictEqual(J([srv.upMode, api.state.up.mode]), J(['off', 'off']));

  // aprender sozinho: depois de ":up 2", o próximo mobi seu colocado nasce em z=2 → é o modo do Habblet
  api.state.heightMacro = { steps: [], mode: 'rel', decimal: '.', command: ':up {altura}', clicks: 1 };
  const learning = P.learnHeight(5000);
  ws.send(packet(1314, (w) => w.str(':up 2').int(0)).slice().buffer);
  await sleep(20);
  send(packet(1534, (w) => { floorItem(w, { id: 77, sprite: 13, x: 7, y: 7, z: 2, rot: 0, owner: 1, state: '0' }); w.str('eu'); }));
  const m = await learning;
  assert.strictEqual(J([m.placeMode, m.command, m.offCommand, m.mode, !!m.placeRel]), J([true, ':up {altura}', ':up', 'abs', false]));

  console.log('OK: :up do Habblet (altura dos próximos mobis colocados) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
