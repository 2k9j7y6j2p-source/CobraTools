const test=require('node:test'),assert=require('node:assert');const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'..','legacy/copiador-de-quarto.user.js'),'utf8');
const i=src.indexOf('  const COBRA_RARO_PAGINA='),j=src.indexOf('  function cobraGQValidar(');
const code=src.slice(i,j);
const f=new Function('S','CATNAMES','connected','loadWholeCatalog','saveCatalog','isWiredCls',code+';return cobraSoMoedas;');
const floor=new Map([
 [1,{classname:'cadeira_rara',xdim:1,ydim:1,canstandon:0,cansiton:1}],
 [2,{classname:'cadeira_moeda',xdim:1,ydim:1,canstandon:0,cansiton:1}],
 [3,{classname:'bloco_diamante',xdim:1,ydim:1,canstandon:1}],
 [4,{classname:'bloco_moeda_azul',xdim:1,ydim:1,canstandon:1}],
 [5,{classname:'bloco_moeda_verm',xdim:1,ydim:1,canstandon:1}],
 [6,{classname:'sofa_ltd',xdim:3,ydim:1,cansiton:1}],
 [7,{classname:'mesa_moeda',xdim:2,ydim:2}],
 [8,{classname:'fora_da_loja',xdim:2,ydim:2}],
]);
const offers={};for(let k=0;k<400;k++)offers['floor:'+(1000+k)]={credits:1,points:0,pageId:9};
Object.assign(offers,{'floor:1':{credits:3,points:0,pageId:2},'floor:2':{credits:3,points:0,pageId:1},'floor:3':{credits:0,points:5,pointsType:5,pageId:1},'floor:4':{credits:2,points:0,pageId:1},'floor:5':{credits:2,points:0,pageId:1},'floor:6':{credits:50,points:0,pageId:3},'floor:7':{credits:4,points:0,pageId:1}});
const nomes=new Map([[1,'Móveis › Básicos'],[2,'Raros › Semana'],[3,'LTD'],[9,'x']]);
const MOB={bloco_diamante:{w:1,d:1,cor:'2040ff',top:1},bloco_moeda_azul:{w:1,d:1,cor:'2244ee',top:1},bloco_moeda_verm:{w:1,d:1,cor:'ee2222',top:1}};
const G={mobi:c=>MOB[c]||null};
const fn=f({catalog:{offers}},nomes,()=>true,async()=>{},()=>{},()=>false);
const raw={floor:['cadeira_rara','cadeira_moeda','bloco_diamante','sofa_ltd','mesa_moeda','fora_da_loja'].map((c,k)=>({classname:c,x:k,y:0,z:0,rot:0,spriteId:9}))};
const r=fn(raw,floor,G,offers,nomes);
test('gerador usa só mobis de moedas', () => { assert.deepEqual(r.copia.floor.map(i=>i.classname), ['cadeira_moeda','cadeira_moeda','bloco_moeda_azul','mesa_moeda','mesa_moeda']); assert.equal(r.trocados,3); assert.equal(r.tirados,1); });
test('sem a loja lida, não gera com mobis desconhecidos', () => assert.throws(() => fn(raw,floor,G,{},nomes), /Lendo a loja/));
