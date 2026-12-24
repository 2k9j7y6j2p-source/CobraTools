'use strict';
const assert=require('node:assert/strict');
const G=require('../base.js');
for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor'])require('../'+f+'.js');
for(const [termo,perfil] of [['iluminação suave','suave'],['iluminação intensa','intensa'],['iluminação cinematográfica','cinematografica']]){
 const pedido='Casa moderna com jardim e '+termo+' e iluminação externa';
 const sp=G.interpretar(pedido);assert.equal(sp.iluminacao.perfil,perfil);assert.equal(sp.iluminacao.exterior,true);
 const r=G.gerar(pedido,{semente:42,tentativas:1});
 assert.ok(r.total>0&&r.total<=4000);
 assert.equal(r.relatorio.iluminacao.perfil,perfil);
 assert.equal(r.relatorio.iluminacao.total,r.plano.itens.filter(i=>i.grupo==='luz').length);
 assert.ok(r.plano.itens.every(i=>G.mobi(i.c)));
}
assert.equal(G.interpretar('Casa moderna').iluminacao,undefined);
console.log('Iluminação: interpretação, catálogo e orçamento.');
