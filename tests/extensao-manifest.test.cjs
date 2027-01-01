// A extensão precisa entrar antes de o jogo abrir o WebSocket. Pela tag <script> ela chegava depois e não lia nada.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const m=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
assert.equal(m.content_scripts.length,2);
const [c,ponte]=m.content_scripts;
assert.deepEqual(c.js,['legacy/copiador-de-quarto.user.js']);
assert.equal(c.world,'MAIN');
assert.equal(c.run_at,'document_start');
assert(Number(m.minimum_chrome_version)>=111); // "world": "MAIN" só existe a partir do 111
// A ponte roda fora da página (mundo isolado): só ela fala com o background.js, que busca a lista de VIP.
assert.deepEqual(ponte.js,['loader.js']);
assert.equal(ponte.world,undefined);
assert.equal(ponte.run_at,'document_start');
assert.deepEqual(m.permissions,['storage']);
assert.equal(m.host_permissions,undefined); // nenhuma permissão nova na loja
// Os clientes anteriores ainda precisam dos arquivos do manifesto legado.
for(const f of [...c.js,...ponte.js,m.background.service_worker,m.action.default_popup,'popup.js','manifest.json']){
  assert(fs.existsSync(path.join(root,f)),f);
}
// Verifique o pacote que o workflow atual gera, sem depender de um comando zip em texto.
const workflow=fs.readFileSync(path.join(root,'.github/workflows/chrome-package.yml'),'utf8');
assert(workflow.includes('working-directory: cobra-tool'));
assert(workflow.includes('python3 empacotar-chrome.py dist'));
const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'cobra-zip-'));
const run=require('node:child_process').execFileSync;
try{
  const base=path.join(root,'cobra-tool');
  run('python3',['empacotar-chrome.py',temp],{cwd:base});
  const m2=JSON.parse(fs.readFileSync(path.join(base,'fontes/manifest.json'),'utf8'));
  const zip=path.join(temp,'Cobra-Tool-Chrome.zip');
  const files=run('python3',['-c','import sys,zipfile,json; print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))',zip],{encoding:'utf8'});
  assert.deepEqual(JSON.parse(files).sort(),['manifest.json',m2.icons['128'],...m2.content_scripts.flatMap(s=>s.js),'THIRD-PARTY-NOTICES.md'].sort());
  assert.equal(m2.version,require('../package.json').cobraToolVersion);
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log('Manifesto legado e pacote atual conferidos.');
