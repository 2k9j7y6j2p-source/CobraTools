'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
function section(a,b){const x=src.indexOf(a),y=src.indexOf(b,x);assert.ok(x>=0&&y>x);return src.slice(x,y);}
function world(){
 const canvas={tagName:'CANVAS'},ws={readyState:1},PLW={on:true,at:null,mx:100,my:200,cal:{}},S={room:{id:1},wall:new Map([[7,{spriteId:99}]])};
 const OUT={PLACE:1258,MOVE_WALL:168},AC={on:false,modo:'bang'},calls={draw:0,ok:0,clear:0},sent=[];
 const loc={wallX:0,wallY:0,localX:12,localY:34,side:'l'};
 let code=section('  let plwConfirmGesture=null;',"  document.addEventListener('pointerdown',plwDirectClick,true);")+section('  function plPega(data, ws) {','  const NP_KEY');
 const api=new Function('wallPick','wallCurrent','isMine','toast','PLW','S','AC','OUT','job','PLW_INV','plwLer','plwCorrige','plwNativeAt','plwEngine','plwEsquece','plwPinta','plwDica','plwInvCarrega','plwDesenha','plwLog','plwLoc','plwMouse','plwGameEvent','plwOk','TextDecoder',code+'\nreturn {plPega,plwDirectClick,plwSuppressConfirm};')({pending:null,message:''},at=>at.room===S.room.id,()=>true,()=>{},PLW,S,AC,OUT,false,new Map(),()=>loc,()=>({...loc,localX:42}),()=>null,()=>null,()=>{calls.clear++;PLW.at=null;},()=>{},()=>{},()=>{},()=>{calls.draw++;},()=>{},()=>'',()=>({}),e=>e.isTrusted&&e.target===canvas,()=>{calls.ok++;sent.push({...PLW.at.loc});PLW.at=null;return true;},TextDecoder);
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
