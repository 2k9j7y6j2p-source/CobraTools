'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const routes = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/copiador-de-quarto.user.js', ['copiador-de-quarto.user.js', 'application/javascript; charset=utf-8']],
  ['/copiador-claude.user.js', ['copiador-claude.user.js', 'application/javascript; charset=utf-8']]
]);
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
    let body = await fs.readFile(path.join(__dirname, route[0]));
    if (route[0] === 'index.html') {
      const digest = createHash('sha256').update(body).digest('hex');
      const marker = '<meta name="cobratools-html-sha256" content="' + digest + '">';
      body = Buffer.from(body.toString('utf8').replace('</head>', marker + '\n</head>'), 'utf8');
    }
    res.writeHead(200, {'Content-Type': route[1], 'Content-Length': body.length});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (err) {
    res.writeHead(err.code === 'ENOENT' ? 404 : 500);
    res.end('Arquivo indisponível');
  }
});
server.listen(port, '0.0.0.0', () => console.log('CobraTools Portal ativo na porta ' + port));
