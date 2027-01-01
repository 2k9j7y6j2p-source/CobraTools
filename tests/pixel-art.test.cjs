'use strict';
const fs=require('node:fs');const assert=require('node:assert/strict');const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const a=src.indexOf('  // Pixel Art. A imagem fica'),b=src.indexOf('  const pxView = () =>',a);
assert.ok(a>0&&b>a);
const floor=new Map();
for(let n=1;n<=69;n++)floor.set(1000+n,{classname:'bc_block_1*'+n,name:'Blocão '+n,xdim:1,ydim:1});
floor.set(2000,{classname:'bc_block_n',name:'Blocão Preto',xdim:1,ydim:1});
for(const [id,c] of [[4001,'hp_granite'],[4002,'greek_seat_realm'],[4003,'chair_plasto*1'],[4004,'sem_desenho']])floor.set(id,{classname:c,name:c,xdim:1,ydim:1});
floor.set(3000,{classname:'piso_azul',name:'Piso Azul',xdim:1,ydim:1});
function make(offers={},conta=new Map(),carregado=false,STATES={},room=[],idb={}){
  const S={furni:{floor},catalog:{offers},floor:new Map(room.map((spriteId,i)=>[i,{spriteId}]))},CNC={conta,carregado},BUILDS={list:[]};
  return new Function('ui','S','CNC','BUILDS','wmNorm','isWiredCls','itemKey','STATES','PX_DRAWINGS','nativeFetch','W','zlibStream','idbGet','idbPut',
    src.slice(a,b)+'\nreturn {PIXEL,PX_MAX,CNC,S,pxSuggest,pxLookOf,pxRemember,pxFits,PX_PRONTOS,pxSize,pxQuantize,pxBlocks,pxFitBlocks,pxMaterials,pxPlan,pxCost,pxPool,pxFitStock,pxCutBackground,pxVoxels,pxMeasure,pxLayers,pxLab,pxStatueBudget};')
    ({},S,CNC,BUILDS,s=>String(s).toLowerCase(),c=>/^wf_/.test(c),(k,id)=>k+':'+id,STATES,new Map(),null,{},null,async k=>idb[k],async(k,v)=>{idb[k]=v;});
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
  const p=make(),i=img([R,W],[K,W]),list=p.pxBlocks(),cubos=p.pxMaterials(),g=p.pxFitBlocks(i.data,2,2,6,list),ch=g.colors.map(c=>String(c.id));
  const at=(pl,dx,dy,rz)=>pl.items.find(o=>o.dx===dx&&o.dy===dy&&o.rz===rz)?.spriteId;
  const e=p.pxPlan(g,ch,cubos,'esq'); // face +y: da esquerda para a direita com x aumentando
  assert.deepEqual([at(e,0,0,1),at(e,1,0,1),at(e,0,0,0),at(e,1,0,0)],[1005,1014,2000,1014]);
  const d=p.pxPlan(g,ch,cubos,'dir'); // face +x: da esquerda para a direita com y diminuindo
  assert.deepEqual([at(d,0,1,1),at(d,0,0,1),at(d,0,1,0),at(d,0,0,0)],[1005,1014,2000,1014]);
  for(const pl of [e,d])assert.equal(pl.items[0].rz,0,'o primeiro mobi (âncora do clique) é o de baixo');
  const piso={id:3000,name:'Piso Azul',classname:'piso_azul',rgb:null,qty:9};
  assert.equal(p.pxPlan(g,ch.map(()=>'3000'),[...cubos,piso],'esq').pending,4,'altura desconhecida não empilha');
  assert.equal(p.pxPlan(g,ch.map(()=>'3000'),[...cubos,piso]).pending,0);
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
const solido=(w,h)=>({w,h,lum:Array(w*h).fill(0.5)});
const tudo=n=>Array(n).fill(true);
const perfil=(vs,w)=>{const c=Array(w).fill(0);for(const v of vs)c[v.dx]++;return c;};
test('3D grossa: enche a profundidade e a poda só tira o que o jogo não mostra',()=>{
  const p=make(),g=solido(5,5),o={shape:'grosso',depth:5};
  const cheio=p.pxVoxels(g,tudo(25),'chao',{...o,prune:false}),casca=p.pxVoxels(g,tudo(25),'chao',o);
  assert.equal(cheio.length,125);assert.equal(casca.length,125-64);
  const tem=new Set(cheio.map(v=>[v.dx,v.dy,v.rz].join())),fica=new Set(casca.map(v=>[v.dx,v.dy,v.rz].join()));
  for(const v of cheio){
    const coberto=tem.has([v.dx+1,v.dy,v.rz].join())&&tem.has([v.dx,v.dy+1,v.rz].join())&&tem.has([v.dx,v.dy,v.rz+1].join());
    assert.equal(fica.has([v.dx,v.dy,v.rz].join()),!coberto);
  }
});
test('3D relevo: a cor escolhida salta para a frente de quem olha',()=>{
  const p=make(),g={w:2,h:1,lum:[0.1,0.9]};
  const alt=(view,shape,k)=>{const r=[0,0];for(const v of p.pxVoxels(g,[true,true],view,{shape,depth:4,prune:false}))r[v.i]=Math.max(r[v.i],v[k]);return r;};
  assert.deepEqual(alt('chao','claro','rz'),[0,3]);assert.deepEqual(alt('chao','escuro','rz'),[3,0]);
  assert.deepEqual(alt('esq','claro','dy'),[0,3],'a face da esquerda é o y maior');
  assert.deepEqual(alt('dir','claro','dx'),[0,3],'a face da direita é o x maior');
});
test('3D arredondada: fina na borda, grossa no meio e simétrica',()=>{
  const p=make(),c=perfil(p.pxVoxels(solido(9,9),tudo(81),'esq',{shape:'redondo',depth:8,prune:false}),9);
  assert.deepEqual(c,[...c].reverse());assert.ok(c[0]<c[2]&&c[2]<c[4]);
  const furo=tudo(81);furo[40]=false;
  assert.equal(p.pxVoxels(solido(9,9),furo,'chao',{shape:'redondo',depth:8,prune:false}).filter(v=>v.i===40).length,0);
});
test('3D não aceita mobi que não é cubo e respeita o teto de mobis',()=>{
  const p=make(),i=img([R,R],[R,R]),l=p.pxMaterials(),g={...p.pxFitBlocks(i.data,2,2,6,l),lum:[0,0,0,0]};
  const piso={id:3000,name:'Piso',classname:'piso_azul',rgb:[0,0,255],cube:false,qty:99};
  assert.equal(p.pxPlan(g,['3000'],[piso],'chao',{shape:'grosso',depth:2,prune:false}).pending,8);
  const G={w:60,h:60,cells:Array(3600).fill(0),colors:[{n:3600}],lum:Array(3600).fill(0)};
  assert.equal(p.pxPlan(G,['1005'],l,'chao',{shape:'grosso',depth:2,prune:false}).over,true);
  assert.equal(p.pxPlan(G,['1005'],l,'chao',{shape:'grosso',depth:2}).over,false);
});
test('só o que eu tenho: não gasta além do estoque e mostra a falta',()=>{
  const p=make({},new Map([[1005,2],[1014,2]]),true),i=img([R,R],[R,W]);
  const pool=p.pxPool(p.pxMaterials(),'tenho',false);assert.deepEqual(pool.map(m=>m.id).sort(),[1005,1014]);
  const g=p.pxFitStock(i.data,2,2,pool,[1,1,1,1]),pl=p.pxPlan(g,g.colors.map(c=>String(c.id)),p.pxMaterials());
  assert.equal(pl.missing,0);assert.deepEqual(g.colors.map(c=>c.n),[2,2]);
  assert.equal(g.colors[g.cells[3]].id,1014,'o branco fica com o branco');
  const falta=p.pxFitStock(i.data,2,2,pool,[2,2,2,2]);
  assert.ok(p.pxPlan({...falta,lum:[0,0,0,0]},falta.colors.map(c=>String(c.id)),p.pxMaterials(),'chao',{shape:'grosso',depth:2,prune:false}).missing>0);
  assert.throws(()=>p.pxFitStock(i.data,2,2,[],[1,1,1,1]),/inventário/);
});
test('mobi tirado da paleta não é usado',()=>{
  const p=make();p.PIXEL.off.add(1005);assert.ok(!p.pxPool(p.pxMaterials(),'blocos',true).some(m=>m.id===1005));
});
test('mobi do quarto entra com a cor do desenho e a altura que o hotel mandou',()=>{
  const look={rgb:[10,20,200],cube:true,z:1,rot:0},vende={'floor:3000':{credits:1},'floor:1005':{credits:3}};
  const p=make(vende,new Map(),false,{3000:{h:{0:1}}},[3000]);p.PIXEL.looks.set('piso_azul',look);
  assert.deepEqual(p.pxPool(p.pxMaterials(),'cubos',true).map(m=>m.id).sort(),[1005,3000]);
  const q=make(vende,new Map(),false,{3000:{h:{0:0.5}}},[3000]);q.PIXEL.looks.set('piso_azul',look);
  assert.equal(q.pxMaterials().find(m=>m.id===3000).cube,false,'meio bloco não serve de cubo');
});
test('tirar o fundo apaga a borda e preserva a mesma cor no meio',()=>{
  const p=make(),i=img([W,W,W,W,W],[W,R,R,R,W],[W,R,W,R,W],[W,R,R,R,W],[W,W,W,W,W]);
  const o=p.pxCutBackground(i.data,5,5),a=k=>o[k*4+3];
  assert.equal(a(0),0);assert.equal(a(6),255);assert.equal(a(12),255);assert.equal(i.data[3],255);
});
test('medir: cubo cheio passa, tapete e meio bloco não',()=>{
  const p=make(),w=160,h=192,cx=80,cy=128,pinta=f=>{const d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=f(x+.5-cx,y+.5-cy);if(c)d.set([...c,255],(y*w+x)*4);}return d;};
  const bloco=z=>(x,y)=>{const s=Math.abs(x)/2;if(Math.abs(x)>32||y<-16-32*z+s||y>16-s)return null;return y<=16-32*z-s?[200,100,50]:[90,40,20];};
  assert.deepEqual(p.pxMeasure(pinta(bloco(1)),w,h,cx,cy,1,true),{rgb:[200,100,50],cube:true,tile:true});
  assert.equal(p.pxMeasure(pinta(bloco(0.02)),w,h,cx,cy,1,true).cube,false);
  assert.equal(p.pxMeasure(pinta(bloco(0.5)),w,h,cx,cy,0.5,true).cube,false);
  assert.equal(p.pxMeasure(pinta(bloco(1)),w,h,cx,cy,1,false).cube,false,'transparente ou com brilho não serve');
});
test('tirar o fundo não mexe em PNG já recortado nem em cor clara da figura',()=>{
  const p=make(),pele=[255,220,180,255],cinza=[220,220,220,255];
  const png=img([V,K,V],[K,R,K],[V,K,V]);assert.deepEqual([...p.pxCutBackground(png.data,3,3)],[...png.data]);
  const f=img([W,W,W,W],[W,pele,cinza,W],[W,W,W,W]),o=p.pxCutBackground(f.data,4,3);
  assert.equal(o[5*4+3],255);assert.equal(o[6*4+3],255);assert.equal(o[3],0);
});
test('estoque de outra conta não vale',()=>{
  const p=make({},new Map([[1005,9]]),true);assert.equal(p.pxMaterials().find(m=>m.id===1005).qty,9);
  p.S.me={id:2};assert.equal(p.pxMaterials().find(m=>m.id===1005).qty,null);
});
test('sugestão respeita o mobi tirado da paleta',()=>{
  const p=make(),l=[{id:1,name:'piso a',classname:'a',rgb:[255,0,0],qty:9},{id:2,name:'piso b',classname:'b',rgb:[240,0,0],qty:9}];
  const c=[{rgb:[255,0,0],n:1}];assert.deepEqual(p.pxSuggest(c,l),['1']);p.PIXEL.off.add(1);assert.deepEqual(p.pxSuggest(c,l),['2']);
});
test('projeto sem os blocos escondidos não pode ser girado',()=>{
  const x=src.indexOf('  function buildTransform('),y=src.indexOf('  function buildGenerate(',x);
  const f=new Function('buildDimensions','footprintOf','S','buildCells',src.slice(x,y)+'\nreturn buildTransform;')(()=>({w:1,h:1}),(_,a,b)=>[[a,b]],{furni:{floor:new Map([[1,{}]])}},()=>[[0,0]]);
  const b={items:[{spriteId:1,dx:0,dy:0,rot:0}]};
  assert.equal(f(b,'r90').items.length,1);assert.throws(()=>f({...b,pruned:true},'r90'),/Economizar/);
});
test('1.600 pixels com 24 cores cabem no limite e não travam',()=>{
  const p=make(),d=new Uint8ClampedArray(6400);for(let k=0;k<1600;k++)d.set([k%256,(k*7)%256,(k*13)%256,255],k*4);
  const t=Date.now(),g=p.pxFitBlocks(d,40,40,24,p.pxBlocks());
  assert.equal(g.colors.length,24);assert.ok(Date.now()-t<1500);
  assert.equal(p.pxQuantize(d,40,40,24).colors.length,24);
});
const arco=n=>{const d=new Uint8ClampedArray(n*4);for(let k=0;k<n;k++)d.set([(k*37)%256,(k*91)%256,(k*13+k/7)%256,255],k*4);return d;};
test('mais cores: 64, 128 e sem limite passam, e mais cor nunca piora a imagem',()=>{
  const p=make(),d=arco(3600),l=p.pxBlocks(),dif=g=>g.cells.reduce((n,k,i)=>{const a=p.pxLab([...d.slice(i*4,i*4+3)]),b=p.pxLab(g.colors[k].rgb);return n+(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;},0);
  const gs=[6,24,64,256].map(n=>p.pxFitBlocks(d,60,60,n,l));
  gs.forEach((g,i)=>{assert.ok(g.colors.length<=[6,24,64,70][i]);if(i)assert.ok(dif(g)<=dif(gs[i-1])+1e-9);});
  assert.ok(gs[2].colors.length>24);assert.equal(p.pxQuantize(d,60,60,128).colors.length,128);
  assert.throws(()=>p.pxFitBlocks(d,60,60,257,l),/inválida/);
});
test('mobi do inventário tem cor mesmo sem o jogo ter mostrado o desenho',()=>{
  const p=make({},new Map([[4001,9],[4002,8],[4003,7],[4004,6]]),true),m=p.pxMaterials(),ids=(f,s)=>p.pxPool(m,f,s).map(x=>x.id).sort();
  assert.ok(m.find(x=>x.id===4001).exact);
  assert.deepEqual(ids('tenho',true),[4001],'em 3D, só cubo');
  assert.deepEqual(ids('tenho',false),[4001,4002],'no chão, cubo e piso');
  assert.deepEqual(ids('tudo',false),[4001,4002,4003],'enfeite só quando pede; sem desenho não entra');
});
test('cubo que a loja lida vende entra na paleta de cubos',()=>{
  const v={credits:1,points:0,count:1},p=make({'floor:4001':v,'floor:4003':v,'floor:1005':v});
  assert.deepEqual(p.pxPool(p.pxMaterials(),'cubos',true).map(m=>m.id).sort(),[1005,4001]);
});
test('tabela pronta: registros válidos, e o que o jogo mostrou vale mais',()=>{
  const p=make();assert.ok(p.PX_PRONTOS.split(';').every(r=>/^[^,;]+,[012],[\d.]+,[0-7],(\d*[0-9a-f]{6})(\.\d*[0-9a-f]{6})*$/.test(r)));
  assert.equal(p.pxLookOf('nao_existe'),null);
  p.PIXEL.looks.set('hp_granite',{rgb:[1,2,3],cube:false});assert.deepEqual(p.pxLookOf('hp_granite').rgb,[1,2,3]);
});
test('cor aprendida no jogo fica guardada para a próxima visita',async()=>{
  const idb={},p=make({},new Map(),false,{},[],idb),q=make({},new Map(),false,{},[],idb);
  p.PIXEL.looks.set('sem_desenho',{rgb:[9,8,7],cube:true,tile:true,z:1,rot:0});p.PIXEL.looks.set('ruim',null);
  await p.pxRemember(true);assert.equal(await q.pxRemember(false),true);assert.equal(await q.pxRemember(false),false);
  assert.deepEqual(q.pxLookOf('sem_desenho').rgb,[9,8,7]);assert.equal(q.PIXEL.looks.has('ruim'),false);
});
test('3.600 quadrados com 1.000 tipos no estoque não travam',()=>{
  const p=make(),d=arco(3600),pool=Array.from({length:1000},(_,i)=>({id:i+1,rgb:[(i*53)%256,(i*17)%256,(i*101)%256],qty:4,cube:true}));
  const t=Date.now(),g=p.pxFitStock(d,60,60,pool,Array(3600).fill(1));
  assert.ok(Date.now()-t<4000,'levou '+(Date.now()-t)+' ms');assert.ok(g.colors.every(c=>c.n<=4));
});
test('falha ao recalcular Pixel Art invalida a prévia antiga e permite recuperar',()=>{
  const a=src.indexOf('  function pxSample(){'),b=src.indexOf('  // Estoque ou desenhos novos:',a);
  assert.ok(a>0&&b>a);
  const boxes=new Map(),values={'.pxshape':'plano','.pxsize':'8','.pxcolors':'6'};
  const box=k=>{if(!boxes.has(k))boxes.set(k,{value:values[k]||'',hidden:false,disabled:false,textContent:''});return boxes.get(k);};
  const p={image:{width:1,height:1},grid:{old:true},choices:['old'],touched:true};
  const save='[data-a="bPxSave"]';
  let fail=true;
  const sample=new Function('PIXEL','pxSolid','pxBox','pxSource','pxOwnOnly','pxSize','document','pxView','pxLab','pxMaterials','pxFitBlocks','pxPool','pxPick','pxRows',
    src.slice(a,b)+'\nreturn pxSample;')(
    p,()=>false,box,()=>'blocos',()=>false,()=>[1,1],
    {createElement:()=>({getContext:()=>({drawImage(){},getImageData(){return {data:[1,2,3,255]};}})})},
    ()=>'chao',()=>[0],()=>[],()=>{if(fail)throw Error('paleta vazia');return {cells:[0],colors:[{id:1}]};},
    ()=>[],()=>['1'],()=>{box(save).disabled=false;});
  assert.throws(sample,/paleta vazia/);
  assert.equal(p.grid,null);assert.deepEqual(p.choices,[]);
  assert.equal(box('.pxout').hidden,true);assert.equal(box(save).disabled,true);
  assert.equal(box('.pxbad').textContent,'paleta vazia');
  fail=false;sample();
  assert.ok(p.grid);assert.deepEqual(p.choices,['1']);
  assert.equal(box('.pxout').hidden,false);assert.equal(box(save).disabled,false);
  assert.equal(box('.pxbad').textContent,'');
});

test('estátua arredonda secções, mantém silhueta e preserva todas as faces da casca',()=>{
  const p=make(),g={w:9,h:9},solid=tudo(81),opts={shape:'estatua',depth:8};
  const full=p.pxVoxels(g,solid,'esq',{...opts,prune:false}),shell=p.pxVoxels(g,solid,'esq',opts);
  assert.ok(shell.length<full.length);
  assert.equal(new Set(shell.map(v=>v.i)).size,81);
  const key=v=>[v.dx,v.dy,v.rz].join(','),all=new Set(full.map(key)),keep=new Set(shell.map(key));
  for(const {dx:x,dy:y,rz:z} of full){
    const inside=[[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]].every(q=>all.has(q.join(',')));
    assert.equal(keep.has([x,y,z].join(',')),!inside);
  }
  const thick=x=>full.filter(v=>v.dx===x&&v.rz===4).length;
  assert.ok(thick(0)<thick(4));assert.equal(thick(0),thick(8));
});
test('estátua respeita foto lateral, buracos e limite de mobis',()=>{
  const p=make(),g={w:9,h:9,profile:{w:8,mask:Array.from({length:72},(_,i)=>i%8>=2&&i%8<=5)}},solid=tudo(81);
  solid[40]=false;
  const vox=p.pxVoxels(g,solid,'esq',{shape:'estatua',depth:8,prune:false});
  assert.ok(vox.length);assert.ok(vox.every(v=>v.dy>=2&&v.dy<=5&&v.i!==40));
  const budget=p.pxStatueBudget({w:60,h:60},tudo(3600),'esq',{shape:'estatua',depth:16,prune:false});
  assert.ok(budget.count<=6000&&budget.depth<16);
});
