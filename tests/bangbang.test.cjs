'use strict';
// Bang Bang: escolha do alvo, aproximação, mira, clique e órbita, sem o jogo.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
function section(a,b){const x=src.indexOf(a),y=src.indexOf(b,x);assert.ok(x>=0&&y>x,'trecho não encontrado: '+a);return src.slice(x,y);}
const bbCode=section('  const BB_DIRS=','  async function acLoop(gen) {');
const OUT={WALK:3320,LOOK:3301};

function world({random=true,names=[],engine=null,cal=true,mouse=null,elementAt=null}={}){
  const canvas={tagName:'CANVAS',isConnected:true,getBoundingClientRect:()=>({left:0,top:0,right:1000,bottom:800,width:1000,height:800})};
  const host={tagName:'DIV',contains:()=>false};
  const sent=[],clicks=[];
  const S={room:{id:1,heightmap:Array.from({length:12},()=> '0'.repeat(12)).join('\r')},liberado:true,bloqueado:false,me:{id:1,name:'eu'},
    floorObs:{me:1,units:new Map([
      [1,{userId:1,name:'eu',type:1,x:2,y:2,z:0,dir:2,bodySeq:1,st:'',t:Date.now()}],
      [5,{userId:2,name:'alvo',type:1,x:8,y:8,z:0,dir:4,bodySeq:1,st:'',t:Date.now()}],
    ])}};
  const PLW={engine,bbCal:{},cal:cal?{1:{a:32,ox:400,oy:100,smp:[]}}:{}};
  const MOUSE=mouse||{x:null,y:null,t:0};
  const AC={on:true,modo:'bang',room:1,comecaEm:0,feitos:0,fora:0,gen:1,bb:{nearClicks:0,nearLast:-Infinity,nearTarget:null,near:true,range:3,target:null,last:-Infinity,status:'',
    repeat:30,random,aim:true,aimLast:-Infinity,aimKey:null,aimUntil:0,turnPending:null,prediction:'—',turns:0,focusId:null,nearAttempt:-Infinity,holdUntil:0,hoverSeen:-1,
    orbitPending:null,orbitDir:1,orbitClicked:null,orbitArrived:0,orbitRetry:null,shots:0,chase:null,chaseFails:new Map(),lockBy:null,stillKey:null,stillSince:0,posKey:null,keySince:0,targetDist:null,
    names:new Set(names)}};
  const document={hidden:false,activeElement:null,elementFromPoint:(x,y)=>elementAt?elementAt(x,y,{canvas,host}):canvas,querySelectorAll:()=>[canvas]};
  const send=(h,build)=>{const ints=[];const w={int(v){ints.push(v);return w;},str(v){ints.push(v);return w;}};build(w);sent.push({h,ints});};
  const params=['AC','S','W','document','MOUSE','PLW','ui','plwCanvas','plwAltura','connected','send','OUT','dvBloqueado','cliqueNoJogo','renderAc','sleep','getComputedStyle'];
  const dvBloqueado=()=>{const b=new Set();for(const [id,u] of S.floorObs.units)if(id!==S.floorObs.me)b.add(u.x+','+u.y);return b;};
  const api=new Function(...params,bbCode+'\nreturn {bbCheck,bbMouseClickTick,bbMoving,bbKeepWalking,bbTrackStill,bbMouseTarget,bbOwnUnit};')(
    AC,S,{},document,MOUSE,PLW,{host},()=>canvas,()=>0,()=>true,send,OUT,dvBloqueado,(x,y)=>{clicks.push({x,y});return true;},()=>{},async()=>{},()=>({visibility:'visible'}));
  return {...api,AC,S,PLW,MOUSE,sent,clicks,me:S.floorObs.units.get(1),alvo:S.floorObs.units.get(5),bb:AC.bb};
}
// Pé do avatar na câmera do teste: x = 400 + 32*(x-y); y = 100 + 32*((x+y)/2 - z)
const foot=(x,y,z=0)=>({x:400+32*(x-y),y:100+32*((x+y)/2-z)});

