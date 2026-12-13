'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
try {
  const script = read('copiador-de-quarto.user.js');
  const portal = read('index.html');
  const metadata = script.match(/^\s*\/\/\s*@version\s+(\d+\.\d+\.\d+)\s*$/m)?.[1];
  const runtime = script.match(/\bconst VERSION\s*=\s*['"](\d+\.\d+\.\d+)['"]/ )?.[1];
  const advertised = portal.match(/<h3>Instalar ou atualizar<\/h3>\s*<p>Versão (\d+\.\d+\.\d+)/)?.[1];
  if (!metadata || !runtime || !advertised || metadata !== runtime || metadata !== advertised) {
    throw new Error('Versões divergentes ou ausentes: userscript=' + (metadata || '?') + ', runtime=' + (runtime || '?') + ', portal=' + (advertised || '?'));
  }
  console.log('Versão sincronizada: ' + metadata);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
