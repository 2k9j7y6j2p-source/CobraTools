'use strict';
const assert=require('node:assert/strict');
const G=require('../base.js');
for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor'])require('../'+f+'.js');
const salas=['a','b'].map(id=>({id,andar:0,ret:{w:5,h:5}}));
const spec={andares:1,comodos:[{qtd:2}]};
const p={salas,conexoes:[{a:'a',b:'b',largura:2}]};
assert.equal(G.avaliarEspaco(p,spec).circulacao,100);
assert.ok(G.avaliarEspaco({...p,conexoes:[]},spec).nota<G.avaliarEspaco(p,spec).nota);
assert.equal(G.avaliarEspaco({...p,fechada:true},spec).aplicavel,false);
for(const pedido of ['Casa moderna','Casa moderna com cozinha integrada','Mansão de 3 andares']){
 const r=G.gerar(pedido,{semente:42,tentativas:1});
 assert.ok(r.total>0&&r.total<=4000);
 assert.ok(r.relatorio.espaco.nota>=0&&r.relatorio.espaco.nota<=100);
}
console.log('Avaliação espacial: conexões, integração e orçamento.');
