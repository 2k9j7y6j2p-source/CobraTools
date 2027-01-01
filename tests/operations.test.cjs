'use strict';
const fs=require('node:fs');const assert=require('node:assert/strict');const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const start=src.indexOf('  let cobraStopGen=0;'),end=src.indexOf('  // Cobra Tools: tema local',start);
assert.ok(start>=0&&end>start);
test('central cancela atividades e gera invalidação de envios',()=>{
 const AC={on:true,modo:'colorindo'},RR={on:true,fila:[1]},CNC={comprando:true,pendente:7},CNA={modo:'colocando'},job={aborted:false},NP={at:{}},PLW={at:{}},CL={timer:1},CN={timer:{up:1}},WM={mode:'',step:''};let kickStopped=0;
 const args={AC,RR,CNC,CNA,job,NP,PLW,CL,CN,BUILDS:{queue:[1],pick:2},WM,wmReset:()=>{},cobraKickAllState:null,cobraKickAllStop:()=>{kickStopped++},cobraEnablePairBusy:false,catalogAreaBusy:false,cobraCatalogBusy:false,ui:null,acPara:()=>{AC.on=false},rrDesligar:()=>{RR.on=false;RR.fila=[]},cnaLimpa:()=>{},npEsquece:()=>{NP.at=null},plwEsquece:()=>{PLW.at=null},plwPinta:()=>{},colorLearnStop:()=>{CL.timer=null},clearTimeout:()=>{},toast:()=>{}};
 const api=new Function(...Object.keys(args),src.slice(start,end)+'\nreturn {state:cobraOpsState,stop:cobraStopTasks,gen:()=>cobraStopGen};')(...Object.values(args));
 assert.equal(api.state().length,7);api.stop();assert.equal(api.gen(),1);assert.equal(kickStopped,1);assert.equal(job.aborted,true);assert.equal(CNA.parar,true);assert.equal(CNC.pendente,null);assert.equal(AC.on,false);assert.equal(RR.on,false);assert.equal(NP.at,null);assert.equal(CL.timer,null);
});
test('posicionador não intercepta primeiro mobi do preenchimento',()=>{assert.ok(src.includes("CNA.modo === 'esperando' || !S.liberado"));assert.ok(src.includes("!CNA.keys.has(px+','+py)"));});
test('altura automática não solta pedido sem confirmação',()=>{const p=src.slice(src.indexOf('  function cnSegura('),src.indexOf('  // ---- 👁 Prévia do :up negativo'));assert.ok(p.includes('if(!await ok)'));assert.ok(p.includes('if(valid())solta()'));assert.ok(!p.includes('finally { solta()'));});
