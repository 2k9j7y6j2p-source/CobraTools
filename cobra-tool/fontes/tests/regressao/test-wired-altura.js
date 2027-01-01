// Colar pilhas de wired copiadas: cada mobi vai na altura exata da cópia (:up do Habblet), como a munição em cima
// do piso verde, e não onde ele cairia sozinho.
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
  const mem = new Map();
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true,
    location: { host: 'www.habblet.city' },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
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
  api.ingestFurnidata(JSON.stringify({ roomitemtypes: { furnitype: [
    { id: 7001, classname: 'wf_trg_says_something', name: 'ATIVADOR WIRED: Diz Algo', xdim: 1, ydim: 1 },
    { id: 7002, classname: 'wf_act_teleport_to', name: 'EFEITO WIRED: Teleportar', xdim: 1, ydim: 1 }] } }), 'wired.json');
  srv.inventory = [{ id: 990, type: 'S', sprite: 13, state: '0' }, { id: 991, type: 'S', sprite: 20, state: '' },
    { id: 992, type: 'S', sprite: 7002, state: '0' }, { id: 993, type: 'S', sprite: 7001, state: '0' }];
  const W = api.paste.floorObserve.wired;
  // a mesa no chão e a cadeira em cima dela, em 1.5 (a cadeira cairia em 1, em cima da mesa)
  await W.paste({ id: 'pers:z', name: 'altura', anchor: { x: 0, y: 0 }, w: 1, h: 1, pilhas: 0, varNames: {}, items: [
    { sid: 6000, classname: 'table_plasto_square', spriteId: 20, name: 'Mesa', dx: 0, dy: 0, rz: 0, rot: 0, state: '', def: null },
    { sid: 6001, classname: 'chair_plasto', spriteId: 13, name: 'Cadeira', dx: 0, dy: 0, rz: 1.5, rot: 0, state: '0', def: null },
    // pilha de wired: o efeito em cima do ativador (alturas da cópia diferentes do que o hotel dá: vão sem :up)
    { sid: 6003, classname: 'wf_act_teleport_to', spriteId: 7002, name: 'Teleportar', dx: 2, dy: 0, rz: 0.5, rot: 0, state: '0', def: null },
    { sid: 6002, classname: 'wf_trg_says_something', spriteId: 7001, name: 'Diz Algo', dx: 2, dy: 0, rz: 0, rot: 0, state: '0', def: null }] }, { x: 3, y: 4 });
  const cad = srv.roomItems.find((o) => o.sprite === 13 && o.x === 3 && o.y === 4);
  if (!(cad && Math.abs(cad.z - 1.5) < 0.01)) console.log(api.state.log.slice(-12).join('\n'));
  assert.ok(cad && Math.abs(cad.z - 1.5) < 0.01, 'a cadeira ficou em 1.5, como na cópia: ' + (cad && cad.z));
  assert.ok(srv.commands.includes(':up 1.5'), 'mandou o :up da altura: ' + JSON.stringify(srv.commands));
  const trg = srv.roomItems.find((o) => o.sprite === 7001 && o.x === 5), act = srv.roomItems.find((o) => o.sprite === 7002 && o.x === 5);
  assert.ok(trg && act && trg.z < act.z, 'a pilha de wired ficou na ordem da cópia (ativador embaixo): ' + JSON.stringify([trg && trg.z, act && act.z]));
  assert.ok(!srv.commands.includes(':up 0.5'), 'nenhum :up para os wired (o efeito estava em 0.5 na cópia): ' + JSON.stringify(srv.commands));
  assert.ok(!api.state.log.some((l) => /Teleportar.*está em/.test(l)), 'não reclama da altura dos wired');
  console.log('OK: colar wired põe os mobis ligados na altura exata (:up) e empilha os wired sem :up, na ordem da cópia.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
