'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const start=src.indexOf('  function npStudioUp('),end=src.indexOf('  function npStudioFits(',start);
assert.ok(start>=0&&end>start);
const up=new Function(src.slice(start,end)+'\nreturn npStudioUp;')();
test('altura absoluta e relativa ao piso',()=>{
  assert.equal(up(5,1,1,false,3),5);
  assert.equal(up(5,1,1,true,3),2);
  assert.equal(up(-2.123,1,1,true,1),-3.12);
});
test('estúdio não coloca sem confirmação do comando de altura',()=>{
  assert.ok(src.includes("toast('O hotel não confirmou a altura. Nada foi colocado.'"));
  assert.ok(src.includes("if(at.studio){npStudioCommit(at);return;}"));
});
test('demonstração observa sem enviar comandos',()=>{
  const body=src.slice(src.indexOf('  function colorLearnState('),src.indexOf('  function renderColorindo()'));
  assert.ok(body.includes('CL.events.push'));
  assert.ok(!body.includes('send('));
});

test('observador diferencia estados textuais e listas de valores',()=>{
  const start=src.indexOf('  function colorLearnState('),end=src.indexOf('  function colorLearnCapture(',start);
  const read=new Function(src.slice(start,end)+'\nreturn colorLearnState;')();
  assert.ok(read({state:'red'})!==read({state:'blue'}));
  assert.ok(read({state:'',stuff:{type:5,values:[0,1]}})!==read({state:'',stuff:{type:5,values:[1,0]}}));
});

test('confirmação da colocação exige identificação',()=>{
  const start=src.indexOf('  function npStudioMatch('),end=src.indexOf('  async function npStudioCommit(',start);
  const match=new Function(src.slice(start,end)+'\nreturn npStudioMatch;')();
  const target={x:2,y:4},old=new Set([100]);
  assert.equal(match({id:9,sprite:7},{id:101,ownerId:3,spriteId:7,x:2,y:4},target,old,3),true);
  assert.equal(match({id:9,sprite:7},{id:101,ownerId:4,spriteId:7,x:2,y:4},target,old,3),false);
});
test('modo espacial tem prioridade e mantém Z durante o deslocamento',()=>{
  assert.ok(src.includes("NP.modo!=='studio' && CN.modo && CN.clique"));
  const start=src.indexOf('  function npStudioMoveTo('),end=src.indexOf('  function npStudioReset(',start);
  const move=new Function('npStudioFits','npAltura','npStudioUp','macro','tileHeight','S','outOfReach','toast','npDesenha',src.slice(start,end)+'\nreturn npStudioMoveTo;')(()=>true,()=>6,up,()=>({placeRel:true}),()=>3,{room:{heightmap:'012'}},()=>false,()=>{},()=>{});
  const at={x:0,y:0,rot:0,up:6};assert.equal(move(at,2,1,2),true);assert.equal(at.up,3);assert.equal(at.x,2);assert.equal(at.rot,2);
});
