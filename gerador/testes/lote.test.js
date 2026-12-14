'use strict';
const assert=require('node:assert/strict');
const G=require('../base');
for(const m of ['kit','arquitetura','decoracao','correcao','texto','motor','previa','interface'])require('../'+m);
const formas=new Set(),falhas=[],assinaturas=new Set(),n=Number(process.argv[2]||1000);
for(const [i,pedido] of G.sugerirPedidos(117,n).entries()){
 const arquetipo=G.ARQUETIPOS[i%G.ARQUETIPOS.length];
 const andares=1+Math.floor(i/G.ARQUETIPOS.length)%4;
 try{
  const r=G.gerar(pedido.texto,{arquetipo,andares,semente:pedido.semente});
  const p=r.plano,c=G.importarVista(JSON.stringify(r.copia));
  assert.equal(p.andares,andares);assert.equal(p.arquetipo,arquetipo);
  assert.equal(c.floor.length,p.itens.length);
  assert.deepEqual(c,G.exportar(p,r.titulo));
  assert(r.relatorio.ok&&r.total<=4000&&p.escadas>=andares-1);
  const a=G.conferir(p,r.spec);
  assert(a.ok,JSON.stringify(a.depois));
  for(const k of ['salaSemCaminho','salaBloqueada','passagemBloqueada','colisao','flutuando','giroErrado','degrauSemPisar'])assert(!a.depois[k],k);
  const pilhas=new Map();
  for(const it of p.itens){
   const m=G.mobi(it.c);assert(m&&m.dirs.includes(it.rot),'rotação '+it.c);
   if(it.grupo!=='escada')continue;
   const k=G.chave(it.x,it.y);
   assert(m.pisa&&m.z===1,'degrau '+it.c);
   if(!pilhas.has(k))pilhas.set(k,[]);
   pilhas.get(k).push(it.z-p.alt[it.y][it.x]);
  }
  for(const zs of pilhas.values())zs.sort((a,b)=>a-b).forEach((z,k)=>assert.equal(z,k,'pilha de escada'));
  assinaturas.add(p.assinatura);formas.add(arquetipo);
 }catch(e){falhas.push([i,arquetipo,pedido.texto,e.message.slice(0,120)]);console.error(falhas.at(-1));}
 if(i%100===99)console.log(i+1,assinaturas.size,falhas.length);
}
console.log({n,formas:formas.size,assinaturas:assinaturas.size,falhas:falhas.length});
assert.equal(falhas.length,0);assert(assinaturas.size>=n*.95);assert.equal(formas.size,Math.min(n,G.ARQUETIPOS.length));
