const assert=require('node:assert/strict');
const G=require('../base.js');require('../kit.js');require('../arquitetura.js');require('../texto.js');require('../decoracao.js');
for(const [pedido,temas] of [['Casa medieval com moderno',['medieval','moderno']],['Casa japonesa e luxo',['oriental','luxo']],['Casa gótica com luxo',['gotico','luxo']]]){
 const sp=G.interpretar(pedido);assert.deepEqual(sp.temas,temas);
 for(let seed=1;seed<=5;seed++){
  const p=G.planta(sp,G.sorteio(seed)),q=G.planta(sp,G.sorteio(seed));
  assert.equal(p.assinatura,q.assinatura);assert.deepEqual(p.temas,temas);
  assert.ok(p.salas.every(s=>temas.includes(s.tema)));
  G.decorar(p,sp,G.sorteio(seed));assert.ok(p.itens.every(i=>G.mobi(i.c)));
 }
}
assert.equal(G.interpretar('Casa moderna com jardim').temas,undefined);
console.log('Arquitetura híbrida: interpretação, setores e repetibilidade.');
