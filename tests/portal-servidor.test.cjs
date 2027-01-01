'use strict';
// Servidor do portal (index.js): conteúdo igual ao arquivo, compactado quando dá, 304 quando nada mudou.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const raiz = path.join(__dirname, '..'), porta = 20000 + process.pid % 20000;
const pede = (rota, headers = {}, method = 'GET') => new Promise((ok, erro) => http.request({ port: porta, host: '127.0.0.1', path: rota, method, headers }, (r) => {
  const p = []; r.on('data', (d) => p.push(d)); r.on('end', () => ok({ status: r.statusCode, h: r.headers, body: Buffer.concat(p) }));
}).on('error', erro).end());
(async () => {
  const srv = spawn(process.execPath, [path.join(raiz, 'index.js')], { env: { ...process.env, PORT: String(porta) }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    await new Promise((ok, erro) => { srv.stdout.once('data', ok); srv.once('exit', () => erro(Error('servidor não abriu'))); });
    for (const [rota, arq] of [['/', 'index.html'], ['/Cobra-Tool.user.js', 'Cobra-Tool.user.js'], ['/architect.html', 'architect.html'], ['/copiador-de-quarto.user.js', 'copiador-de-quarto.user.js'], ['/cobra-architect.user.js', 'cobra-architect.user.js'], ['/copiador-claude.user.js', 'copiador-claude.user.js']]) {
      const original = fs.readFileSync(path.join(raiz, arq));
      const puro = await pede(rota + '?check=1', { 'Accept-Encoding': 'identity' });
      assert.equal(puro.status, 200); assert.ok(puro.body.equals(original), rota); assert.equal(puro.h['content-encoding'], undefined);
      assert.equal(Number(puro.h['content-length']), original.length);
      const gz = await pede(rota, { 'Accept-Encoding': 'gzip, br' });
      assert.equal(gz.h['content-encoding'], 'gzip'); assert.ok(zlib.gunzipSync(gz.body).equals(original)); assert.ok(gz.body.length < original.length / 2);
      assert.equal(gz.h['x-content-type-options'], 'nosniff'); assert.equal(gz.h['cache-control'], 'no-cache'); assert.match(gz.h.vary, /accept-encoding/i);
      const nada = await pede(rota, { 'Accept-Encoding': 'gzip', 'If-None-Match': gz.h.etag });
      assert.equal(nada.status, 304); assert.equal(nada.body.length, 0);
      const head = await pede(rota, { 'Accept-Encoding': 'identity' }, 'HEAD');
      assert.equal(head.status, 200); assert.equal(head.body.length, 0); assert.equal(Number(head.h['content-length']), original.length);
      assert.equal((await pede(rota, { 'Accept-Encoding': 'gzip;q=0' })).h['content-encoding'], undefined);
    }
    assert.equal((await pede('/health')).body.toString(), 'OK');
    assert.equal((await pede('/vip-users.json')).status, 404);
    assert.equal((await pede('/..%2fpackage.json')).status, 404);
    assert.equal((await pede('/', {}, 'POST')).status, 405);
    console.log('Portal: conteúdo idêntico, gzip, 304, HEAD e rotas bloqueadas OK.');
  } finally { srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
