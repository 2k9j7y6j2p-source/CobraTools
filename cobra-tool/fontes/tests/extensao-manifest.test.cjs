// A extensão precisa entrar antes de o jogo abrir o WebSocket. Pela tag <script> ela chegava depois e não lia nada.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const m=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
assert.equal(m.name,'Cobra Tool');
assert.equal(m.version,'3.2.157.0');
assert.equal(m.content_scripts.length,2);
const [c,ui]=m.content_scripts;
assert.equal(ui.run_at,'document_end');
assert.deepEqual(ui.matches,c.matches);
assert.equal(ui.world,'MAIN');
assert.equal(ui.all_frames,false);
assert.deepEqual(c.js,['copiador-de-quarto.user.js']);
const todos=m.content_scripts.flatMap(item=>item.js);
assert.equal(c.js[0],'copiador-de-quarto.user.js');
assert.equal(c.world,'MAIN');
assert.equal(c.run_at,'document_start');
assert.equal(c.all_frames,false);
assert(Number(m.minimum_chrome_version)>=111);
for(const key of ['permissions','host_permissions','background','update_url'])assert.equal(m[key],undefined);
assert(todos.includes('cobra-local/projetos.js')&&todos.includes('cobra-local/acervo.js'));
assert.equal(todos.length,new Set(todos).size);
assert.equal(todos.filter(s=>s.startsWith('local-vendor/')).length,14);
for(const file of [...todos,m.icons[128]]){
 assert(!/^(content|renderer|ws-hook|loader|background)\.js$/.test(file));
 assert(fs.existsSync(path.join(root,file)),file);
}
console.log('Manifesto do Cobra Tool verificado.');
