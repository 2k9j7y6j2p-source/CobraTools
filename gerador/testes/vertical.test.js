const G=require('../base.js'); require('../kit.js'); require('../arquitetura.js'); require('../texto.js');
const check=(v,m)=>{if(!v)throw Error(m)};
const estilos=['L','U','curva'], cont={L:0,U:0,curva:0};
for(const estilo of estilos)for(let h=2;h<=5;h++)for(const lado of [-1,1]){
 const tr=G.tracarEscada(estilo,h,lado),ps=tr.pontos;
 check(ps[0].altura===h&&ps[ps.length-1].altura===1,'altura');
 check(new Set(ps.map(p=>p.u+','+p.v)).size===ps.length,'duplicado');
 for(let i=1;i<ps.length;i++){
  check(Math.abs(ps[i].u-ps[i-1].u)+Math.abs(ps[i].v-ps[i-1].v)===1,'salto');
  check(ps[i-1].altura-ps[i].altura>=0&&ps[i-1].altura-ps[i].altura<=1,'degrau');
 }
}
for(const estilo of estilos)for(let seed=1;seed<=24;seed++){
 const sp=G.interpretar('Casa moderna de 2 andares com escada '+(estilo==='curva'?'curva':'em '+estilo));
 check(sp.escada===estilo&&sp.arquetipo===null,'interpretação');
 sp.arquetipo='retangulo';
 const p=G.planta(sp,G.sorteio(seed)),q=G.planta(sp,G.sorteio(seed));
 check(p.assinatura===q.assinatura,'repetibilidade');
 for(const e of p.desenhoEscadas.filter(e=>e.tipo===estilo)){
  cont[estilo]++;
  const bloqueio=new Set(p.itens.filter(i=>['parede','divisoria','janela','guarda'].includes(i.grupo)).flatMap(i=>G.celulas(i).map(([x,y])=>G.chave(x,y))));
  for(const z of e.trajeto){
   check(p.reservado[G.chave(z.x,z.y)]&&!bloqueio.has(G.chave(z.x,z.y)),'obstáculo');
   const pilha=p.itens.filter(i=>i.grupo==='escada'&&i.x===z.x&&i.y===z.y);
   check(pilha.length===z.altura,'sustentação');
   check(pilha.every(i=>G.mobi(i.c).pisa&&i.z>=p.alt[i.y][i.x]),'material');
  }
  for(const z of [e.cima,e.baixo])check(p.reservado[G.chave(z.x,z.y)]&&!bloqueio.has(G.chave(z.x,z.y)),'acesso');
 }
}
check(estilos.every(e=>cont[e]===24),'estilos incompletos '+JSON.stringify(cont));
let qtd=0;
for(let seed=1;seed<=12;seed++){
 const sp=G.interpretar('Casa moderna de 3 andares com dois terraços e jardim');
 check(sp.terracos===2&&sp.arquetipo==='degraus','interpretação de terraços');
 const p=G.planta(sp,G.sorteio(seed)),q=G.planta(sp,G.sorteio(seed));
 check(p.assinatura===q.assinatura,'terraços não determinísticos');
 if(new Set(p.terracos.map(t=>t.nivel)).size>=2)qtd++;
 for(const t of p.terracos)for(let y=t.ret.y;y<t.ret.y+t.ret.h;y++)for(let x=t.ret.x;x<t.ret.x+t.ret.w;x++)check(p.alt[y][x]===t.nivel,'terraço sem base');
}
check(qtd===12,'terraços incompletos');
console.log('Escadas procedurais: '+JSON.stringify(cont)+'; terraços multinível: '+qtd+'/12');
