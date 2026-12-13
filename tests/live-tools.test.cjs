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
  const ui={root:{querySelector:()=>null,querySelectorAll:()=>[],appendChild(){}},cnpanel:{hidden:true}};
  const fn=new Function('W','toast','connected','cnDigitou','cnDesliga','action','plwTroca','cnCreativeSend','ui','VERSION',commandSource+';return {runCommandCatalog,commandKind,COMMAND_CATALOG};');
  const api=fn(W,(...args)=>events.push(['toast',...args]),()=>online,(...args)=>events.push(['digit',...args]),(...args)=>events.push(['off',...args]),action,()=>events.push(['mover']),async text=>{events.push(['send',text]);return sent;},ui,'3.1.7');
  return {...api,events,ui};
}
test('catálogo abre sem a função inexistente renderBanana, até offline',async()=>{
  const t=setup({online:false});
  await t.runCommandCatalog(':comandos');
  assert.equal(t.ui.cnpanel.hidden,false);
  assert.equal(t.ui.cntab,'comandos');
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
  assert.deepEqual(t.events,[['send',':wired']]);
  const ok=setup();
  await ok.runCommandCatalog(':wired');
  assert.equal(ok.events[1][0],'toast');
  assert.match(ok.events[1][1],/Enviado ao hotel/);
});
test('cancelamento de ação destrutiva e comando não integrado não enviam pacotes',async()=>{
  const t=setup({confirm:false,answers:['duque']});
  await t.runCommandCatalog(':eject username');
  assert.equal(t.events[0][0],'confirm');
  assert.equal(t.events.length,1);
  assert.equal(t.commandKind(':formas'),'manual');
  await t.runCommandCatalog(':formas');
  assert.equal(t.events[1][0],'toast');
  assert.equal(t.events.some(e=>e[0]==='send'),false);
});
test('diagnóstico e versão funcionam sem conexão; todos os comandos são classificados',async()=>{
  const t=setup({online:false});
  await t.runCommandCatalog(':enviarlogs');
  await t.runCommandCatalog(':versao');
  assert.deepEqual(t.events[0],['action','diag']);
  assert.match(t.events[1][1],/3\.1\.7/);
  assert.ok(t.COMMAND_CATALOG.length>=80);
  assert.ok(t.COMMAND_CATALOG.every(([c])=>['local','manual','hotel'].includes(t.commandKind(c))));
});
test('todos os identificadores estáticos de ação têm referência no dispatcher',()=>{
  const actionSource=range('  async function actionImpl(a, el) {','  function scheduleRender()');
  const ids=[...new Set([...src.matchAll(/data-a="([a-zA-Z0-9_]+)"/g)].map(m=>m[1]))];
  assert.ok(ids.length>=170);
  for(const id of ids) assert.ok(actionSource.includes("'"+id+"'")||actionSource.includes('"'+id+'"'),id);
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
