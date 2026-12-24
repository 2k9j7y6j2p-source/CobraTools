const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { packet, floorItem } = require('./fake-packets.js');

// Quarto montado com pisos de mobi (como no Habblet): o chão sem mobi ou só com "Sombra" não aparece no jogo
// e vai como x no código do floor. Quarto normal não muda. E a lista de mobis do Habblet (habblet_furni.json) é lida.
const code = fs.readFileSync(process.argv[2], 'utf8');
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; this.binaryType = 'arraybuffer'; }
  send() {}
}
const habbletFurni = { roomitemtypes: { furnitype: [
  { id: 1, classname: 'tile_walk_magic', name: 'Lajota Andável 1x1', xdim: 1, ydim: 1 },
  { id: 2, classname: 'tile_walk_magic2', name: 'Lajota Andável 2x2', xdim: 2, ydim: 2 },
  { id: 3, classname: 'square_shadow', name: 'Sombra 1x1', xdim: 1, ydim: 1 },
] }, wallitemtypes: { furnitype: [] } };
const mem = new Map([['copiadorDeQuarto.atrasoMobis.v2', '0']]);
const localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const ctx = {
  console: { ...console, warn: () => {}, info: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
  WebSocket: FakeWS, localStorage, fetch: async () => new Response(JSON.stringify(habbletFurni)), XMLHttpRequest: class { open() {} },
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const R = ctx.__roomCopier;
  const O = R.paste.floorObserve;
  await ctx.fetch('https://images.habblet.city/habblet-asset-bundles/gamedata/habblet_furni.json?v=3364');
  await sleep(20);
  assert.strictEqual(R.state.furni.floor.size, 3, 'lista de mobis do Habblet lida');

  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  const rows = ['xxxxxx', 'x00000', '000000', 'x00000', 'x00000'];
  const enter = (id, furni) => send(packet(2031, (w) => w.str('model_custom').int(id)), packet(1301, (w) => w.bool(true).int(-1).str(rows.join('\r') + '\r')),
    packet(2753, (w) => { w.int(6).int(30); rows.forEach((r) => [...r].forEach((c) => w.short(c === 'x' ? 16191 : 0))); }),
    packet(1778, (w) => { w.int(1).int(2).str('dono').int(furni.length); furni.forEach((f, i) => floorItem(w, { id: 100 + i, rot: 0, owner: 2, state: '0', height: 0.001, ...f })); }),
    packet(1369, (w) => w.int(0).int(0)));

  // montado: lajotas 2x2 cobrindo quase tudo; (5,1) sem mobi; (5,2) só sombra; (2,3) lajota 1x1 + sombra (coberto)
  const furni = [
    { sprite: 2, x: 1, y: 1, z: 0 }, { sprite: 2, x: 3, y: 1, z: 0 }, { sprite: 2, x: 1, y: 3, z: 0 }, { sprite: 2, x: 3, y: 3, z: 0 },
    { sprite: 1, x: 0, y: 2, z: 0 }, { sprite: 3, x: 5, y: 2, z: -0.1 }, { sprite: 3, x: 5, y: 2, z: -0.2 }, { sprite: 1, x: 5, y: 3, z: 0 }, { sprite: 1, x: 5, y: 4, z: 0 },
    { sprite: 3, x: 2, y: 3, z: -0.1 },
  ];
  enter(1, furni);
  const cs = O.coverStats();
  assert.strictEqual(JSON.stringify([cs.tiles, cs.bare, cs.shadow, cs.built]), JSON.stringify([21, 1, 1, true]));
  assert.strictEqual(O.planForImport(), ['xxxxxx', 'x0000x', '00000x', 'x00000', 'x00000'].join('\n'), 'sem mobi e só sombra → x');
  // a cópia do quarto (colar) leva o código da aba Piso (pedido dela, 3.0.11): com os x do chão que não aparece
  const copy = R.paste.saveCurrentRoom();
  assert.ok(R.paste.samePlan(copy.room.heightmap, O.planForImport().split('\n').join('\r')), 'a cópia leva o floor da aba Piso: ' + copy.room.heightmap);
  assert.strictEqual(copy.room.floorExact, true);
  assert.strictEqual(O.exactFloor(), rows.join('\n'), 'botão copiar floor do quarto');
  // cópia antiga (com o floor exato do hotel): na colagem ela ganha o código da aba Piso, feito com os mobis da cópia
  const velha = JSON.parse(JSON.stringify(copy));
  velha.room.heightmap = rows.join('\r');
  velha.room.pisoCode = false;
  R.paste.pisoNaCopia(velha);
  assert.ok(R.paste.samePlan(velha.room.heightmap, O.planForImport().split('\n').join('\r')), 'cópia antiga ganha o floor da aba Piso: ' + velha.room.heightmap);
  // botão "manter como chão"
  O.setHideBare(false);
  assert.strictEqual(O.planForImport(), rows.join('\n'));
  O.setHideBare(true);

  // quarto normal (poucos mobis): nada muda
  enter(2, [{ sprite: 1, x: 2, y: 2, z: 0 }]);
  assert.strictEqual(O.coverStats().built, false);
  assert.strictEqual(O.planForImport(), rows.join('\n'), 'quarto normal: o chão continua');

  console.log('OK: quarto montado com pisos de mobi passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
