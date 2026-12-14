'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const range=(start,end)=>{
  const a=src.indexOf(start),b=src.indexOf(end,a);
  assert.ok(a>=0&&b>a,start);return src.slice(a,b);
};
const commandSource=range('  const COMMAND_CATALOG = [','  // Cobra Live:');
function setup({online=true,answers=[],confirm=true,sent=true}={}){
  const events=[];
  const W={prompt:()=>answers.shift()??null,confirm:msg=>{events.push(['confirm',msg]);return confirm;},open:(...args)=>events.push(['open',...args])};
  const action=async(...args)=>events.push(['action',...args]);
  const cmdpanel={hidden:true};
  const ui={root:{querySelector:q=>q==='.cmdpanel'?cmdpanel:null,querySelectorAll:()=>[],appendChild(){}}};
  // O envio real passa pelo campo de chat do jogo; aqui só registramos o texto entregue.
  const chat=async text=>{if(!sent)throw Error('chat indisponível');events.push(['send',text]);};
  const S={liberado:true,bloqueado:false,nivel:'total',ws:{},me:{id:1,name:'teste'},room:{id:7}};
  const fn=new Function('W','toast','connected','cnDigitou','cnDesliga','action','plwTroca','cnCreativeSend','ui','VERSION','S','cnLimite','sessionIdentitySeen','floorMaxBusy','cobraOpsState','cobraOpsRender','cobraStopGen','lastCommandAt','sleep','cobraEnableChatEnter','document','BUILDS',commandSource+';return {runCommandCatalog,commandKind,COMMAND_CATALOG};');
  const api=fn(W,(...args)=>events.push(['toast',...args]),()=>online,(...args)=>events.push(['digit',...args]),(...args)=>events.push(['off',...args]),action,()=>events.push(['mover']),async text=>{events.push(['send',text]);return sent;},ui,'3.1.7',S,(_,v)=>v,true,false,()=>[],()=>{},0,0,async()=>{},chat,{hidden:false},{list:[],sel:null});
  return {...api,events,ui,cmdpanel};
}
test('catálogo abre sem a função inexistente renderBanana, até offline',async()=>{
  const t=setup({online:false});
  await t.runCommandCatalog(':comandos');
  assert.equal(t.cmdpanel.hidden,false);
});
test('comandos de construção executam o caminho direto e validam número',async()=>{
  const t=setup({answers:['2,5']});
  await t.runCommandCatalog(':up número');
  assert.deepEqual(t.events,[['digit','up','2,5',true,true]]);
  const invalid=setup({answers:['abc']});
  await invalid.runCommandCatalog(':state número');
  assert.equal(invalid.events[0][0],'toast');
  assert.equal(invalid.events[0][2],true);
});
test('atalhos de floor e wired usam o dispatcher com autorização existente',async()=>{
  const t=setup();
  await t.runCommandCatalog(':floor');
  await t.runCommandCatalog(':bfloor');
  await t.runCommandCatalog(':wiredtool');
  assert.deepEqual(t.events,[['action','cnAbrirFloor'],['action','map'],['action','cnAbrirWired']]);
});
test('comando do hotel não promete execução e não confirma envio malsucedido',async()=>{
  const t=setup({sent:false});
  await t.runCommandCatalog(':wired');
  assert.deepEqual(t.events.map(e=>e[0]),['confirm','toast']);
  assert.match(t.events[1][1],/Erro no comando/);
  assert.equal(t.events[1][2],true);
  const recusado=setup({confirm:false});
  await recusado.runCommandCatalog(':wired');
  assert.deepEqual(recusado.events.map(e=>e[0]),['confirm']);
  const ok=setup();
  await ok.runCommandCatalog(':wired');
  assert.deepEqual(ok.events[1],['send',':wired']);
  assert.equal(ok.events[2][0],'toast');
  assert.match(ok.events[2][1],/Entregue ao chat/);
});
test('cancelamento de ação destrutiva e gerador sem projeto não enviam pacotes',async()=>{
  const t=setup({confirm:false,answers:['duque']});
  await t.runCommandCatalog(':eject username');
  assert.equal(t.events[0][0],'confirm');
  assert.equal(t.events.length,1);
  assert.equal(t.commandKind(':formas'),'local');
  await t.runCommandCatalog(':formas');
  assert.deepEqual(t.events[1],['action','cnAbrirConstrucoes']);
  assert.equal(t.events[2][0],'toast');
  assert.equal(t.events[2][2],true);
  assert.equal(t.events.some(e=>e[0]==='send'),false);
});
test('diagnóstico e versão funcionam sem conexão; todos os comandos são classificados',async()=>{
  const t=setup({online:false});
  await t.runCommandCatalog(':enviarlogs');
  await t.runCommandCatalog(':versao');
  assert.deepEqual(t.events[0],['action','diag']);
  assert.match(t.events[1][1],/3\.1\.7/);
  assert.ok(t.COMMAND_CATALOG.length>=80);
  assert.ok(t.COMMAND_CATALOG.every(([c])=>['local','native','hotel'].includes(t.commandKind(c))));
});
test('todos os identificadores estáticos de ação têm referência no dispatcher',()=>{
  const actionSource=range('  async function actionImpl(a, el) {','  function scheduleRender()');
  // O gerador usa Shadow DOM e um dispatcher próprio: não pertence à actionImpl.
  const generator=range('// GQ:EMBUTIDO:INICIO','// GQ:EMBUTIDO:FIM');
  const mainSource=src.replace(generator,'');
  const ids=[...new Set([...mainSource.matchAll(/data-a="([a-zA-Z0-9_]+)"/g)].map(m=>m[1]))];
  assert.ok(ids.includes('cnGQOpen'),'atalho do gerador deve continuar coberto');
  assert.ok(!ids.includes('quatro'),'ação interna do gerador não pertence ao dispatcher principal');
  assert.ok(ids.length>=170);
  // Pixel Art e Wired Visual têm dispatcher próprio, escolhido pelo prefixo.
  const proprios={bPx:range('  async function pxAction(a,el) {','  function buildPlanHtml('),wmVis:range('  function wvAction(a,el){','\n  }\n')};
  for(const [prefixo,corpo] of Object.entries(proprios)){
    assert.ok(actionSource.includes("a.startsWith('"+prefixo+"')"),prefixo);
    for(const id of ids.filter(i=>i.startsWith(prefixo))) assert.ok(corpo.includes("'"+id+"'"),id);
  }
  for(const id of ids.filter(i=>!Object.keys(proprios).some(p=>i.startsWith(p)))) assert.ok(actionSource.includes("'"+id+"'")||actionSource.includes('"'+id+'"'),id);
});
test('backup precisa ser salvo antes de solicitar recolhimento',()=>{
  assert.match(src,/if \(!cnCreativeBackup\(\)\) return;\s*if \(await cnCreativeSend\(':pickall'/);
});
test('boas-vindas dependem de identidade confirmada e conexão observada',()=>{
  const banner=range('  // Cobra Live:','  // Trava da versão');
  assert.match(banner,/sessionIdentitySeen && S\.me && S\.me\.name/);
  assert.match(banner,/S\.ws\.readyState === 1/);
  assert.match(banner,/if \(ready && !checking\)/);
  assert.match(banner,/prefers-reduced-motion/);
});
