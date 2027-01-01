'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const a=require('../cobra-architect.user.js');
const root=path.join(__dirname,'..');
const mod=fs.readFileSync(path.join(root,'cobra-architect.user.js'),'utf8');
const html=fs.readFileSync(path.join(root,'architect.html'),'utf8');
assert.equal(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')),mod);
const main=fs.readFileSync(path.join(root,'legacy/copiador-de-quarto.user.js'),'utf8');
assert.ok(main.includes('data-a="cnArchitectOpen"'));
assert.ok(main.includes("if (a === 'cnArchitectOpen') { nativeArchitectOpen(); return; }"));
const bare=mod.slice(mod.indexOf('(function(root){'),mod.indexOf("function init(){const target=document.getElementById('cobra-architect-root')"))+'\n})(typeof unsafeWindow!==\'undefined\'?unsafeWindow:globalThis);\n';
assert.ok(main.endsWith((bare).trimEnd()+'\n})();\n'),'bundle do Architect divergente');
const geometry=p=>({...p,items:p.items.map(({id,...item})=>item)});
const descriptions=['Castelo medieval 20x18 com jardim, lago, torres e trono','Jardim 8x8 com fonte e sem árvores','Restaurante 18x12','Boate futurista 22x16','Praia 16x16 com piscina','Casa moderna 30x20','Biblioteca 12x12 com estátua','Castelo 40x40','garden 10x12','quarto 7x8'];
for(const description of descriptions)for(let seed=0;seed<10;seed++){const p=a.generate(description,{seed});const imported=a.parseExternal(JSON.stringify(p));assert.deepEqual(geometry(imported),geometry(p));assert.equal(new Set(imported.items.map(o=>o.id)).size,imported.items.length);assert.equal(a.reachable(p).ratio,1);assert.ok(p.items.length<=400);assert.equal(a.suggestions(p).reduce((n,m)=>n+m.count,0),p.items.length);assert.deepEqual(a.generate(description,{seed}),p);}
const p=a.generate(descriptions[0]);assert.deepEqual(geometry(a.parseExternal('\x60\x60\x60json\n'+JSON.stringify(p)+'\n\x60\x60\x60')),geometry(p));assert.ok(a.externalPrompt('castelo').includes('tower: Torre de pedra (2x2)'));
const item={type:'tree',x:0,y:0,rot:0,z:0,color:'#ffffff'};for(const invalid of [{...p,width:65},{...p,version:2},{...p,items:[{...item,rot:6}]},{...p,items:[item,item]},{...p,items:[{...item,x:10,y:17}]},{...p,items:[{...item,type:'toString'}]},{...p,items:[{...item,color:'<script>'}]}])assert.throws(()=>a.parseExternal(JSON.stringify(invalid)));
assert.throws(()=>a.parseExternal('não é JSON'));
const cat=a.loadCatalog({roomitemtypes:{furnitype:[{id:321,name:'Abóbora Halloween',classname:'halloween_pumpkin',xdim:1,ydim:1},{id:322,name:'Piscina gótica',classname:'gothic_pool',xdim:2,ydim:3,canstandon:false},{id:323,name:'Piso de pedra',classname:'stone_floor',xdim:1,ydim:1,canstandon:true}]},wallitemtypes:{furnitype:[{id:324,name:'Parede',xdim:1,ydim:1}]}});
assert.equal(cat.total,3);assert.match(a.externalPrompt('castelo Halloween piscina',true),/Abóbora Halloween/);assert.match(a.externalPrompt('castelo Halloween piscina',true),/furni:322/);assert.doesNotMatch(a.externalPrompt('castelo Halloween piscina',true),/furni:324/);
const real={...p,items:[{type:'furni:322',x:1,y:1,rot:1,z:0,color:'#ffffff'}]};assert.deepEqual(a.footprint('furni:322',1),[3,2]);assert.equal(a.parseExternal(JSON.stringify(real)).items[0].type,'furni:322');
assert.throws(()=>a.parseExternal(JSON.stringify({...real,items:[{...real.items[0],x:p.width-2}]})));
assert.throws(()=>a.parseExternal(JSON.stringify({...real,items:[{...real.items[0],type:'furni:999'}]})));
assert.equal(a.suggestions(a.parseExternal(JSON.stringify(real)))[0].realId,322);
// Round-trip to the actual room-copy contract: floor, entry, sprite ID, rotation and coordinates.
const exportRoom=a.toRoomCopy(real);
assert.equal(exportRoom.format,'copiador-de-quarto');assert.equal(exportRoom.source,'cobra-architect');
assert.equal(exportRoom.room.floorExact,true);assert.equal(exportRoom.room.pisoCode,true);
assert.equal(exportRoom.room.heightmap.split('\r').length,p.depth);
assert.equal(exportRoom.room.heightmap.split('\r')[0],'0'.repeat(p.width));
assert.deepEqual(exportRoom.room.door,{x:Math.floor(p.width/2),y:p.depth-1,dir:0});
assert.equal(exportRoom.floor[0].spriteId,322);assert.equal(exportRoom.floor[0].classname,'gothic_pool');assert.equal(exportRoom.floor[0].rot,2);assert.equal(exportRoom.floor[0].x,1);assert.deepEqual(exportRoom.wall,[]);
assert.throws(()=>a.toRoomCopy(p));
assert.throws(()=>a.toRoomCopy({...p,items:[{type:'furni:323',x:Math.floor(p.width/2),y:p.depth-1,rot:0,z:0,color:'#ffffff'}]}));
assert.equal(a.toRoomCopy(real,new Map([[322,{classname:'gothic_pool',name:'Piscina gótica',xdim:2,ydim:3}]])).floor[0].spriteId,322);
assert.throws(()=>a.toRoomCopy(real,new Map([[322,{classname:'different',xdim:2,ydim:3}]])));
assert.ok(main.includes('return architectRoomCopy(raw.source'));
assert.ok(main.includes('if(!ok||ctx.aborted())return false;'));
for(const id of ['roomCatalog','roomOffers','roomBuy','roomFloor','roomPlace','roomAll'])assert.ok(mod.includes('id="'+id+'"'));
assert.ok(mod.includes("roomOffers:'architectCatalog',roomBuy:'buy',roomFloor:'applyPlan',roomPlace:'place',roomAll:'pasteAll'"));
assert.ok(main.includes('function architectAction(project,action)'));
assert.ok(main.includes("if(action==='pasteAll'&&buyMode)buyMode.value='always';"));
assert.ok(main.includes('runJob(action);'));
assert.ok(mod.includes("$('gameCatalog').onclick=$('roomCatalog').onclick"));
const offerReader=main.slice(main.indexOf('async function readArchitectOffers(ctx)'),main.indexOf('async function loadWholeCatalog(opts'));
assert.match(offerReader,/await ensureOffers\(keys,ctx/);assert.doesNotMatch(offerReader,/readInventory\(|makePlan\(/);
assert.ok(main.includes("if (a === 'architectCatalog') await readArchitectOffers(ctx);"));
const converted=a.useReal(a.generate('castelo Halloween 20x18 com piscina'),'castelo Halloween 20x18 com piscina');
assert.ok(converted.items.length>0);assert.ok(converted.items.every(o=>o.type.startsWith('furni:')));assert.equal(a.reachable(converted).ratio,1);
assert.ok(a.toRoomCopy(converted).floor.length>0);
assert.ok(mod.includes('function safeDraw()'));assert.ok(mod.includes('mounted?.redraw()'));assert.ok(mod.includes('id="fallbackPreview"'));
console.log('Architect: 100 projetos, prompt, importação estrita, bundle e rejeições OK.');
const models=a.generateRooms('Castelo Halloween 30x30 com fonte e jardim');
assert.equal(models.length,4);
assert.equal(new Set(models.map(p=>JSON.stringify(p.items))).size,4);
for(const p of models){assert.equal(a.reachable(p).ratio,1);assert.deepEqual(geometry(a.parseExternal(JSON.stringify(p))),geometry(p));}
assert.ok(!mod.includes('id="ai"')&&!main.includes('id="repair"'));
a.loadCatalog([{id:81001,classname:'grass_tile',name:'Piso de grama',xdim:1,ydim:1,canstandon:true},{id:81002,classname:'wall_stone',name:'Muralha',xdim:1,ydim:1}]);
const dense=a.generateRooms('castelo 64x64',{real:true,density:'max'});
assert.equal(dense.length,4);
for(const p of dense){
  assert.ok(p.items.length>400&&p.items.length<=4095);
  assert.equal(a.toRoomCopy(p).floor.length,p.items.length);
  assert.equal(a.reachable(p).ratio,1);
}
assert.ok(a.generateRooms('castelo 64x64',{real:true,density:'open'})[0].items.length<dense[0].items.length);
console.log('Local generator OK',dense.map(p=>p.items.length));
const fusionCode=main.slice(main.indexOf('const NATIVE_ARCHITECT ='),main.indexOf('function nativeArchitectRead('));
const fusion=Function(fusionCode+';return NATIVE_ARCHITECT')();
const db=new Map([[71,{name:'Mesa de jantar',classname:'table',xdim:2,ydim:1}],[72,{name:'Cadeira',classname:'chair',xdim:1,ydim:1}],[73,{name:'Luminária',classname:'lamp',xdim:1,ydim:1}],[74,{name:'Wired',classname:'wf_trg_enter',xdim:1,ydim:1}]]);
const floor=[[71,8,2,2,2],[72,7,2,2,2],[72,9,2,2,6],[73,8,2,2.85,0],[74,10,5,0,0],[999,11,2,0,0]].map(([spriteId,x,y,z,rot])=>({spriteId,x,y,z,rot,state:'1'}));
const scene=fusion.readScene({floor},'Bistrô.json',db);
assert.equal(scene.skipped,2);
const clip=fusion.bestCuts(scene)[0];
assert.ok(clip);assert.equal(clip.count,4);assert.equal(clip.w,3);assert.equal(clip.d,2);
assert.equal(clip.items[3].rz,.85);assert.equal(clip.items[3].state,'1');assert.equal(clip.items[0].rot,2);
assert.ok(!fusion.cropScene(scene,0,0,3,1).items.some(o=>o.spriteId===71));
assert.equal(fusion.bestCuts(fusion.readScene({items:clip.items},'Copy',db))[0].ref,clip.ref);
const lib=fusion.snapshot({projects:[],materials:[]});lib.refs.push(clip);
const mix=fusion.arrangeCuts(lib,[clip],'Restaurante 18x16',1,12,12);
assert.equal(mix.items.length,4);assert.equal(mix.plan.width,18);
assert.equal(mix.native[3].rz,.85);assert.ok(mix.items.every(o=>o.dx!==9));
a.loadCatalog([...db].map(([id,f])=>({id,...f})));
const owned=a.generateRooms('Restaurante 18x16 sem luminárias',{real:true,stock:new Map([[71,2],[72,4],[73,4]]),onlyOwned:true});
for(const p of owned){
 assert.ok(p.items.some(o=>o.type==='furni:71'));
 assert.ok(p.items.every(o=>['furni:71','furni:72'].includes(o.type)));
 assert.ok(p.items.filter(o=>o.type==='furni:71').length<=2&&p.items.filter(o=>o.type==='furni:72').length<=4);
}
assert.throws(()=>a.generateRooms('Restaurante',{real:true,stock:new Map(),onlyOwned:true}));
assert.ok(a.generateRooms('Castelo 18x18 até 30 mobis',{real:true})[0].items.length<=30);
console.log('Recortes, pilhas, rotação e estoque OK');
const collectionDB=new Map(),catalogNames=new Set(Object.values(fusion.collection).flatMap(c=>c[1]));
let itemId=5000;
for(const code of catalogNames)collectionDB.set(typeof code==='number'?code:++itemId,{name:String(code),classname:String(code),xdim:1,ydim:1});
assert.equal(fusion.readScene({floor:[{spriteId:null,classname:'table',x:1,y:1,z:0,rot:0}]},'a.json',db).items[0].spriteId,71);
const {parts,unavailable}=fusion.loadVini(collectionDB);
assert.equal(parts.size,42);assert.equal(unavailable.size,0);
const designsLib=fusion.snapshot({projects:[],materials:[]});designsLib.refs.push(...parts.values());
assert.equal(fusion.designsVini.length,30);
const lengths=[];
for(const [i,[title]] of fusion.designsVini.entries()){
 for(let n=0;n<3;n++){
   const r=fusion.viniPlan(designsLib,parts,i,n);
   assert.equal(r.plan.title,title);assert.ok(r.items.length<=6000);
   assert.ok(r.items.every(o=>o.dy+o.d<r.plan.depth&&o.dx+o.w<=r.plan.width));
   if(!n)lengths.push(r.items.length);
 }
}
collectionDB.delete(5001);assert.ok(fusion.loadVini(collectionDB).unavailable.size>0);
console.log('Coleção Vini OK',lengths.length,Math.min(...lengths),Math.max(...lengths));
assert.equal(fusion.samples.length,424);
assert.equal(fusion.samples.reduce((sum,r)=>sum+r[6],0),24186);
assert.equal(new Set(fusion.samples.map(r=>r[1]||r[2])).size,424);
const floor424=new Map(fusion.samples.map(([name,code,id],i)=>[id||130000+i,{name,classname:code||'circulo14',xdim:i%9===1?3:1,ydim:i%7?1:2}]));
const materials=fusion.matchSamples(floor424);
assert.equal(materials.matches.size,424);
const display=fusion.materialRoom(materials);
const empty=fusion.snapshot({projects:[],materials:[]});
const testPlan=layout=>fusion.convertSamplePlan(empty,layout).result;
const show=testPlan(display);
assert.equal(show.stock.length,424);
assert.equal(show.items.length,424);
assert.ok(show.items.every(o=>o.dy+(o.rot===2?o.w:o.d)<64));
const subset=new Map(floor424);subset.delete([...subset.keys()][0]);
assert.equal(fusion.matchSamples(subset).missing.length,1);
const [firstId,first]=floor424.entries().next().value;
const remap=new Map(subset);remap.set(190000,first);
assert.equal(fusion.matchSamples(remap).matches.get(0).spriteId,190000);
const variants=[];
for(const desc of ['café','praia','castelo','palácio','festa','ruínas','halloween','galeria de luxo','coroa','vulcão']){
 for(const v of [0,1,2,3]){
  const layout=fusion.createFromSamples(materials,desc,v,36),out=testPlan(layout);
  assert.ok(out.items.length>10&&out.stock.length>1);
  assert.ok(out.items.every(o=>floor424.get(o.spriteId).classname===o.classname&&o.dx!==18&&o.dy<35));
  variants.push(JSON.stringify(out.native));
 }
}
assert.equal(new Set(variants).size,40);
console.log('Mostruário, medidas variáveis, 10 temas e 40 plantas OK');
const mats=fusion.matchSamples(new Map(fusion.samples.map(([name,code,id],i)=>[id||130000+i,{name,classname:code||'circulo14',xdim:1,ydim:1,canstandon:/^Piso/.test(name)}])));
const cafe=testPlan(fusion.createFromSamples(mats,'Café 36x36',0,36));
assert.ok(cafe.items.some(o=>o.name==='Xícaras Pavin Café'&&o.rz===1));
assert.ok(cafe.items.filter(o=>o.dx===18).every(o=>/^Piso/.test(o.name)));
assert.ok(cafe.items.every(o=>o.dy<35));
(async()=>{
 const index=await a.fullCatalog();
 assert.equal(index.floor.size,37982);assert.equal(index.walls.length,1386);
 const shop=new Map([...index.floor].filter(([,v])=>v.code.startsWith('market_')).map(([id,v])=>[id,{classname:v.code,name:v.label,xdim:1,ydim:1}]));
 a.loadCatalog([...shop].map(([id,v])=>({id,...v})));
 assert.equal(a.linkCatalog(index,shop),shop.size);
 const plans=a.generateRooms('Supermercado 30x30 market_c19_vegfruit',{real:true});
 assert.equal(plans.length,4);
 for(const p of plans){assert.ok(p.items.some(o=>o.type==='furni:1356476929'));assert.ok(p.items.every(o=>shop.has(+o.type.slice(6))));}
 console.log('Catálogo e supermercado OK');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
const uniqueDB=new Map(Array.from({length:3500},(_,i)=>[200000+i,{classname:'decor_'+i,name:'Peça '+i,xdim:1,ydim:1}]));
uniqueDB.set(210000,{classname:'cnd_not_stuff_is',name:'WIRED',xdim:1,ydim:1});
uniqueDB.set(210001,{classname:'decor_1*3',name:'Variante',xdim:1,ydim:1});
a.loadCatalog([...uniqueDB].map(([id,f])=>({id,...f})));
const distinct=a.unique64(uniqueDB);
assert.equal(distinct.width,64);assert.equal(distinct.depth,64);
assert.equal(new Set(distinct.items.map(o=>o.type)).size,distinct.items.length);
assert.equal(a.reachable(distinct).ratio,1);
assert.ok(!distinct.items.some(o=>o.type==='furni:210000'));
assert.equal(a.toRoomCopy(distinct,uniqueDB).floor.length,distinct.items.length);
assert.equal(a.unique64(uniqueDB,new Map([[200001,22],[210001,3]])).items.length,1);
console.log('Sem repetidos OK',distinct.items.length);
const audit=a.reviewBuild([...Array(12).fill({spriteId:3,name:'Tapete'}),{spriteId:7,name:'WIRED',classname:'cnd_not_stuff_is'}],new Map([[3,5]]),{'floor:3':{count:3,credits:4,points:2,pointsType:5}});
assert.equal(audit.credits,12);assert.equal(audit.unknown,1);assert.equal(audit.missing,8);assert.ok(audit.rows[0].repeat&&audit.rows[1].technical);assert.equal(audit.rows[0].points,6);