test('mouse sobre um adversário longe fixa a mira mesmo sem o renderizador do Nitro',()=>{
  const f=foot(8,8);
  const w=world({mouse:{x:f.x,y:f.y-40,t:1}});
  w.bbCheck();
  assert.equal(w.bb.focusId,5);
  assert.equal(w.bb.lockBy,'mouse');
  assert.match(w.bb.status,/aproximando/);
});

test('alvo longe: anda até o bloco livre vizinho mais perto, sem reenviar à toa',()=>{
  const f=foot(8,8);
  const w=world({mouse:{x:f.x,y:f.y-40,t:1}});
  w.bbCheck();
  const t=Date.now();
  w.bbMouseClickTick(w.bb,t);
  assert.deepEqual(w.sent.at(-1),{h:OUT.WALK,ints:[7,7]});
  w.me.st='/mv 3,3,0.0/';w.me.t=t;
  w.bbMouseClickTick(w.bb,t+100);
  assert.equal(w.sent.length,1,'andando para o mesmo bloco não reenvia');
  w.alvo.x=9;w.alvo.y=5;
  w.bbMouseClickTick(w.bb,t+400);
  assert.deepEqual(w.sent.at(-1).ints,[8,4],'alvo mudou: novo destino');
});

test('perto: tracking contínuo sem pausa automática; trava manual respeitada',()=>{
  const f=foot(8,8);
  const w=world({mouse:{x:f.x,y:f.y-40,t:1}});
  Object.assign(w.me,{x:7,y:7,dir:2,st:'',t:Date.now()});
  w.bbCheck();
  assert.equal(w.sent.at(-1).h,OUT.LOOK);
  const t=Date.now();
  w.bbMouseClickTick(w.bb,t);
  assert.ok(w.clicks.length>=1);
  assert.equal(w.bb.holdUntil,0,'clique automático não trava');
  const before=w.clicks.length;
  w.bbMouseClickTick(w.bb,t+30);
  assert.ok(w.clicks.length>before,'não espera confirmação de chegada');
  w.bb.holdUntil=t+380;
  const paused=w.clicks.length;
  w.bbMouseClickTick(w.bb,t+200);
  assert.equal(w.clicks.length,paused);
  w.bbMouseClickTick(w.bb,t+381);
  assert.ok(w.clicks.length>paused);
});

test('"mv" antigo não prende o boneco e destino manual sem caminho é liberado',()=>{
  const w=world();
  const t=Date.now();
  w.me.st='/mv 3,3,0.0/';w.me.t=t-2000;
  assert.equal(w.bbMoving(w.me,t),false);
  w.me.t=t;assert.equal(w.bbMoving(w.me,t),true);
  w.me.st='';
  w.bb.groundWalk={x:11,y:11,room:1,t:t-2000};
  w.bbTrackStill(w.bb,w.me,t-1000);
  assert.equal(w.bbKeepWalking(w.bb,w.me,t),null);
  assert.equal(w.bb.groundWalk,null);
});

test('sem mouse: nick escolhido em qualquer distância; aleatório só dentro do alcance',()=>{
  const nick=world({random:false,names:['alvo'],mouse:{x:10,y:10,t:1}});
  nick.bbCheck();
  assert.equal(nick.bb.focusId,5);assert.equal(nick.bb.lockBy,'nick');
  const any=world({random:true,mouse:{x:10,y:10,t:1}});
  any.bbCheck();
  assert.equal(any.bb.focusId,null);
  Object.assign(any.alvo,{x:4,y:4});
  any.bbCheck();
  assert.equal(any.bb.focusId,5);assert.equal(any.bb.lockBy,'auto');
  Object.assign(any.alvo,{x:10,y:10});
  any.bbCheck();
  assert.equal(any.bb.focusId,null,'escolha automática se solta fora do alcance');
});

