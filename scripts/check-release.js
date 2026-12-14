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
const assert = require('node:assert/strict');
const version = JSON.parse(read('package.json')).version;
for(const file of ['cobra-architect.user.js','architect.html','copiador-de-quarto.user.js']){
  assert.equal(read(file).match(/@version\s+([\d.]+)/)?.[1],version,file);
}
// O pacote do ShardCloud contém apenas os arquivos do portal.
if(fs.existsSync(path.join(root,'scripts/sync-gerador.js'))){
const lock = JSON.parse(read('package-lock.json'));
for(const v of [lock.version,lock.packages[''].version,JSON.parse(read('manifest.json')).version]) assert.equal(v,version);
for(const file of ['gerador/pagina.modelo.html','gerador/saida/gerador-de-quartos.html']){
  assert(read(file).includes('content="Cobra Architect '+version+'"'),file);
}
assert(read('desktop/CobraTools.Desktop.csproj').includes('<Version>'+version+'</Version>'));
assert(read('desktop/mac/Info.plist').includes('CFBundleShortVersionString</key><string>'+version+'</string>'));
}
const url='https://2k9j7y6j2p-source.github.io/copiador-de-quarto/copiador-de-quarto.user.js';
for(const key of ['updateURL','downloadURL']){
  assert.equal(read('copiador-de-quarto.user.js').match(new RegExp('@'+key+' +([^\\s]+)'))?.[1],url);
}
