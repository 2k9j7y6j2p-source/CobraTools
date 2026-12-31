// Colagem pela configuração padrão da interface: nenhum :up por mobi.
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
  const input = code.match(/<input[^>]*data-o="useHeight"[^>]*>/)?.[0];
  assert.ok(input, 'a opção de altura continua disponível');
  const adjustHeight = /\bchecked\b/.test(input);
  assert.equal(adjustHeight, false, 'ajuste automático começa desligado');
  assert.match(code, /forceUp: false, \/\/ Na colagem, não forçar :up em todos os mobis/);
  const logs = [];
  await P.pasteAll(P.makeCtx({ adjustHeight, forceUp: false, buyMode: 'always', applyPlan: false,
    placeDelay: 1, purchaseDelay: 1, catalogDelay: 0, placeTimeout: 300, commandDelay: 1,
    inventoryTimeout: 500, parkWait: 1, log: m => logs.push(m), confirm: () => true }));
  const placed = srv.roomItems.filter(o => o.x != null).sort((a,b) => a.x-b.x);
  assert.equal(placed.length, items.length, 'colocou todos os mobis');
  assert.equal(J(placed.map(o => [o.sprite,o.x,o.y])), J(items.map(o => [o.sprite,o.x,o.y])), 'conservou posição e tipo');
  assert.deepEqual(srv.commands.filter(c => /^:up(?:\s|$)/i.test(c)), [], 'nenhum :up enviado antes, durante ou depois dos mobis');
  assert.ok(placed.every(o => o.z === 0), 'sem ajuste, o hotel usa a altura natural do piso');
  console.log('OK: conta comum copia e cola todos os mobis sem enviar :up na configuração padrão.');
})().catch(e => { console.error('FALHOU:', e); process.exitCode = 1; });
