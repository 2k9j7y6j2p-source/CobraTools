'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const pkg = JSON.parse(read('package.json'));
const version = pkg.cobraToolVersion;
assert.match(version, /^\d+\.\d+\.\d+\.\d+$/);
assert.equal(pkg.version, version.split('.').slice(0,3).join('.'));
const portal = read('index.html');
const current = read('Cobra-Tool.user.js');
const upgrade = read('copiador-de-quarto.user.js');
assert.ok(require('./sync-portal.cjs')(current) === upgrade, 'O atualizador diverge da distribuição');
for (const src of [current, upgrade]) {
  assert.equal(src.match(/^\/\/ @version +([\d.]+)$/m)?.[1], version);
  assert.equal(src.match(/\bconst VERSION\s*=\s*['"]([\d.]+)['"]/ )?.[1], version);
}
assert.equal(portal.match(/<h3>Instalar ou atualizar<\/h3>\s*<p>Versão ([\d.]+)/)?.[1], version);
assert.ok(portal.includes('<span id="portal-build">Versão do portal: '+version+'</span>'));
const url='https://2k9j7y6j2p-source.github.io/CobraTools/copiador-de-quarto.user.js';
for(const key of ['updateURL','downloadURL']){
  assert.equal(upgrade.match(new RegExp('@'+key+' +([^\\s]+)'))?.[1],url);
}
const lock=JSON.parse(read('package-lock.json'));
for(const v of [lock.version,lock.packages[''].version])assert.equal(v,pkg.version);
// A geração de quartos e os clientes anteriores têm um ciclo de versão separado.
const legacy = read('legacy/copiador-de-quarto.user.js').match(/@version\s+([\d.]+)/)?.[1];
assert.ok(legacy);
for(const file of ['cobra-architect.user.js','architect.html']){
  assert.equal(read(file).match(/@version\s+([\d.]+)/)?.[1],legacy,file);
}
if(fs.existsSync(path.join(root,'scripts/sync-gerador.js'))){
  assert.equal(JSON.parse(read('cobra-tool/fontes/manifest.json')).version,version);
  assert.equal(JSON.parse(read('manifest.json')).version,legacy);
  for(const file of ['gerador/pagina.modelo.html','gerador/saida/gerador-de-quartos.html']){
    assert(read(file).includes('content="Cobra Architect '+legacy+'"'),file);
  }
  assert(read('desktop/CobraTools.Desktop.csproj').includes('<Version>'+legacy+'</Version>'));
  assert(read('desktop/mac/Info.plist').includes('CFBundleShortVersionString</key><string>'+legacy+'</string>'));
}
console.log('Portal e instaladores sincronizados em '+version+' | Architect e desktop '+legacy);
