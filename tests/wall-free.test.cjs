'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
function section(a,b){const x=src.indexOf(a),y=src.indexOf(b,x);assert.ok(x>=0&&y>x);return src.slice(x,y);}
test('parede livre: calibração descarta clique inconsistente',()=>{
 const solve=new Function(section('  function plwResolve(','  // amostra de chão:')+'\nreturn plwResolve;')();
 const points=[[0,0],[4,2],[-3,3],[2,5],[6,1]].map(([u,v])=>({u,v,sx:32*u+300,sy:32*v+180}));
 points[2].sx+=120;points[2].sy-=80;
 const r=solve(points);assert.ok(r);assert.ok(Math.abs(r.a-32)<.001);assert.ok(Math.abs(r.ox-300)<.001);assert.ok(Math.abs(r.oy-180)<.001);
 assert.equal(solve([{u:1,v:1,sx:0,sy:0},{u:2,v:1,sx:20,sy:0},{u:3,v:1,sx:40,sy:0}]),null);
});
function fixture(){
 const emitted=[],sent=[],ws={readyState:1,send:p=>sent.push(p)},S={ws,room:{id:5},me:{id:7,name:'Teste'},liberado:true,bloqueado:false};
 const PLW={on:true,at:{id:99,loc:{wallX:1,wallY:2,localX:10,localY:20,side:'l'},room:5,owner:7,ws,sprite:12,state:'0'},fake:null,timer:null};
 function encode(h,fn){const fields=[],w={str(x){fields.push(x);return this;},int(x){fields.push(x);return this;}};fn(w);return {buffer:{h,fields}};}
 const code=section('  function plwLoc(','  function plwRecalibrate(');
 const api=new Function('PLW','S','encodePacket','toClient','OUT','toast','plwPinta','clearTimeout','let npId=2100000000,npLivre=false;'+code+'\nreturn {draw:plwDesenha,ok:plwOk};')(PLW,S,encode,p=>emitted.push(p.buffer),{PLACE:1258,MOVE_WALL:168},()=>{},()=>{},()=>{});
 return {api,PLW,S,emitted,sent};
}
test('prévia de parede inclui nome do dono e não redesenha a mesma posição',()=>{
 const t=fixture();t.api.draw();t.api.draw();
 assert.equal(t.emitted.length,1);assert.equal(t.emitted[0].h,2187);assert.equal(t.emitted[0].fields.at(-1),'Teste');
 assert.equal(t.sent.length,0);
});
test('confirmar posição envia exatamente uma vez, sem segundo arraste',()=>{
 const t=fixture();t.api.draw();t.api.ok();t.api.ok();
 assert.equal(t.sent.length,1);assert.equal(t.sent[0].h,1258);assert.equal(t.sent[0].fields[0],'99 :w=1,2 l=10,20 l');
 assert.equal(t.PLW.at,null);
});
test('mudança de quarto invalida confirmação',()=>{
 const t=fixture();t.S.room.id=6;t.api.ok();assert.equal(t.sent.length,0);assert.equal(t.PLW.at,null);
});


test('prévia móvel acompanha até clique; depois fica fixa e pode reposicionar',()=>{
 const code=section('  function plwReposition(){','  function plwCanvas()');
 const PLW={on:true,at:{room:5,sprite:12,positioning:true,rawLoc:{side:'l'},loc:{localX:10,localY:20}},cal:{5:{a:32}},timer:null};
 const S={room:{id:5}},events={},canvas={};let draws=0,pending=null;
 const api=new Function('PLW','S','document','plwCanvas','plwCorrige','plwDesenha','plwPinta','setTimeout','clearTimeout',code+'\nreturn {move:plwReposition,fix:plwFixAt};')(PLW,S,{addEventListener:(k,fn)=>events[k]=fn,elementFromPoint:()=>canvas},()=>canvas,()=>({localX:PLW.mx,localY:PLW.my}),()=>draws++,()=>{},fn=>{pending=fn;return 1;},()=>{pending=null;});
 events.mousemove({isTrusted:true,clientX:200,clientY:300});assert.equal(PLW.at.loc.localX,200);assert.ok(pending);
 let blocked=false;events.pointerdown({isTrusted:true,button:0,target:canvas,clientX:80,clientY:90,preventDefault:()=>{blocked=true;},stopImmediatePropagation:()=>{}});
 assert.equal(blocked,true);assert.equal(PLW.at.positioning,false);assert.equal(PLW.at.loc.localX,80);assert.equal(draws,1);assert.equal(pending,null);
 events.mousemove({isTrusted:true,clientX:900,clientY:100});assert.equal(PLW.at.loc.localX,80);assert.equal(draws,1);
 api.move();assert.equal(PLW.at.positioning,true);api.fix(55,66);assert.equal(PLW.at.loc.localX,55);
});
test('não confirma enquanto a prévia ainda acompanha o cursor',()=>{
 const t=fixture();t.PLW.at.positioning=true;t.api.ok();assert.equal(t.sent.length,0);
 t.PLW.at.positioning=false;t.api.ok();assert.equal(t.sent.length,1);
});

test('conversão da parede respeita a escala nativa 32 nos dois lados',()=>{
 const code=section('  function plwCorrige(room, p) {','  // Intercepta a soltura de mobi de parede:');
 const scale=src.match(/const PLWS = (\d+)/);assert.ok(scale);assert.equal(Number(scale[1]),32);
 const PLW={cal:{5:{a:32,ox:300,oy:200}}};
 let m={mx:0,my:0};
 const correct=new Function('PLW','PLWS','plwMouse','plwAltura',code+'\nreturn plwCorrige;')(PLW,Number(scale[1]),()=>m,()=>0);
 // Transformação inversa de localização usada pela geometria nativa do cliente.
 for(const side of ['l','r'])for(const x of [40,80,120,-32])for(const y of [100,160,240]){
   m={mx:x+300,my:y+200};const p=correct(5,{wallX:2,wallY:3,side});
   const lx=Math.round(p.localX),ly=Math.round(p.localY),n=16;
   const wx=side==='r'?p.wallX+lx/n-.5:p.wallX+.5;
   const wy=side==='r'?p.wallY+.5:p.wallY+(n-lx)/n-.5;
   const wz=side==='r'?-(ly-lx/2)/n:-(ly-(n-lx)/2)/n;
   assert.ok(Math.hypot(32*(wx-wy)-x,32*((wx+wy)/2-wz)-y)<=2.1);
 }
});
