'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const gzip = require('node:util').promisify(require('node:zlib').gzip);
const routes = new Map([
  ...['menu','ajudante','wired','autoclick','pecas','ia','mobis','montar'].map(id=>['/assets/'+id+'.webp', ['assets/'+id+'.webp','image/webp']]),
  ['/assets/wired-157.png', ['assets/wired-157.png', 'image/png']],
  ['/assets/cidade-architect.webp', ['assets/cidade-architect.webp', 'image/webp']],
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/architect.html', ['architect.html', 'text/html; charset=utf-8']],
  ['/cobra-architect.user.js', ['cobra-architect.user.js', 'application/javascript; charset=utf-8']],
  ['/Cobra-Tool.user.js', ['Cobra-Tool.user.js', 'application/javascript; charset=utf-8']],
  ['/copiador-de-quarto.user.js', ['copiador-de-quarto.user.js', 'application/javascript; charset=utf-8']],
  ['/copiador-claude.user.js', ['copiador-claude.user.js', 'application/javascript; charset=utf-8']]
]);
// Cada arquivo fica pronto na memória (puro e compactado) e só é lido de novo se mudar no disco.
const prontos = new Map();
async function carregar(nome) {
  const arquivo = path.join(__dirname, nome);
  const { mtimeMs, size } = await fs.stat(arquivo);
  const guardado = prontos.get(nome);
  if (guardado && guardado.mtimeMs === mtimeMs && guardado.size === size) return guardado.dados;
  const dados = fs.readFile(arquivo).then(async body => ({
    body, gz: await gzip(body, { level: 9 }), etag: crypto.createHash('sha1').update(body).digest('base64url')
  }));
  prontos.set(nome, { mtimeMs, size, dados });
  dados.catch(() => prontos.delete(nome));
  return dados;
}
const aceitaGzip = req => /(?:^|,)\s*gzip\s*(?:;\s*q=(?!0(?:\.0*)?\s*(?:,|$))[\d.]+\s*)?(?:,|$)/i.test(req.headers['accept-encoding'] || '');
const port = Number(process.env.PORT || 80);
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-cache');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end();
  }
  let pathname;
  try { pathname = new URL(req.url, 'http://localhost').pathname; }
  catch { res.writeHead(400); return res.end(); }
  if (pathname === '/health') {
    res.writeHead(200, {'Content-Type': 'text/plain; charset=utf-8'});
    return res.end(req.method === 'HEAD' ? undefined : 'OK');
  }
  const route = routes.get(pathname);
  if (!route) { res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}); return res.end('Página não encontrada'); }
  try {
    const dados = await carregar(route[0]);
    const compacto = aceitaGzip(req);
    const body = compacto ? dados.gz : dados.body;
    const etag = '"' + dados.etag + (compacto ? '-gz' : '') + '"';
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('ETag', etag);
    const conhecidos = String(req.headers['if-none-match'] || '').split(',').map(v => v.trim().replace(/^W\//, ''));
    if (conhecidos.includes(etag)) { res.writeHead(304); return res.end(); }
    res.writeHead(200, {'Content-Type': route[1], 'Content-Length': body.length, ...(compacto ? {'Content-Encoding': 'gzip'} : {})});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (err) {
    res.writeHead(err.code === 'ENOENT' ? 404 : 500);
    res.end('Arquivo indisponível');
  }
});
server.listen(port, '0.0.0.0', () => console.log('CobraTools Portal ativo na porta ' + port));
