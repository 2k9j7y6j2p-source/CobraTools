'use strict';
const fs=require('node:fs');const assert=require('node:assert/strict');const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
test('régua calcula diferenças assinadas e distância na grade',()=>{
 const a=src.indexOf('  function cnRulerDelta('),b=src.indexOf('  function cnRulerSet(',a);
 const delta=new Function('round',src.slice(a,b)+'\nreturn cnRulerDelta;')(v=>Math.round(v*100)/100);
 assert.deepEqual(delta({x:1,y:5,floor:2,top:3.2},{x:4,y:3,floor:1,top:5.4}),{dx:3,dy:-2,tiles:5,floor:-1,top:2.2});
});
test('planejamento soma materiais por sprite, mesmo com estados distintos',()=>{
 const a=src.indexOf('  function buildSupply('),b=src.indexOf('  function buildCheck(',a);
 const calc=new Function(src.slice(a,b)+'\nreturn buildSupply;')();
 const bld={items:[{spriteId:3,state:1},{spriteId:3,state:2},{spriteId:4}]};
 assert.deepEqual(calc(bld,2,new Map([[3,3]]),true),[{spriteId:3,need:4,have:3,missing:1},{spriteId:4,need:2,have:0,missing:2}]);
 assert.equal(calc(bld,2,new Map(),false)[0].missing,null);
});
test('espaço real inclui mobis largos e não aceita fora da planta',()=>{
 const a=src.indexOf('  function buildDimensions('),b=src.indexOf('  // Transformações locais dos projetos:',a);
 const dims=new Function('buildCells',src.slice(a,b)+'\nreturn buildDimensions;')(()=>[[0,0],[1,0],[1,1]]);
 assert.deepEqual(dims({}),{w:2,h:2});
 const c=src.indexOf('  function buildFits('),d=src.indexOf('  function buildFit(',c);
 const fits=new Function(src.slice(c,d)+'\nreturn buildFits;')();
 assert.equal(fits([[0,0],[1,0]],0,0,['00']),true);assert.equal(fits([[0,0],[1,0]],1,0,['00']),false);assert.equal(fits([[0,0]],-1,0,['00']),false);assert.equal(fits([],0,0,['00']),false);
});
test('compras de construção são opt-in e fila é invalidada na parada',()=>{
 assert.ok(src.includes("buyMode: opts.buy?'always':'never'"));assert.ok(src.includes('BUILDS.queue.length=0;BUILDS.pick=null'));assert.ok(src.includes('if(!check.ok){toast(check.reason'));
});
