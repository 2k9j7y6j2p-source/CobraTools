// Montando o quarto: o chat do quarto fica bloqueado (para não ser mutado); os comandos do script e o console passam.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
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
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('eu')));

  send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  const srv = fakeServer(ws);
  srv.roomId = 999;
  srv.stickyMode = 'place';
  srv.habbletUp = true;

  // o jogo mandando: chat, grito, sussurro e uma mensagem privada (console, header 3567)
  const game = (header, text) => ws.send(packet(header, (w) => (header === 3567 ? w.int(42).str(text) : w.str(text).int(0))).slice().buffer);
  const sent = () => srv.packets.map((p) => p.header);

  assert.strictEqual(P.chatBlocked(), false, 'sem montar: chat livre');
  game(1314, 'oi antes');
  assert.ok(sent().includes(1314), 'antes de montar o chat vai');

  // montando (uma construção: a tarefa fica marcada como na aba Colar)
  const b = { id: 1, name: 'teste', w: 3, h: 1, items: [0, 1, 2].map((dx) => ({ name: 'Cadeira de Plástico', classname: 'chair_plasto', spriteId: 13, dx, dy: 0, rz: dx, rot: 0, state: '0', height: 1 })) };
  srv.packets.length = 0;
  srv.commands.length = 0;
  for (let i = 0; i < 3; i++) srv.inventory.push({ id: 8000 + i, type: 'S', sprite: 13, state: '0' });
  const job = P.floorObserve.builds.job('place', b, { anchors: [{ x: 1, y: 6 }], ctx: { placeDelay: 30, commandDelay: 1, placeTimeout: 300, inventoryTimeout: 500 } });
  await sleep(15);
  assert.strictEqual(P.chatBlocked(), true, 'montando: chat bloqueado');
  game(1314, 'oi durante');
  game(2085, 'GRITO');
  game(1543, 'psiu');
  game(3567, 'mensagem no console');
  await job;
  const during = srv.packets.filter((p) => [1314, 2085, 1543].includes(p.header)).map((p) => new TextDecoder().decode(p.body.slice(2, 2 + new DataView(p.body.buffer, p.body.byteOffset).getUint16(0))));
  assert.ok(during.every((t) => t.startsWith(':up')), 'só os comandos do script foram para o chat: ' + JSON.stringify(during));
  assert.ok(during.length >= 2, 'o :up do script passou');
  assert.ok(sent().includes(3567), 'o console continua funcionando');

  // logo depois de terminar ainda segura um pouco; depois libera
  assert.strictEqual(P.chatBlocked(), true, 'ainda segura logo depois do fim');
  await sleep(3100);
  assert.strictEqual(P.chatBlocked(), false, 'liberado depois');
  srv.packets.length = 0;
  game(1314, 'oi depois');
  assert.ok(sent().includes(1314), 'depois de montar o chat volta');

  // dá para desligar o bloqueio
  P.setChatBlock(false);
  assert.strictEqual(mem.get('copiadorDeQuarto.bloquearChat.v1'), 'false');

  console.log('OK: chat do quarto bloqueado enquanto monta passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
