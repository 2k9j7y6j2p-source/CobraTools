'use strict';
const fs=require('node:fs');const assert=require('node:assert/strict');const {test}=require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const a=src.indexOf('  function buildCells('),b=src.indexOf('  function buildSaveVariant(',a);
const S={furni:{floor:new Map([[1,{xdim:2,ydim:1}],[2,{xdim:1,ydim:1}]])}};
const f0=src.indexOf('  function footprintOf('),f1=src.indexOf('  // ---- planta do quarto',f0);
const api=new Function('S',src.slice(f0,f1)+src.slice(a,b)+'\nreturn {buildTransform,buildGenerate,buildDimensions};')(S);
test('rotação de retângulo usa o contorno inteiro e preserva original',()=>{
 const original={items:[{spriteId:1,dx:0,dy:0,rot:0,rz:1,state:'2'},{spriteId:2,dx:2,dy:1,rot:0,rz:0}]};
 const result=api.buildTransform(original,'r90');
 assert.equal(result.w,2);assert.equal(result.h,3);
 assert.deepEqual(result.items[0],{spriteId:1,dx:1,dy:0,rot:2,rz:1,state:'2'});
 assert.equal(original.items[0].rot,0);
 let cur=original;for(let i=0;i<4;i++)cur=api.buildTransform(cur,'r90');
 assert.deepEqual(cur.items,original.items);
});
test('espelho mantém direção e usa largura inteira do mobi',()=>{
 const b={items:[{spriteId:1,dx:0,dy:0,rot:0,rz:0},{spriteId:2,dx:3,dy:0,rot:0,rz:0}]};
 const c=api.buildTransform(b,'mx');assert.equal(c.items[0].dx,2);assert.equal(c.items[1].dx,0);
 assert.deepEqual(api.buildTransform(c,'mx').items,b.items);
});
test('gerador produz escada, plataforma, contorno, parede e pilar',()=>{
 const mat={spriteId:2,rot:0,state:'1'};
 const stair=api.buildGenerate(mat,'stairs',3,4,.5,2);
 assert.equal(stair.items.length,12);assert.equal(stair.items[11].rz,1.5);
 assert.equal(api.buildGenerate(mat,'platform',3,4,.5,2).items.length,12);
 assert.equal(api.buildGenerate(mat,'outline',4,4,.5,2).items.length,12);
 assert.equal(api.buildGenerate(mat,'wall',4,2,.5,3).items.length,12);
 assert.equal(api.buildGenerate(mat,'pillar',4,2,.5,3).items[2].rz,1);
});
test('gerador rejeita dimensões e materiais fora dos limites',()=>{
 assert.throws(()=>api.buildGenerate({spriteId:1,rot:0},'stairs',3,4,.5,2));
 assert.throws(()=>api.buildGenerate({spriteId:2,rot:0},'platform',30,30,.5,2));
 assert.throws(()=>api.buildGenerate({spriteId:2,rot:0},'stairs',1,30,10,2));
 assert.throws(()=>api.buildTransform({items:[{spriteId:99,dx:0,dy:0,rot:0}]},'r90'));
});
