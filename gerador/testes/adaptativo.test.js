'use strict';
const assert=require('node:assert/strict');
const G=require('../base.js');
for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor'])require('../'+f+'.js');
const casos=[['pouca decoração','minimal'],['decoração equilibrada','equilibrado'],['muito detalhada','detalhado'],['ultra detalhada','ultra']];
for(const [termo,perfil] of casos){
 const pedido='Casa moderna com '+termo;
 const sp=G.interpretar(pedido);assert.equal(sp.perfil,perfil);
 const a=G.gerar(pedido,{semente:42,tentativas:1}),b=G.gerar(pedido,{semente:42,tentativas:1});
 assert.ok(a.total>0&&a.total<=4000);assert.equal(a.relatorio.detalhamento.perfil,perfil);
 assert.equal(a.total,b.total);assert.deepEqual(a.copia.floor,b.copia.floor);
}
assert.equal(G.interpretar('Casa moderna').perfil,undefined);
console.log('Perfis adaptativos: interpretação, orçamento e reprodução.');
