const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../legacy/copiador-de-quarto.user.js'),'utf8');
const code=src.slice(src.indexOf('const architectArt='),src.indexOf('function plwEngine()'));
let engine,draws=0,images=[],calls=[];
const art=Function('plwEngine',code+';return architectArt')(()=>engine);
const redraw=()=>draws++;
const ctx={save(){},restore(){},drawImage(...a){images.push(a)}};
const base=[[100,80],[132,96],[100,112],[68,96]];
const paint=(view,rot=0)=>view.paint(ctx,42,rot,'1',base,32,false);
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 assert.equal(paint(art.begin(redraw,false)),null);assert(art.waiting);
 const img={width:64,height:80,decode:async()=>{}};
 engine={getFurnitureFloorImage(id,dir,zoom,cb,_,extra,state){
  calls.push([id,dir.x,zoom,state]);
  if(dir.x===180){queueMicrotask(()=>cb.imageFailed());return {id:5}}
  if(dir.x===90){queueMicrotask(()=>cb.imageReady(1,img));return {id:1,getImage(){return this.data}}}
  return {id:0,getImage:async()=>img};
 }};
 art.wake();assert.equal(draws,1);
 let view=art.begin(redraw,false);paint(view);paint(view);assert.equal(calls.length,1);await tick();
 view=art.begin(redraw,false);assert(paint(view));assert.deepEqual(images[0],[img,68,32,64,80]);assert.match(view.label(),/1 de 1/);
 paint(view,2);await tick();assert(paint(art.begin(redraw,false),2));
 paint(view,4);await tick();view=art.begin(redraw,false);assert.equal(paint(view,4),null);assert.match(view.label(),/sem imagem/);
 assert.equal(paint(art.begin(redraw,true)),null);
 assert.deepEqual(calls,[[42,0,64,1],[42,90,64,1],[42,180,64,1]]);
 console.log('Architect art OK');
})().catch(e=>{console.error(e);process.exitCode=1});
