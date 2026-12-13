'use strict';
const fs=require('node:fs');const assert=require('node:assert/strict');const {test}=require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const a=src.indexOf('  // Pixel Art. A imagem fica'),b=src.indexOf('  function pxPreview()',a);
assert.ok(a>0&&b>a);
const floor=new Map();
for(let n=1;n<=69;n++)floor.set(1000+n,{classname:'bc_block_1*'+n,name:'Blocão '+n,xdim:1,ydim:1});
floor.set(2000,{classname:'bc_block_n',name:'Blocão Preto',xdim:1,ydim:1});
floor.set(3000,{classname:'piso_azul',name:'Piso Azul',xdim:1,ydim:1});
function make(offers={},conta=new Map(),carregado=false){
  const S={furni:{floor},catalog:{offers}},CNC={conta,carregado},BUILDS={list:[]};
  return new Function('ui','S','CNC','BUILDS','wmNorm','isWiredCls','itemKey',
    src.slice(a,b)+'\nreturn {pxSize,pxQuantize,pxBlocks,pxFitBlocks,pxMaterials,pxPlan,pxCost};')
    ({},S,CNC,BUILDS,s=>String(s).toLowerCase(),c=>/^wf_/.test(c),(k,id)=>k+':'+id);
}
const img=(...rows)=>({w:rows[0].length,h:rows.length,data:Uint8ClampedArray.from(rows.flat().flat())});
const R=[225,66,24,255],W=[255,255,254,255],K=[4,4,4,255],V=[0,0,0,0];

test('todos os 70 Blocões entram com a cor exata e altura conhecida',()=>{
  const l=make().pxBlocks();
  assert.equal(l.length,70);assert.ok(l.every(m=>m.block&&m.rgb.length===3));
  assert.deepEqual(l.find(m=>m.classname==='bc_block_1*5').rgb,[225,66,24]);
});
test('com o catálogo lido, Blocão sem oferta e sem estoque fica de fora',()=>{
  const l=make({'floor:1005':{credits:3,points:0,count:1}},new Map([[1014,2]]),true).pxBlocks();
  assert.deepEqual(l.map(m=>m.id).sort(),[1005,1014]);
});
test('a imagem vira os Blocões certos e o transparente fica vazio',()=>{
  const p=make(),i=img([R,W],[K,V]);
  const g=p.pxFitBlocks(i.data,i.w,i.h,6,p.pxBlocks());
  assert.deepEqual(g.cells.map(k=>k<0?null:g.colors[k].id),[1005,1014,2000,null]);
  assert.equal(g.colors.reduce((n,c)=>n+c.n,0),3);
});
test('o limite de cores junta a cor que menos estraga a imagem',()=>{
  const p=make(),quase=[230,70,30,255],i=img([R,R,W,W],[quase,R,W,[0,116,255,255]]);
  const g=p.pxFitBlocks(i.data,4,2,2,p.pxBlocks());
  assert.equal(g.colors.length,2);assert.ok(g.cells.every(k=>k===0||k===1));
  assert.throws(()=>p.pxFitBlocks(new Uint8ClampedArray(4),1,1,2,p.pxBlocks()),/transparente/);
});
test('em pé: sem espelhar, de baixo para cima e só com Blocões',()=>{
  const p=make(),i=img([R,W],[K,W]),list=p.pxBlocks(),g=p.pxFitBlocks(i.data,2,2,6,list),ch=g.colors.map(c=>String(c.id));
  const at=(pl,dx,dy,rz)=>pl.items.find(o=>o.dx===dx&&o.dy===dy&&o.rz===rz)?.spriteId;
  const e=p.pxPlan(g,ch,list,'esq'); // face +y: da esquerda para a direita com x aumentando
  assert.deepEqual([at(e,0,0,1),at(e,1,0,1),at(e,0,0,0),at(e,1,0,0)],[1005,1014,2000,1014]);
  const d=p.pxPlan(g,ch,list,'dir'); // face +x: da esquerda para a direita com y diminuindo
  assert.deepEqual([at(d,0,1,1),at(d,0,0,1),at(d,0,1,0),at(d,0,0,0)],[1005,1014,2000,1014]);
  for(const pl of [e,d])assert.equal(pl.items[0].rz,0,'o primeiro mobi (âncora do clique) é o de baixo');
  const piso={id:3000,name:'Piso Azul',classname:'piso_azul',rgb:null,qty:9};
  assert.equal(p.pxPlan(g,ch.map(()=>'3000'),[...list,piso],'esq').pending,4,'altura desconhecida não empilha');
  assert.equal(p.pxPlan(g,ch.map(()=>'3000'),[...list,piso]).pending,0);
});
test('deitada no chão continua igual e recorta a borda vazia',()=>{
  const p=make(),i=img([V,V],[V,R]),l=p.pxBlocks(),g=p.pxFitBlocks(i.data,2,2,6,l);
  const {items}=p.pxPlan(g,g.colors.map(c=>String(c.id)),l);
  assert.deepEqual(items.map(o=>[o.dx,o.dy,o.rz]),[[0,0,0]]);
});
test('preço: só o que falta, por pacote, e avisa o que não tem preço em moedas',()=>{
  const p=make({'floor:1005':{credits:3,points:0,count:1},'floor:1014':{credits:5,points:0,count:2},'floor:1007':{credits:0,points:9,count:1}});
  const m=(id,qty)=>({id,qty});
  assert.deepEqual(p.pxCost(new Map([[m(1005,1),4],[m(1014,null),3],[m(1007,0),2],[m(1005,9),4]])),{credits:19,unknown:1});
});
test('1.600 pixels com 24 cores cabem no limite e não travam',()=>{
  const p=make(),d=new Uint8ClampedArray(6400);for(let k=0;k<1600;k++)d.set([k%256,(k*7)%256,(k*13)%256,255],k*4);
  const t=Date.now(),g=p.pxFitBlocks(d,40,40,24,p.pxBlocks());
  assert.equal(g.colors.length,24);assert.ok(Date.now()-t<1500);
  assert.equal(p.pxQuantize(d,40,40,24).colors.length,24);
});
