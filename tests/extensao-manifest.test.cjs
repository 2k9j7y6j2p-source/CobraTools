// A extensão precisa entrar antes de o jogo abrir o WebSocket. Pela tag <script> ela chegava depois e não lia nada.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const m=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
assert.equal(m.content_scripts.length,2);
const [c,ponte]=m.content_scripts;
assert.deepEqual(c.js,['copiador-de-quarto.user.js']);
assert.equal(c.world,'MAIN');
assert.equal(c.run_at,'document_start');
assert(Number(m.minimum_chrome_version)>=111); // "world": "MAIN" só existe a partir do 111
// A ponte roda fora da página (mundo isolado): só ela fala com o background.js, que busca a lista de VIP.
assert.deepEqual(ponte.js,['loader.js']);
assert.equal(ponte.world,undefined);
assert.equal(ponte.run_at,'document_start');
assert.deepEqual(m.permissions,['storage']);
assert.equal(m.host_permissions,undefined); // nenhuma permissão nova na loja
const zip=fs.readFileSync(path.join(root,'.github/workflows/chrome-package.yml'),'utf8').match(/^\s*zip .*$/m)[0];
for(const f of [...c.js,...ponte.js,m.background.service_worker,m.action.default_popup,'popup.js','manifest.json']){
  assert(fs.existsSync(path.join(root,f)),f);
  assert(zip.includes(' '+f),'fora do ZIP: '+f);
}
console.log('Extensão: entra antes do jogo e o ZIP está completo.');
