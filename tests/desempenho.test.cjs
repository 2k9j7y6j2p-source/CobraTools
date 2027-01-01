'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const section=(a,b)=>{const x=src.indexOf(a),y=src.indexOf(b,x);assert.ok(x>=0&&y>x,a);return src.slice(x,y);};
test('planta: lida uma vez, cópia independente e só as últimas guardadas',()=>{
  const {linhasDaPlanta,planRows,PLANTAS}=new Function(section('  const PLANTAS = new Map();','  const samePlan')+'return {linhasDaPlanta,planRows,PLANTAS};')();
  const m='xXx\rx0A\r\nx1x\r';
  assert.deepEqual(planRows(m),['xxx','x0a','x1x']);assert.deepEqual(planRows(null),[]);
  assert.equal(linhasDaPlanta(m),linhasDaPlanta(m));assert.equal(linhasDaPlanta(m).cru[1][2],'A');
  planRows(m).push('estraga');assert.equal(planRows(m).length,3);
  for(let i=0;i<20;i++)planRows('x'+i);assert.equal(PLANTAS.size,4);
});
test('redesenho: pacotes seguidos viram um só e uma ação adianta o que estava esperando',()=>{
  const timers=[];let t=1000,renders=0;
  const api=new Function('ui','render','setTimeout','clearTimeout','Date','performance','let renderTimer=null;'+section('  function scheduleRender() {','  const describeMacro')+'return {scheduleRender,renderEm};')
    ({},()=>{renders++;},(f,ms)=>{const o={f,ms,vivo:true};timers.push(o);return o;},o=>{o.vivo=false;},{now:()=>t},{now:()=>0});
  for(let i=0;i<50;i++)api.renderEm(500);
  assert.equal(timers.length,1);assert.equal(timers[0].ms,500);
  api.scheduleRender();api.scheduleRender();
  assert.deepEqual(timers.map(o=>[o.ms,o.vivo]),[[500,false],[150,true]]);
  timers[1].f();assert.equal(renders,1);api.renderEm(500);assert.equal(timers.length,3);
});
test('imagens do chat: guarda 40 e nunca solta as da conversa aberta',()=>{
  let soltas=0;const IMGS=new Map(),id=i=>i.toString(16).padStart(16,'0');
  for(let i=0;i<60;i++)IMGS.set(id(i),{estado:'ok',bmp:{close(){soltas++;}}});
  new Function('IMGS','PV','CH','IMG_RE',section('  function imgLimite() {','  function chatCorpo')+'imgLimite();')
    (IMGS,{aba:0,msgs:{}},{msgs:[{texto:'foto [img:'+id(0)+']'}]},/\[img:([0-9a-f]{16})\]$/);
  assert.equal(IMGS.size,40);assert.equal(soltas,20);assert.ok(IMGS.has(id(0)));
});
