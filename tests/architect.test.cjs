'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const a=require('../cobra-architect.user.js');
const root=path.join(__dirname,'..');
const mod=fs.readFileSync(path.join(root,'cobra-architect.user.js'),'utf8');
const html=fs.readFileSync(path.join(root,'architect.html'),'utf8');
assert.equal(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')),mod);
const main=fs.readFileSync(path.join(root,'copiador-de-quarto.user.js'),'utf8');
assert.ok(main.includes('data-a="cnArchitectOpen"'));
assert.ok(main.includes("W.CobraArchitect.open();"));
const bare=mod.slice(mod.indexOf('(function(root){'),mod.indexOf("function init(){const target=document.getElementById('cobra-architect-root')"))+'\n})(typeof unsafeWindow!==\'undefined\'?unsafeWindow:globalThis);\n';
assert.ok(main.endsWith(bare),'bundle do Architect divergente');
const descriptions=['Castelo medieval 20x18 com jardim, lago, torres e trono','Jardim 8x8 com fonte e sem árvores','Restaurante 18x12','Boate futurista 22x16','Praia 16x16 com piscina','Casa moderna 30x20','Biblioteca 12x12 com estátua','Castelo 40x40','garden 10x12','quarto 7x8'];
for(const description of descriptions)for(let seed=0;seed<10;seed++){const p=a.generate(description,{seed});assert.deepEqual(a.parseExternal(JSON.stringify(p)),p);assert.equal(a.reachable(p).ratio,1);assert.ok(p.items.length<=400);assert.equal(a.suggestions(p).reduce((n,m)=>n+m.count,0),p.items.length);assert.deepEqual(a.generate(description,{seed}),p);}
const p=a.generate(descriptions[0]);assert.deepEqual(a.parseExternal('\x60\x60\x60json\n'+JSON.stringify(p)+'\n\x60\x60\x60'),p);assert.ok(a.externalPrompt('castelo').includes('tower: Torre de pedra (2x2)'));
const item={type:'tree',x:0,y:0,rot:0,z:0,color:'#ffffff'};for(const invalid of [{...p,width:41},{...p,version:2},{...p,items:[{...item,rot:6}]},{...p,items:[item,item]},{...p,items:[{...item,x:10,y:17}]},{...p,items:[{...item,type:'toString'}]},{...p,items:[{...item,color:'<script>'}]}])assert.throws(()=>a.parseExternal(JSON.stringify(invalid)));
assert.throws(()=>a.parseExternal('não é JSON'));
console.log('Architect: 100 projetos, prompt, importação estrita, bundle e rejeições OK.');
