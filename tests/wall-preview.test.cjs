'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
function section(a,b){const x=src.indexOf(a),y=src.indexOf(b,x);assert.ok(x>=0&&y>x);return src.slice(x,y);}
function world(){
 const canvas={tagName:'CANVAS'},ws={readyState:1},PLW={on:true,at:null,mx:100,my:200,cal:{}},S={room:{id:1},wall:new Map([[7,{spriteId:99}]])};
 const OUT={PLACE:1258,MOVE_WALL:168},AC={on:false,modo:'bang'},calls={draw:0,ok:0,clear:0},sent=[];
 const loc={wallX:0,wallY:0,localX:12,localY:34,side:'l'};
 let code=section('  let plwConfirmGesture=null;',"  document.addEventListener('pointerdown',plwDirectClick,true);")+section('  function plPega(data, ws) {','  const NP_KEY');
 const api=new Function('plwMouseNativo','wallPick','wallCurrent','isMine','toast','PLW','S','AC','OUT','job','PLW_INV','plwLer','plwCorrige','plwNativeAt','plwEngine','plwEsquece','plwPinta','plwDica','plwInvCarrega','plwDesenha','plwLog','plwLoc','plwMouse','plwGameEvent','plwOk','TextDecoder',code+'\nreturn {plPega,plwDirectClick,plwSuppressConfirm};')(()=>null,{pending:null,message:''},at=>at.room===S.room.id,()=>true,()=>{},PLW,S,AC,OUT,false,new Map(),()=>loc,()=>({...loc,localX:42}),()=>null,()=>null,()=>{calls.clear++;PLW.at=null;},()=>{},()=>{},()=>{},()=>{calls.draw++;},()=>{},()=>'',()=>({}),e=>e.isTrusted&&e.target===canvas,()=>{calls.ok++;sent.push({...PLW.at.loc});PLW.at=null;return true;},TextDecoder);
 const packet=new ArrayBuffer(16);const d=new DataView(packet);d.setInt16(4,OUT.MOVE_WALL);d.setInt32(6,7);d.setUint16(10,4);
 const event=(type='pointerdown',trusted=true)=>({type,isTrusted:trusted,target:canvas,button:0,clientX:999,clientY:888,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}});
 return {PLW,S,api,packet,ws,calls,sent,event};
}
test('soltura cria prévia sem confirmar; duplicata não altera a posição',()=>{
 const w=world();assert.equal(w.api.plPega(w.packet,w.ws),true);assert.equal(w.calls.draw,1);assert.equal(w.calls.ok,0);
 const pos={...w.PLW.at.loc};w.PLW.mx=999;w.PLW.my=888;assert.equal(w.api.plPega(w.packet,w.ws),true);assert.deepEqual(w.PLW.at.loc,pos);assert.equal(w.calls.draw,1);
});
test('clique real confirma a posição já desenhada sem usar o mouse atual',()=>{
 const w=world();w.api.plPega(w.packet,w.ws);const pos={...w.PLW.at.loc};
 w.api.plwDirectClick(w.event('pointerdown',false));assert.equal(w.calls.ok,0);
 const e=w.event();w.api.plwDirectClick(e);assert.equal(w.calls.ok,1);assert.deepEqual(w.sent[0],pos);assert.equal(e.prevented,true);
 const click=w.event('click');w.api.plwSuppressConfirm(click);assert.equal(click.prevented,true);assert.equal(w.calls.ok,1);
});
test('prévia de outro quarto não confirma',()=>{
 const w=world();w.api.plPega(w.packet,w.ws);w.S.room.id=2;w.api.plwDirectClick(w.event());assert.equal(w.calls.ok,0);assert.equal(w.PLW.at,null);
});

function captura(){
 const timers=[],dom={width:500,height:400,left:20,top:10},canvas={tagName:'CANVAS',getBoundingClientRect:()=>dom};
 class Mapa extends Map{} const original=Mapa.prototype.get;
 const PLW={on:true,engine:null,capture:false},S={room:{id:1}};let agora=10000;
 // projeção da parede: 1 px de tela = 1 de l= (desenho 1000x800, mostrado em 500x400)
 const rc={scale:1,width:1000,height:800,screenOffsetX:0,screenOffsetY:0,geometry:{getScreenPoint:p=>({x:p.x-500,y:p.y-400})},handleMouseEvent(){}};
 const engine={activeRoomId:1,getActiveRoomInstanceRenderingCanvas:()=>rc,getLegacyWallGeometry:()=>({scale:64,getLocation:(wx,wy,x,y)=>({x,y})})};
 rc._mouseListener={engine};
 const code=section('  function plwEngine() {',"  document.addEventListener('mousemove', plwCapture, true);")+section('  function plwAffine(','  function plwNativeAnchor(')+section('  function plwMouse() {','  // câmera por mínimos');
 const api=new Function('PLW','S','AC','W','Date','setTimeout','plwCanvas',code+'return {plwCapture,plwEngine,plwMouseNativo,plwNativeAt};')
  (PLW,S,{on:false},{Map:Mapa},{now:()=>agora},f=>timers.push(f),()=>canvas);
 const ev=(type,x=70,y=60)=>({type,isTrusted:true,target:canvas,clientX:x,clientY:y});
 return {PLW,S,api,Mapa,original,timers,rc,engine,ev,passa:ms=>{agora+=ms;}};
}
test('captura fica ativa até o jogo tratar o evento e depois devolve o Map original',async()=>{
 const w=captura(),m=new w.Mapa([[1,w.rc]]);
 w.api.plwCapture(w.ev('mousedown'));await Promise.resolve();await null; // microtarefas entre um ouvinte e outro
 assert.equal(m.get(1),w.rc);assert.equal(w.PLW.engine,w.engine);
 assert.equal(w.Mapa.prototype.get,w.original);w.timers.forEach(f=>f());assert.equal(w.Mapa.prototype.get,w.original);assert.equal(w.PLW.capture,false);
 w.S.room.id=2;assert.equal(w.api.plwEngine(),null);
});
test('sem achar o motor: restaura e não tenta a cada movimento do mouse',()=>{
 const w=captura();w.api.plwCapture(w.ev('mousemove'));assert.notEqual(w.Mapa.prototype.get,w.original);w.timers.shift()();
 assert.equal(w.Mapa.prototype.get,w.original);
 for(let i=0;i<20;i++)w.api.plwCapture(w.ev('mousemove'));assert.equal(w.timers.length,0);
 w.passa(300);w.api.plwCapture(w.ev('mousemove'));assert.equal(w.timers.length,1);
});
test('posição exata respeita escala e deslocamento do canvas',()=>{
 const w=captura();w.PLW.mx=70;w.PLW.my=60;
 assert.deepEqual(w.api.plwMouseNativo(w.engine),{x:100,y:100});
 const p=w.api.plwNativeAt(w.engine,{wallX:0,wallY:0,localX:12,localY:34,side:'l'},w.api.plwMouseNativo(w.engine));
 assert.deepEqual([p.localX,p.localY],[100,100]);assert.equal(w.api.plwMouseNativo(null),null);
});
