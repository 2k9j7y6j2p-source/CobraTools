// Mobis invisíveis: o .nitro dos mobis da lista chega ao jogo com as imagens transparentes (mesmo tamanho),
// o resto do pacote igual; os outros mobis passam sem mexer.
const fs = require('fs');
const vm = require('vm');
const zlib = require('zlib');
const assert = require('assert');
const { furnidata } = require('./fake-packets.js');

const code = fs.readFileSync(process.argv[2], 'utf8');

function png(w, h, extra) {
  const b = Buffer.alloc(24 + extra.length);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).copy(b, 0);
  b.write('IHDR', 12);
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  Buffer.from(extra).copy(b, 24);
  return b;
}
function bundle(files) {
  const parts = [Buffer.from([0, files.length])];
  for (const [name, data] of files) {
    const nb = Buffer.from(name);
    const z = zlib.deflateSync(data);
    const hd = Buffer.alloc(2 + nb.length + 4);
    hd.writeUInt16BE(nb.length, 0);
    nb.copy(hd, 2);
    hd.writeUInt32BE(z.length, 2 + nb.length);
    parts.push(hd, z);
  }
  return Buffer.concat(parts);
}
function unbundle(buf) {
  const b = Buffer.from(buf);
  let p = 0;
  const n = b.readUInt16BE(p); p += 2;
  const out = {};
  for (let i = 0; i < n; i++) {
    const ln = b.readUInt16BE(p); p += 2;
    const name = b.subarray(p, p + ln).toString(); p += ln;
    const fl = b.readUInt32BE(p); p += 4;
    out[name] = zlib.inflateSync(b.subarray(p, p + fl)); p += fl;
  }
  return out;
}

(async () => {
  const json = JSON.stringify({ name: 'Habblet_Ps_brisa', visualizations: [] });
  const original = bundle([['Habblet_Ps_brisa.json', Buffer.from(json)], ['Habblet_Ps_brisa.png', png(10, 20, 'ORIGINAL')]]);
  const other = bundle([['outro.png', png(4, 4, 'OUTRO')]]);
  const asked = [];
  const mem = new Map();
  class OffscreenCanvas {
    constructor(w, h) { this.w = w; this.h = h; }
    getContext() { return {}; }
    async convertToBlob() { return new Blob([png(this.w, this.h, 'TRANSPARENTE')]); }
  }
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Response, Promise, setTimeout, clearTimeout, URL,
    DecompressionStream, CompressionStream, OffscreenCanvas, MessageEvent, DataView, Uint8Array,
    WebSocket: class extends EventTarget {}, XMLHttpRequest: class { open() {} }, location: { host: 'www.habblet.city' },
    fetch: async (url) => {
      asked.push(String(url));
      if (/brisa\.nitro/i.test(url)) return new Response(original, { headers: { 'Content-Type': 'application/octet-stream' } });
      if (/outro\.nitro/.test(url)) return new Response(other, { headers: { 'Content-Type': 'application/octet-stream' } });
      return new Response(JSON.stringify(furnidata));
    },
    localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);

  // o da lista: imagem trocada por uma transparente do mesmo tamanho, json igual, cabeçalho igual
  const res = await ctx.fetch('https://images.habblet.city/habblet-asset-bundles/libraries/furniture/Habblet_Ps_brisa.nitro');
  assert.strictEqual(res.headers.get('Content-Type'), 'application/octet-stream');
  const files = unbundle(await res.arrayBuffer());
  assert.deepStrictEqual(Object.keys(files), ['Habblet_Ps_brisa.json', 'Habblet_Ps_brisa.png']);
  assert.strictEqual(files['Habblet_Ps_brisa.json'].toString(), json, 'json igual');
  assert.strictEqual(files['Habblet_Ps_brisa.png'].readUInt32BE(16), 10, 'mesma largura');
  assert.strictEqual(files['Habblet_Ps_brisa.png'].readUInt32BE(20), 20, 'mesma altura');
  assert.ok(files['Habblet_Ps_brisa.png'].includes('TRANSPARENTE'), 'imagem trocada');
  assert.ok(!files['Habblet_Ps_brisa.png'].includes('ORIGINAL'));

  // o nome que a usuária escreveu (Sp_Brisa) também conta, sem diferenciar maiúsculas
  const res2 = await ctx.fetch('https://hotel/furniture/HABBLET_SP_BRISA.nitro?v=2');
  assert.ok(unbundle(await res2.arrayBuffer())['Habblet_Ps_brisa.png'].includes('TRANSPARENTE'));

  // outro mobi passa sem mexer
  const res3 = await ctx.fetch('https://hotel/furniture/outro.nitro');
  assert.ok(Buffer.from(await res3.arrayBuffer()).equals(other), 'outro mobi igual');

  // dá para tirar da lista
  const api = ctx.__roomCopier;
  assert.ok(api.invisiveis.list().includes('habblet_ps_brisa'));
  api.invisiveis.remove('Habblet_Ps_brisa');
  const res4 = await ctx.fetch('https://hotel/furniture/Habblet_Ps_brisa.nitro');
  assert.ok(Buffer.from(await res4.arrayBuffer()).equals(original), 'fora da lista: igual ao original');
  assert.ok(JSON.parse(mem.get('copiadorDeQuarto.invisiveis.v1')).indexOf('habblet_ps_brisa') < 0, 'lista salva');

  console.log('OK: mobis invisíveis passaram.');
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });
