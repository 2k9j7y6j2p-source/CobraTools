'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const start=src.indexOf('  const colorKey =');
const end=src.indexOf('  function colorTile(',start);
assert.ok(start>=0&&end>start);
const {colorNext,colorRect,colorState}=new Function(src.slice(start,end)+'\nreturn {colorNext,colorRect,colorState};')();
const valid=(x,y)=>x>=0&&x<4&&y>=0&&y<3;
test('retângulo normaliza cantos e limita tamanho',()=>{
  assert.deepEqual(colorRect({x:3,y:2},{x:1,y:0}),{x:1,y:0,w:3,h:3});
  assert.throws(()=>colorRect({x:0,y:0},{x:10,y:10}));
});
test('só estados numéricos são aceitos',()=>{
  assert.equal(colorState({state:0}),'0');assert.equal(colorState({state:'5'}),'5');
  assert.equal(colorState({state:''}),null);assert.equal(colorState({state:'red'}),null);
});
test('não pisa em bloco correto quando há desvio',()=>{
  const cells=[{x:1,y:0,ok:true},{x:2,y:0,ok:false}];
  assert.deepEqual(colorNext({x:0,y:0},cells,new Set(),valid),{x:0,y:1});
});
test('sai do bloco errado para pisar novamente',()=>{
  assert.deepEqual(colorNext({x:1,y:1},[{x:1,y:1,ok:false}],new Set(),valid),{x:2,y:1});
});
test('respeita bloqueios e termina quando não há pendências',()=>{
  const cells=[{x:2,y:0,ok:false}];
  assert.equal(colorNext({x:0,y:0},cells,new Set(['1,0','0,1']),valid),null);
  assert.equal(colorNext({x:0,y:0},[{x:1,y:0,ok:true}],new Set(),valid),null);
});
