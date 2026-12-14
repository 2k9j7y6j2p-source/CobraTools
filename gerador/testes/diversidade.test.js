'use strict';
const assert=require('node:assert/strict');
const G=require('../base.js');
for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor'])require('../'+f+'.js');
for(const tipo of Object.keys(G.TIPOS)){
 const pool=G.candidatosTipo({tipo,andares:1});
 assert.ok(pool.length>=2,tipo);
 assert.ok(pool.every(a=>G.ARQUETIPOS.includes(a)&&!['mezanino','abraco'].includes(a)),tipo);
}
assert.ok(G.candidatosTipo({tipo:'castelo',andares:1}).includes('torres'));
assert.ok(!G.candidatosTipo({tipo:'castelo',andares:1}).includes('retangulo'));
assert.deepEqual(G.candidatosTipo({tipo:'casa',andares:1,complexidade:'simples'}),['retangulo']);
for(const pedido of ['Casa moderna','Castelo medieval','Mansão de luxo']){
 const spec=G.interpretar(pedido), pool=G.candidatosTipo(spec), formas=new Set();
 for(let seed=1;seed<=12;seed++){
  const p=G.planta(spec,G.sorteio(seed));
  assert.ok(pool.includes(p.arquetipo),pedido);
  formas.add(p.arquetipo);
  assert.equal(p.assinatura,G.planta(spec,G.sorteio(seed)).assinatura);
 }
 assert.ok(formas.size>1,pedido+' sem diversidade');
}
const spec=G.interpretar('Casa moderna em U');
assert.equal(G.planta(spec,G.sorteio(42)).arquetipo,'U');
console.log('Diversidade: tipos, formas, sementes e geometria explícita.');
