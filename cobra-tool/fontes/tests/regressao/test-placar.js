// Placar do Habblet (stuffdata 6 com nome, colunas de variável e pontos em 8 bytes) não pode travar a lista de mobis.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { room, furnidata, packet } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget { constructor(url) { super(); this.url = url; this.readyState = 1; } send() {} }

(async () => {
  const ctx = { console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const api = ctx.__roomCopier;
  await ctx.fetch('https://hotel/gamedata/FurnitureData.json');
  await sleep(10);
  const ws = new ctx.WebSocket('wss://hotel');
  const send = (...pk) => { for (const p of pk) ws.dispatchEvent(new MessageEvent('message', { data: p.slice().buffer })); };
  const base = (w, id, x) => w.int(id).int(13).int(x).int(1).int(2).str('4.15').str('0.65').int(0);
  send(packet(2031, (w) => w.str('model_custom').int(42)), room.heightmap, packet(1778, (w) => {
    w.int(1).int(1).str('dono').int(3);
    base(w, 1, 1).int(0).str('0').int(-1).int(0).int(1);
    // placar: estado, nome, tipo, coluna usuários, coluna pontos, tipo da variável, limpeza, 1 linha (pontos long + 1 nome)
    base(w, 2, 2).int(6).str('1').str('Maior Tempo no Quarto').int(999).str('Usuários').str('Tempo').int(0).int(2).int(1).int(0).int(12345).int(1).str('fulano')
      .int(-1).int(0).int(1);
    base(w, 3, 3).int(0).str('1').int(-1).int(0).int(1);
  }), packet(1369, (w) => w.int(0).int(0)));
  await sleep(20);
  assert.strictEqual(api.state.floor.size, 3, 'os 3 mobis entram, inclusive o placar');
  const p = api.state.floor.get(2);
  assert.strictEqual(p.stuff.name, 'Maior Tempo no Quarto');
  assert.strictEqual(p.stuff.scores[0].score, 12345);
  console.log('ok: placar do Habblet lido sem travar a lista');
})().catch((e) => { console.error(e); process.exit(1); });
