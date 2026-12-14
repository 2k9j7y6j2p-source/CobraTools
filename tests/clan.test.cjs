'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const code=script.slice(script.indexOf('  const COBRA_GROUP_ID'),script.indexOf('  function cobraIntro(replay'));
const saved=new Map(), sent=[], timers=[], nodes={};
const state={me:{id:5},ws:{},liberado:true,bloqueado:false};
const context={S:state,sessionIdentitySeen:true,document:{hidden:false},entryIntroReady:true,
  store:{get:k=>saved.get(k),set:(k,v)=>saved.set(k,v)},connected:()=>true,
  ui:{root:{querySelector:k=>nodes[k]??={}}},toast(){},
  setTimeout:fn=>timers.push(fn),send:(id,f)=>f({int:value=>sent.push([id,value])})};
vm.runInNewContext(code,context);
const sync=context.cobraGroupSync,choice=context.cobraGroupChoice;
const flush=()=>{while(timers.length)timers.shift()();};
sync();flush();assert.equal(sent.length,0);assert.equal(nodes['.cd-group-invite'].hidden,false);
choice(false);sync();flush();assert.equal(sent.length,0);assert(nodes['.cd-group-invite'].hidden);
state.me.id=6;sync();assert(!nodes['.cd-group-invite'].hidden);
context.sessionIdentitySeen=false;choice(true);assert.equal(sent.length,0);
context.sessionIdentitySeen=true;choice(true);sync();flush();assert.deepEqual(sent,[[998,585560]]);
state.ws={};sync();flush();assert.equal(sent.length,1);
state.me.id=7; saved.set(context.cobraGroupKey(),true);sync();sync();context.document.hidden=true;flush();assert.equal(sent.length,1);
context.document.hidden=false;sync();flush();assert.deepEqual(sent,[[998,585560],[998,585560]]);
state.me.id=8;saved.set(context.cobraGroupKey(),true);sync();state.me.id=9;flush();assert.equal(sent.length,2);
console.log('Clã: consentimento, conta, aba oculta, reconexão, duplicatas e favorito separado OK.');

// Consentimento expresso para as duas solicitações, inclusive a troca de favorito.
const questions=[];
let accept=false;
context.W={confirm:message=>{questions.push(message);return accept;}};
const account=id=>{state.me.id=id;state.ws={};sync();};
const clear=()=>{flush();sent.length=0;};
clear();
account(10);
choice(true,true);flush();
assert.match(questions.at(-1),/585560.*substitui/i);
assert.equal(saved.get(context.cobraGroupKey()),undefined);
assert.equal(sent.length,0);
accept=true;
choice(true,true);sync();sync();flush();
assert.deepEqual(sent,[[998,585560],[3549,585560]]);
assert(nodes['.cd-group-invite'].hidden);
state.ws={};sync();flush();assert.equal(sent.length,2);
clear();
account(11);
choice(true,true);choice(false);flush();
assert.deepEqual(sent,[[998,585560]]);
clear();
account(12);
choice(true,true);account(13);flush();
assert.deepEqual(sent,[[998,585560]]);
clear();
account(14);
choice(true,true);context.document.hidden=true;flush();context.document.hidden=false;sync();flush();
assert.deepEqual(sent,[[998,585560]]);
clear();
account(15);
choice(true,true);state.ws={};sync();flush();assert.deepEqual(sent,[[998,585560]]);
clear();
// Exercita o tratamento real dos eventos do hotel em uma sessão simulada.
const eventBlock=script.slice(script.indexOf('  function onPacket(header, body, ws) {'),script.indexOf('    S.stats.packets++;',script.indexOf('  function onPacket(header, body, ws) {')));
vm.runInNewContext(eventBlock+'}',context);
for (const header of [762,1180]){
  account(header);
  choice(true,true);context.onPacket(header,[],state.ws);flush();
  assert.deepEqual(sent,[[998,585560]]);
  assert.match(nodes['.cd-group-status'].textContent,/Favoritar agora/);
  context.cobraFavoriteNow();context.cobraFavoriteNow();flush();
  assert.deepEqual(sent,[[998,585560],[3549,585560]]);
  clear();
}
account(16);
accept=false;context.cobraFavoriteNow();assert.equal(sent.length,0);
accept=true;context.cobraFavoriteNow();sync();flush();
assert.deepEqual(sent,[[3549,585560]]);
assert(nodes['.cd-group-invite'].hidden);
clear();
account(17);
const original=context.send;
context.send=()=>{throw Error('offline');};
choice(true,true);flush();context.send=original;
assert.match(nodes['.cd-group-status'].textContent,/Falha ao enviar/);
assert.equal(saved.get(context.cobraGroupKey()+'.sent'),undefined);
assert.equal(sent.length,0);
account(18);
choice(true);flush();assert.deepEqual(sent,[[998,585560]]);
console.log('Clã: convite conjunto, cancelamento, troca de conta, falha, aprovação pendente e favorito manual OK.');
