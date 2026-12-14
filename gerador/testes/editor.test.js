'use strict';
const assert=require('node:assert/strict');
const G=require('../base');
for(const m of ['kit','arquitetura','decoracao','correcao','texto','motor','previa','editor','interface'])require('../'+m);

const texto='Torres independentes com passarela de 3 andares, jardim multinível, telhados independentes por ambiente e escada em U';
const r=G.gerar(texto,{semente:117}),p=r.plano;
assert.equal(p.arquetipo,'passarela');
assert.equal(p.coberturas.length,2);
assert.equal(p.salas.filter(s=>s.ponte).length,3);
for(const s of p.salas.filter(s=>s.ponte)){
 assert(s.passagens.length>=2);
 for(let y=s.ret.y;y<s.ret.y+s.ret.h;y++)for(let x=s.ret.x;x<s.ret.x+s.ret.w;x++){
  assert.equal(p.alt[y][x],s.nivel);assert(p.reservado[G.chave(x,y)]);
 }
}
assert(p.salas.some(s=>s.andar>0&&s.paisagem));
assert(r.relatorio.fidelidade.nota===100);
assert(r.relatorio.autoavaliacao.alternativas.some(a=>Number.isFinite(a.criatividade)));
const q=G.enxugar(r), e=G.criarEditor(q.editavel);
const inicial=e.copia, ids=p.itens.map((i,k)=>i.grupo==='movel'?k:-1).filter(k=>k>=0).slice(0,2);
assert.equal(ids.length,2);
assert.throws(()=>e.executar('mover',ids,{dx:64}));
assert.deepEqual(e.copia,inicial);
e.executar('mover',ids,{dz:1});for(const k of ids)assert.equal(e.plano.itens[k].z,p.itens[k].z+1);
e.desfazer();assert.deepEqual(e.copia,inicial);e.refazer();assert.notDeepEqual(e.copia,inicial);e.desfazer();
e.copiar(ids);e.executar('colar',[],{dx:0,dy:0});
assert.equal(e.copia.floor.length,r.total+2);
assert.throws(()=>e.salvar('Inválido'));
e.desfazer();e.executar('excluir',ids);assert.equal(e.copia.floor.length,r.total-2);e.desfazer();
const degrau=p.itens.findIndex(i=>i.grupo==='escada');
e.executar('excluir',[degrau]);assert.throws(()=>e.salvar('Sem apoio'));e.desfazer();
const giro=p.itens.findIndex(i=>i.grupo==='movel'&&G.mobi(i.c).dirs.length>1&&G.mobi(i.c).w===G.mobi(i.c).d);
assert(giro>=0);e.executar('girar',[giro]);assert.notEqual(e.copia.floor[giro].rot,inicial.floor[giro].rot);e.desfazer();
const zona=p.salas.find(s=>!s.ponte&&!s.externo&&Math.max(s.ret.h,s.ret.w)>=6);
e.executar('dividir',[],{sala:zona.id,tipo:'cinema'});
assert.equal(e.plano.salas.length,p.salas.length+1);
e.executar('unir',[],{sala:e.plano.salas.at(-1).id});
assert.equal(e.plano.salas.length,p.salas.length);assert.deepEqual(e.copia,inicial);
assert.deepEqual(e.salvar('Projeto').copia.floor,r.copia.floor);
const casa=G.gerar('Casa moderna com jardim',{semente:117});
const ed=G.criarEditor(G.enxugar(casa).editavel);
const sala=ed.plano.salas[0].id,fora=p=>p.itens.filter(i=>i.sala!==sala);
ed.executar('regenerar',[],{sala,semente:123});assert(ed.validar().ok);
assert.deepEqual(fora(ed.plano),fora(casa.plano));
assert.notDeepEqual(ed.copia.floor,casa.copia.floor);
const ref=G.analisarReferencia(JSON.stringify(casa.copia));
assert(ref.pares.length&&ref.pilhas.length&&ref.materiais.length&&ref.usos.telhado);
assert(!ref.floor&&!ref.itens&&!ref.room);
const op={semente:51,referencia:ref};
const a=G.gerar('Casa moderna de 2 andares',op);
assert.deepEqual(a.copia,G.gerar('Casa moderna de 2 andares',op).copia);
assert.notDeepEqual(a.copia.floor,G.gerar('Casa moderna de 2 andares',{semente:51}).copia.floor);
assert.notDeepEqual(a.copia.floor,casa.copia.floor);
console.log('Passarelas, cobertura, edição, regeneração parcial e aprendizado local OK.');
