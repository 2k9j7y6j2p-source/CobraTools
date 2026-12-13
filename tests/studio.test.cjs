'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const start=src.indexOf('  function npStudioUp('),end=src.indexOf('  function npStudioFits(',start);
assert.ok(start>=0&&end>start);
const up=new Function(src.slice(start,end)+'\nreturn npStudioUp;')();
test('altura absoluta e relativa ao piso',()=>{
  assert.equal(up(5,1,1,false,3),5);
  assert.equal(up(5,1,1,true,3),2);
  assert.equal(up(-2.123,1,1,true,1),-3.12);
});
test('estúdio não coloca sem confirmação do comando de altura',()=>{
  assert.ok(src.includes("if(!await p){toast('O hotel não confirmou a altura. Nada foi colocado.'"));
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
