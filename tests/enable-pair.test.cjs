'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const lo=src.indexOf('  let cobraEnablePairBusy = false;');
const hi=src.indexOf('  async function cnCreativeSend',lo);
assert.ok(lo>=0&&hi>lo);
function setup(options={}){
  let now=1000;
  const S={ws:{},me:{id:5},room:{id:7},liberado:true,bloqueado:false,mutedUntil:options.muted?2000:0};
  const calls=[], waits=[], notices=[];
  const button={disabled:false,textContent:''};
  const ui={root:{querySelector:()=>button}};
  const sleep=async ms=>{waits.push(ms);now+=ms;if(ms===200){if(options.changeRoom)S.room.id=8;if(options.muteAfterFirst)S.mutedUntil=3000;if(options.stop)api.stop();if(options.otherCommand)api.other();}};
  const send=(_,build)=>{let command;const w={str(s){command=s;return this;},int(){return this;}};build(w);calls.push({command,at:now});};
  const names=['S','ui','connected','sessionIdentitySeen','floorMaxBusy','document','Date','sleep','send','OUT','toast','cobraOpsRender','initialLast','externalBusy'];
  const api=new Function(...names,'let lastCommandAt=initialLast;let cobraStopGen=0;'+src.slice(lo,hi)+'\nfunction cobraOpsState(){return externalBusy?["Wired"]:cobraEnablePairBusy?["Efeitos 24 + 25"]:[];} return {run:cobraEnablePair,stop:()=>cobraStopGen++,other:()=>{lastCommandAt=Date.now();}};')(S,ui,()=>true,true,false,{hidden:false},{now:()=>now},sleep,send,{CHAT:1},m=>notices.push(m),()=>{},options.recent?900:0,!!options.busy);
  return {api,calls,waits,button,notices};
}
test('um clique envia apenas os efeitos 24 e 25 em ordem, com 200 ms de intervalo',async()=>{
  const t=setup();await t.api.run();
  assert.deepEqual(t.calls,[{command:':enable 24',at:1000},{command:':enable 25',at:1200}]);
  assert.deepEqual(t.waits,[200]);assert.equal(t.button.disabled,false);
});
test('cliques repetidos durante o envio não duplicam os comandos',async()=>{
  const t=setup();const pending=t.api.run();assert.equal(t.button.disabled,true);await t.api.run();await pending;assert.equal(t.calls.length,2);
});
test('respeita o intervalo normal antes do primeiro efeito',async()=>{
  const t=setup({recent:true});await t.api.run();assert.deepEqual(t.waits,[800,200]);assert.equal(t.calls[1].at-t.calls[0].at,200);
});
test('não envia com chat bloqueado ou outra atividade em execução',async()=>{
  for(const opt of [{muted:true},{busy:true}]){const t=setup(opt);await assert.rejects(t.api.run());assert.equal(t.calls.length,0);}
});
test('cancela segundo efeito se quarto mudar, houver mute, parada ou outro comando',async()=>{
  for(const opt of [{changeRoom:true},{muteAfterFirst:true},{stop:true},{otherCommand:true}]){const t=setup(opt);await assert.rejects(t.api.run());assert.equal(t.calls.length,1);assert.equal(t.button.disabled,false);assert.equal(t.notices.length,0);}
});
test('botão na aba Comandos está vinculado ao atalho',()=>{
  assert.ok(src.includes('data-a="cnbEnablePair"'));assert.ok(src.includes("if (a === 'cnbEnablePair') { await cobraEnablePair(); return; }"));
});