test('painel do CobraTools por cima do quarto nunca escolhe alvo',()=>{
  const f=foot(8,8);
  const w=world({mouse:{x:f.x,y:f.y-40,t:1},elementAt:(x,y,{host})=>host});
  w.bbCheck();
  assert.equal(w.bb.focusId,null);
});

test('renderizador do Nitro tem prioridade sobre a câmera aprendida',()=>{
  const engine={activeRoomId:1,getActiveRoomInstanceRenderingCanvas:()=>({id:7,width:1000,height:800}),
    getRoomObjectBoundingRectangle:(room,id)=>id===5?{x:100,y:100,width:40,height:100}:null};
  const w=world({engine,cal:false,mouse:{x:120,y:150,t:1}});
  w.bbCheck();
  assert.equal(w.bb.focusId,5);
});

test('avatar próprio: usa o reconhecido pelo passo quando a conta ainda não está na lista',()=>{
  const w=world();
  w.S.me={id:99,name:'eu'};w.me.userId=1;w.me.name='';
  assert.equal(w.bbOwnUnit(),w.me);
  w.me.name='outro';
  assert.equal(w.bbOwnUnit(),null,'nick diferente da conta não vira o seu avatar');
});

test('cliques simulados no chão não viram movimento manual',()=>{
  assert.match(src,/if\(AC\.on&&AC\.modo==='bang'&&AC\.bb&&!AC\.bb\.clickDispatch\)\{/);
});

test('câmera do Bang Bang: aprende em silêncio e esquece quando a câmera muda',()=>{
  const code=section('  // câmera por mínimos quadrados','  function plwAltura(');
  let mouse={mx:0,my:0},logs=0;
  const PLW={cal:{}};
  const learn=new Function('PLW','plwMouse','plwLog','store','PLW_KEY',code+'\nreturn plwAmostraChao;')(PLW,()=>mouse,()=>{logs++;},{set(){}},'k');
  const click=(x,y,dx=0,dy=0)=>{const f=foot(x,y);mouse={mx:f.x+dx,my:f.y+dy};learn(1,x,y,0,true);};
  click(2,2,3,-2);click(6,3,-4,1);click(4,8,2,3);
  const cal=PLW.cal[1];
  assert.ok(Math.abs(cal.a-32)<1.5,'escala '+cal.a);
  assert.ok(Math.abs(cal.ox-400)<8&&Math.abs(cal.oy-100)<8);
  assert.equal(logs,0,'sem sonda no modo silencioso');
  mouse={mx:foot(5,5).x+300,my:foot(5,5).y};learn(1,5,5,0,true);
  assert.ok(cal.a>0,'um clique estranho não apaga');
  mouse={mx:foot(6,6).x+300,my:foot(6,6).y};learn(1,6,6,0,true);
  assert.equal(cal.a,null,'dois seguidos: câmera mudou');
});

test('câmera do Bang Bang não altera a calibração das paredes',()=>{
  const code=section('  // câmera por mínimos quadrados','  function plwAltura(');
  let mouse={mx:0,my:0},writes=0;
  const PLW={cal:{1:{a:32,ox:400,oy:100,smp:[]}},bbCal:{}};
  const learn=new Function('PLW','plwMouse','plwLog','store','PLW_KEY',code+'\nreturn plwAmostraChao;')(PLW,()=>mouse,()=>{},{set(){writes++;}},'k');
  for(const [x,y] of [[2,2],[6,3],[4,8]]){
    const f=foot(x,y);mouse={mx:f.x+100,my:f.y+50};learn(1,x,y,0,true,PLW.bbCal);
  }
  assert.equal(PLW.cal[1].ox,400);
  assert.equal(PLW.cal[1].oy,100);
  assert.ok(Math.abs(PLW.bbCal[1].ox-500)<1);
  assert.equal(writes,0);
});
