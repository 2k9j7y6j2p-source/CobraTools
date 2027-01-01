'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const lo=src.indexOf('  let cobraEnablePairBusy = false,');
const hi=src.indexOf('  async function cnCreativeSend',lo);
assert.ok(lo>=0&&hi>lo);
function setup(options={}){
  let now=1000;
  const S={ws:{},me:{id:5},room:{id:7},liberado:true,bloqueado:false,mutedUntil:options.muted?2000:0};
  const calls=[], waits=[], notices=[], inputs=[];
  const button={disabled:false,textContent:'',setAttribute(k,v){this[k]=v;}};
  const ui={root:{querySelector:()=>button}};
  const chat={value:options.draft?'mensagem minha':'',parentElement:{dataset:{value:options.draft?'mensagem minha':''}},focus(){},dispatchEvent(e){
    assert.equal(e.key,'Enter');calls.push({command:this.value,at:now});
    if(!options.noClear){this.value='';if(!options.staleClear)this.parentElement.dataset.value='';}
  }};
  const sleep=async ms=>{waits.push(ms);now+=ms;
    if(options.limit && calls.length>=options.limit)api.run();
    if(calls.length===1){if(options.changeRoom)S.room.id=8;if(options.muteAfterFirst)S.mutedUntil=3000;if(options.stop)api.stop();if(options.otherCommand)api.other();}
  };
  const names=['S','ui','connected','sessionIdentitySeen','floorMaxBusy','document','Date','sleep','toast','cobraOpsRender','initialLast','externalBusy','floorMaxFind','floorMaxVisible','floorMaxSetInput','W'];
  const api=new Function(...names,'let lastCommandAt=initialLast;let cobraStopGen=0;'+src.slice(lo,hi)+'\nfunction cobraOpsState(){return externalBusy?["Wired"]:cobraEnablePairBusy?["Efeitos 24 + 25"]:[];} return {run:cobraEnablePair,stop:()=>cobraStopGen++,other:()=>{lastCommandAt=Date.now();}};')(S,ui,()=>true,true,false,{hidden:false},{now:()=>now},sleep,m=>notices.push(m),()=>{},options.recent?900:0,!!options.busy,()=>options.noInput?null:chat,()=>true,(el,value)=>{el.value=value;if(!options.staleInput)el.parentElement.dataset.value=value;inputs.push(value);},{KeyboardEvent:class{constructor(type,props){Object.assign(this,props);}}});
  return {api,calls,waits,button,notices,inputs,chat};
}
test('cada efeito tem seu próprio texto e Enter nativo, separados por 200 ms, e repete até parar',async()=>{
  const t=setup({limit:4});await t.api.run();
  assert.deepEqual(t.calls.map(c=>c.command),[':enable 24',':enable 25',':enable 24',':enable 25']);
  assert.equal(t.calls[1].at-t.calls[0].at,200);assert.equal(t.calls[3].at-t.calls[2].at,200);
  assert.ok(t.calls[2].at-t.calls[1].at>=900);
  assert.deepEqual(t.inputs,[':enable 24',':enable 25',':enable 24',':enable 25']);
  assert.equal(t.chat.value,'');assert.equal(t.button.disabled,false);
  assert.ok(!src.slice(lo,hi).includes('send(OUT.CHAT'));
});
test('segundo clique para sem criar outro ciclo',async()=>{
  const t=setup();const pending=t.api.run();assert.equal(t.button.disabled,false);
  assert.equal(t.button['aria-pressed'],'true');await t.api.run();await pending;
  assert.equal(t.calls.length,0);assert.equal(t.button['aria-pressed'],'false');
});
test('respeita o intervalo normal antes do primeiro efeito',async()=>{
  const t=setup({recent:true,limit:2});await t.api.run();assert.equal(t.waits[0],800);assert.equal(t.calls[1].at-t.calls[0].at,200);
});
test('não envia com chat bloqueado, ocupado ou outra atividade em execução',async()=>{
  for(const opt of [{muted:true},{busy:true},{draft:true},{noInput:true}]){const t=setup(opt);await assert.rejects(t.api.run());assert.equal(t.calls.length,0);if(opt.draft)assert.equal(t.chat.value,'mensagem minha');}
});
test('cancela segundo efeito se quarto mudar, houver mute ou outro comando',async()=>{
  for(const opt of [{changeRoom:true},{muteAfterFirst:true},{otherCommand:true}]){const t=setup(opt);await assert.rejects(t.api.run());assert.equal(t.calls.length,1);assert.equal(t.button.disabled,false);}
});
test('central ou botão interrompe antes do próximo Enter',async()=>{
  for(const opt of [{stop:true},{limit:1}]){const t=setup(opt);await t.api.run();assert.equal(t.calls.length,1);assert.equal(t.button.disabled,false);assert.equal(t.chat.value,'');}
});
test('sem confirmação de limpeza do chat não envia o segundo efeito',async()=>{
  const t=setup({noClear:true});await assert.rejects(t.api.run());assert.equal(t.calls.length,1);
});
test('botão na aba Comandos está vinculado ao atalho',()=>{
  assert.ok(src.includes('data-a="cnbEnablePair"'));assert.ok(src.includes("if (a === 'cnbEnablePair') { await cobraEnablePair(); return; }"));
});

test('cliente real: não envia Enter sem confirmar data-value do React',async()=>{
  const t=setup({staleInput:true});await assert.rejects(t.api.run());assert.equal(t.calls.length,0);
});
test('cliente real: não avança enquanto data-value continuar com o comando anterior',async()=>{
  const t=setup({staleClear:true});await assert.rejects(t.api.run());assert.equal(t.calls.length,1);
});
