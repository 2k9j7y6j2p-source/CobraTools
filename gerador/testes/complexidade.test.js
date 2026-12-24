'use strict';
const assert=require('node:assert/strict');
const G=require('../base.js');
for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor'])require('../'+f+'.js');
const casos=[['arquitetura simples','simples'],['arquitetura sofisticada','sofisticada'],['arquitetura monumental','monumental'],['arquitetura extremamente complexa','extrema']];
for(const [termo,nivel] of casos){
 const pedido='Casa moderna com '+termo+' e poucos mobis';
 const spec=G.interpretar(pedido);
 assert.equal(spec.complexidade,nivel);
 assert.equal(spec.perfil,'minimal');
 assert.ok(G.candidatosComplexidade(spec).length);
 const r=G.gerar(pedido,{semente:42,tentativas:3});
 assert.ok(r.total>0&&r.total<=4000);
 assert.equal(r.relatorio.complexidade.nivel,nivel);
 assert.equal(r.relatorio.complexidade.arquetipo,r.plano.arquetipo);
 assert.ok(r.plano.itens.every(i=>G.mobi(i.c)));
}
assert.deepEqual(G.candidatosComplexidade({complexidade:'simples',andares:1}),['retangulo']);
assert.ok(!G.candidatosComplexidade({complexidade:'extrema',andares:1}).includes('mezanino'));
assert.equal(G.interpretar('Casa moderna').complexidade,undefined);
console.log('Complexidade: interpretação, geometria, catálogo e orçamento.');
