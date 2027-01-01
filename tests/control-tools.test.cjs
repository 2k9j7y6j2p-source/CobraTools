'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
function section(a,b){const x=src.indexOf(a),y=src.indexOf(b,x);assert.ok(x>=0&&y>x);return src.slice(x,y);}
const purchase='const vipAtivo=()=>true;'+section('  async function rrCompra() {','  function rrDorme(');
function simulate({result={kind:'purchaseOk'},stopDuringDelay=false,stopDuringReply=false,limit=20,points=0,manual=false}={}){
 const item={nome:'teste',credits:5,points,manual,bundle:false,falta:2,veio:0,tentou:0,quando:Date.now(),por:1};
 const RR={on:true,generation:1,comprando:false,fila:[item],gasto:0,limite:limit,proxCompra:stopDuringDelay?Date.now()+1000:0};
 const S={ws:{},me:{id:1},nivel:'total',liberado:true,bloqueado:false};
 const sent=[],logs=[];
 const stop=reason=>{RR.on=false;RR.generation++;RR.fila=[];logs.push(reason);};
 const mount=new Function('RR','S','connected','sleep','job','rrDesligar','rrRender','rrLog','toast','rrSalva','waitFor','PURCHASE_KINDS','send','OUT','RR_PAUSA_COMPRA','PURCHASE_ERRORS',purchase+';return rrCompra;');
 const run=mount(RR,S,()=>true,async()=>{if(stopDuringDelay)stop('manual');},null,stop,()=>{},x=>logs.push(x),()=>{},()=>{},async()=>{if(stopDuringReply)stop('manual');return result;},[],()=>sent.push(1),{PURCHASE:1},0,{});
 return {run,item,RR,sent,logs};
}
test('timeout para compras sem repetir envio',async()=>{const t=simulate({result:null});await t.run();assert.equal(t.sent.length,1);assert.equal(t.item.fim,'semResposta');assert.equal(t.RR.on,false);});
test('parada durante espera impede qualquer envio',async()=>{const t=simulate({stopDuringDelay:true});await t.run();assert.equal(t.sent.length,0);});
test('parada durante resposta contabiliza confirmação sem reenfileirar',async()=>{const t=simulate({stopDuringReply:true});await t.run();assert.equal(t.sent.length,1);assert.equal(t.RR.gasto,5);assert.equal(t.RR.fila.length,0);});
test('orçamento impede gasto superior ao autorizado',async()=>{const t=simulate({limit:5});await t.run();assert.equal(t.sent.length,1);assert.equal(t.RR.gasto,5);assert.equal(t.RR.on,false);});
test('oferta com pontos não é enviada automaticamente',async()=>{const t=simulate({points:10});await t.run();assert.equal(t.sent.length,0);assert.equal(t.item.fim,'espera');});
test('autoclick verifica geração antes do segundo clique',()=>{
 const loop=section('  async function acLoop(gen) {','  // 🏃 Atravessar');
 assert.match(loop,/await sleep\(80\);\s*if \(!AC\.on \|\| AC\.gen !== gen\) return;/);
 assert.match(loop,/if \(document\.hidden\)/);
 assert.match(loop,/if \(ok && AC\.modo === 'seq'\)/);
});

test('Ctrl manual valida alinhamento atual e não deixa tecla presa',()=>{
 const code=section('  function bbRay(','  function bbPredict(')+section('  function bbManualReady()','  if(typeof W.addEventListener');
 const AC={on:true,modo:'bang',room:1,comecaEm:0,bb:{focusId:2,range:3,random:true,names:new Set(),turnPending:null}};
 const me={x:1,y:1,z:0,dir:2,bodySeq:2},target={x:2,y:1,z:0,type:1};
 const S={room:{id:1,heightmap:'11111\n11111\n11111'},liberado:true,bloqueado:false,floorObs:{units:new Map([[2,target]])}};
 let typing=false,holds=0;
 const {ready,key}=new Function('AC','S','document','connected','bbOwnUnit','bbIsSelf','bbTyping','bbHold',code+'\nreturn {ready:bbManualReady,key:bbManualKey};')(AC,S,{hidden:false},()=>true,()=>me,()=>false,()=>typing,()=>{holds++;});
 function ev(type,repeat=false){const e={type,repeat,key:'Control',code:'ControlLeft',isTrusted:true,blocked:false,preventDefault(){this.blocked=true;},stopImmediatePropagation(){}};key(e);return e.blocked;}
 assert.equal(ready(),true);assert.equal(ev('keydown'),false);assert.equal(holds,1);
 me.dir=0;assert.equal(ev('keydown',true),true);assert.equal(ev('keyup'),false);
 assert.equal(ev('keydown'),true);me.dir=2;assert.equal(ev('keydown',true),true);assert.equal(ev('keyup'),true);
 assert.equal(ev('keydown'),false);assert.equal(ev('keyup'),false);
 me.dir=0;typing=true;assert.equal(ev('keydown'),false);assert.equal(ev('keyup'),false);
 typing=false;AC.on=false;assert.equal(ev('keydown'),false);assert.equal(ev('keyup'),false);
 AC.on=true;me.dir=2;target.y=2;assert.equal(ready(),false);
});
