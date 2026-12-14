// Colar com o :state do Habblet: o comando fica ligado no estado da cópia enquanto entram os mobis desse estado
// (um comando por estado), em vez de usar cada mobi várias vezes. Sem :state no hotel, volta para o Usar.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet, fakeServer } = require('./fake-packets.js');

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
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  send(packet(2725, (w) => w.int(1).str('Cobra')));
  const enter = () => send(packet(2031, (w) => w.str('model_custom').int(999)), room.heightmap, packet(1778, (w) => w.int(0).int(0)), packet(1369, (w) => w.int(0).int(0)));
  enter();
  const srv = fakeServer(ws);
  srv.roomId = 999;
  const opts = { buyMode: 'never', applyPlan: false, placeDelay: 1, placeTimeout: 300, commandDelay: 1, inventoryTimeout: 500, parkWait: 1, useDelay: 1, confirm: () => true };
  const lamp = (x, y, state) => ({ name: 'Luminária', classname: 'lamp_basic', spriteId: 31, x, y, z: 0, rot: 0, state });
  const chair = (x, y) => ({ name: 'Cadeira', classname: 'chair_plasto', spriteId: 13, x, y, z: 0, rot: 0, state: '0' });
  let nextInv = 400;
  const inv = (sprite, state = '0') => ({ id: nextInv++, type: 'S', sprite, state });
  const run = async (floor, items) => {
    P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor, wall: [] }));
    srv.roomItems = []; srv.uses = []; srv.inventory = items; srv.stateCommands = [];
    enter();
    const logs = [];
    await P.pasteAll(P.makeCtx({ ...opts, log: (m) => logs.push(m) }));
    await sleep(1100); // o :state do fim vai depois da pausa do anti-flood
    return logs;
  };
  const stateAt = (x, y) => (srv.roomItems.find((o) => o.x === x && o.y === y) || {}).state;

  // 1) hotel com :state: as luminárias entram no estado certo, sem usar nenhuma; um comando por estado
  srv.habbletState = true;
  let logs = await run(
    [lamp(2, 2, '2'), chair(3, 2), lamp(4, 2, '1'), lamp(6, 2, '2'), chair(5, 2), lamp(2, 4, '2'), lamp(4, 4, '1')],
    [inv(31), inv(13), inv(31), inv(31), inv(13), inv(31), inv(31)]);
  assert.deepStrictEqual([stateAt(2, 2), stateAt(4, 2), stateAt(6, 2), stateAt(2, 4), stateAt(4, 4)], ['2', '1', '2', '2', '1'], 'estados da cópia: ' + J(srv.roomItems));
  assert.deepStrictEqual([stateAt(3, 2), stateAt(5, 2)], ['0', '0'], 'as cadeiras ficam no 0');
  assert.strictEqual(srv.uses.length, 0, 'não usou nenhum mobi: ' + J(srv.uses));
  assert.strictEqual(srv.stateCommands.length, 3, 'um :state por estado e um para desligar: ' + J(srv.stateCommands));
  assert.strictEqual(srv.stateCommands[srv.stateCommands.length - 1], ':state', 'desliga no fim');
  assert.strictEqual(srv.buildState, null, 'o :state ficou desligado no jogo');
  assert.ok(logs.some((l) => /funciona/.test(l)), J(logs));
  assert.ok(logs.some((l) => /Comandos de estado \(:state\) enviados: 3/.test(l)), J(logs));

  // 2) o item do inventário já está no estado da cópia: nem manda :state
  logs = await run([lamp(2, 2, '2')], [inv(31, '2')]);
  assert.strictEqual(stateAt(2, 2), '2');
  assert.deepStrictEqual(srv.stateCommands, [], 'sem :state: ' + J(srv.stateCommands));

  // 3) :state ligado antes (pelo Ajudante, por exemplo) e a cópia não precisa: desliga antes da cadeira entrar
  srv.habbletState = true;
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor: [lamp(2, 2, '3'), chair(4, 2)], wall: [] }));
  srv.roomItems = []; srv.uses = []; srv.inventory = [inv(31), inv(13)]; srv.stateCommands = [];
  enter();
  await P.pasteAll(P.makeCtx({ ...opts, log: () => {} }));
  await sleep(1100);
  assert.strictEqual(stateAt(2, 2), '3');
  assert.strictEqual(stateAt(4, 2), '0', 'a cadeira não pegou o estado da luminária: ' + J(srv.roomItems));
  assert.strictEqual(srv.buildState, null);

  // 4) hotel sem :state: o mobi não muda, então desligo e volto para o Usar (como antes)
  srv.habbletState = false;
  logs = await run([lamp(2, 2, '2'), chair(4, 2), lamp(6, 2, '2')], [inv(31), inv(13), inv(31)]);
  assert.strictEqual(stateAt(2, 2), '2', 'o Usar acertou: ' + J(srv.roomItems));
  assert.strictEqual(stateAt(6, 2), '2');
  assert.strictEqual(srv.uses.length, 4, 'usou 2 vezes cada luminária: ' + J(srv.uses));
  assert.deepStrictEqual(srv.stateCommands, [':state 2', ':state'], 'tentou uma vez só: ' + J(srv.stateCommands));
  assert.ok(logs.some((l) => /não mudou o estado/.test(l)), J(logs));

  // 5) opção "Acertar o estado" desligada: nada de :state
  srv.habbletState = true;
  P.setCopy(P.normalizeCopy({ room: { id: 1, heightmap: null }, floor: [lamp(2, 2, '2')], wall: [] }));
  srv.roomItems = []; srv.uses = []; srv.inventory = [inv(31)]; srv.stateCommands = [];
  enter();
  await P.pasteAll(P.makeCtx({ ...opts, matchStates: false, log: () => {} }));
  await sleep(50);
  assert.deepStrictEqual(srv.stateCommands, []);

  console.log('OK: :state ligado na colagem (um comando por estado) passou.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
