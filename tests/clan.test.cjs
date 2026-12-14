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
