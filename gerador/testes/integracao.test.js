'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(path.resolve(__dirname,'../../copiador-de-quarto.user.js'),'utf8');
const embedded=script.split('// GQ:EMBUTIDO:INICIO')[1].split('// GQ:EMBUTIDO:FIM')[0];
const adapter=script.split('// GQ:ADAPTADOR:INICIO')[1].split('// GQ:ADAPTADOR:FIM')[0];
const ctx=vm.createContext({console,TextEncoder,TextDecoder,setTimeout,clearTimeout});
vm.runInContext(embedded+'\n'+adapter+'\n;this.G=cobraGQCriar();this.validar=cobraGQValidar;',ctx);
assert.equal(ctx.GQ,undefined);
assert.equal(typeof ctx.G.iniciar,'function');
assert.equal((script.match(/data-a="cnGQOpen"/g)||[]).length,3);
const g=ctx.G; const mobis=Object.entries(g.MOBIS);
const catalogo=mobis.map(([classname,m])=>({id:m.id,classname,name:m.n,xdim:m.w,ydim:m.d,canstandon:m.pisa}));
const floor=new Map(catalogo.map(f=>[f.id,f]));
const q=g.gerar('Casa moderna pequena com quarto e cozinha',{semente:7,catalogo});
assert(q.total>20&&q.total<=4000);
const valid=ctx.validar(q.copia,floor,g);assert.equal(valid.floor.length,q.total);
const bad={...q.copia,floor:[{...q.copia.floor[0],classname:'mobi-inexistente'}]};
assert.throws(()=>ctx.validar(bad,floor,g),/não encontrados/);
assert.throws(()=>ctx.validar({...q.copia,floor:[{...q.copia.floor[0],x:999}]},floor,g),/inválidas/);
const current=q.copia.floor[0],correct=floor.get(current.spriteId);
const changed=new Map(floor);changed.delete(current.spriteId);changed.set(999999,{...correct,id:999999});
const remap=ctx.validar(q.copia,changed,g);assert.equal(remap.floor[0].spriteId,999999);
console.log('Gerador integrado: escopo privado, catálogo, importação, posições e remapeamento OK.');

 // Regressão: nomes amigáveis e escolha da alternativa que realmente cabe no orçamento.
 const saved={planta:g.planta,decorar:g.decorar,corrigir:g.corrigir,exportar:g.exportar};
 try {
   let attempts=0;
   g.planta=()=>({itens:Array(++attempts===1?4001:3900).fill({}),avisos:[]});
   g.decorar=()=>{};
   g.corrigir=p=>({plano:p,relatorio:{nota:attempts===1?100:91,avisos:[]}});
   g.exportar=p=>({floor:p.itens});
   const spa=g.gerar('spa',{spec:{tipo:'spaCasa',tema:'oriental',andares:1},semente:7,tentativas:2});
   assert.equal(attempts,2);
   assert.equal(spa.total,3900);
   assert.match(spa.titulo,/^Spa · /);
   attempts=1;
   const empresa=g.gerar('empresa',{spec:{tipo:'escritorioPredio',tema:'moderno',andares:1},semente:7,tentativas:1});
   assert.match(empresa.titulo,/^Empresa · /);
   assert.throws(()=>ctx.validar({...q.copia,floor:Array(12001).fill(q.copia.floor[0])},floor,g),/12\.000/);
 } finally { Object.assign(g,saved); }
 console.log('Regressão: títulos e prioridade ao limite de mobis OK.');

const detalhado=g.interpretar('Casa moderna de 2 andares; térreo: sala e cozinha; segundo andar: dois quartos e banheiro; até 1.200 mobis');
assert.equal(detalhado.limite,1200);
assert.equal(g.interpretar('Casa com até 4.000 mobis').limite,4000);
assert.equal(g.interpretar('Casa com até 9.000 mobis').limite,4000);
assert.equal(ctx.validar({...q.copia,floor:Array(4000).fill(q.copia.floor[0])},floor,g).floor.length,4000);
const estetica=g.avaliarEstetica(q.plano,q.spec);
for(const k of ['nota','proporcao','ocupacao','variedade','paleta'])assert(Number.isFinite(estetica[k])&&estetica[k]>=0&&estetica[k]<=100);
assert.deepEqual(estetica,g.avaliarEstetica(q.plano,q.spec));
assert.deepEqual(JSON.parse(JSON.stringify(detalhado.comodos.filter(c=>c.andar!=null))),[
 {tipo:'sala',qtd:1,andar:0},{tipo:'cozinha',qtd:1,andar:0},{tipo:'quarto',qtd:2,andar:1},{tipo:'banheiro',qtd:1,andar:1}
]);
assert.equal(detalhado.andares,2);
assert.equal(g.separarPedidos(detalhado.texto).length,1);
assert.equal(g.interpretar('Casa de banho oriental').tipo,'spaCasa');
assert.equal(g.interpretar('Spa moderno').tipo,'spaCasa');
assert.equal(g.interpretar('Residência moderna com sala').tipo,'casa');
const guard={planta:g.planta,decorar:g.decorar,corrigir:g.corrigir,exportar:g.exportar};
try{
 g.planta=()=>({itens:Array(4001).fill({}),avisos:[]});g.decorar=()=>{};
 g.corrigir=p=>({plano:p,relatorio:{nota:100,avisos:[]}});g.exportar=p=>({floor:p.itens});
 assert.throws(()=>g.gerar('Casa',{tentativas:1}),e=>e.code==='GQ_LIMITE');
 g.planta=s=>({itens:Array(s.tamanho==='p'?800:4100).fill({}),avisos:[]});
 const menor=g.gerar('Casa grande',{semente:7});assert.equal(menor.total,800);assert.equal(menor.spec.tamanho,'p');
 g.exportar=()=>({floor:Array(4001).fill({})});assert.throws(()=>g.gerar('Casa pequena',{tentativas:1}),e=>e.code==='GQ_LIMITE');
}finally{Object.assign(g,guard);}
console.log('Professional: pedidos por andar, orçamento textual e bloqueio no motor OK.');

 // Fase 2: plantas distintas, sementes reproduzíveis e assinaturas sem materiais.
 const pedidoCriativo='Casa moderna pequena de 1 andar com sala, cozinha e quarto, em L';
 const plantas=[];
 for(let seed=1;seed<=12;seed++){
   const sp=g.interpretar(pedidoCriativo);
   const p=g.planta(sp,g.sorteio(seed));
   assert(p.W<=64&&p.H<=64);
   plantas.push(p.assinatura);
 }
 assert(new Set(plantas).size>=6,'Variações em L precisam alterar a geometria');
 const projetoA=g.gerar(pedidoCriativo,{semente:301});
 const projetoB=g.gerar(pedidoCriativo,{semente:301});
 assert.equal(projetoA.plano.assinatura,projetoB.plano.assinatura);
 assert.deepEqual(projetoA.copia,projetoB.copia);
 const alternativas=g.variantes(pedidoCriativo,3,{semente:307});
 assert.equal(alternativas.length,3);
 assert.equal(new Set(alternativas.map(x=>x.plano.assinatura)).size,3);
 assert(alternativas.every(x=>x.plano.arquetipo==='L'&&x.total<=4000));
 const sementes=new Set(Array.from({length:12},()=>g.sementeNova(pedidoCriativo)));
 assert(sementes.size>=11,'Cada solicitação deve ter uma nova semente');
 console.log('Fase 2: variedade geométrica, reprodução e respeito ao formato solicitado OK.');

 // Fase 2.1: paisagismo determinístico, setores sem sobreposição e preferência por pátios.
 const perfis = new Set();
 for(const arq of ['L','U','patio','pavilhoes','T','retangulo']) for(let seed=1;seed<=12;seed++){
   const sp={tema:'moderno',tipo:'casa',tamanho:'m',andares:1,comodos:[{tipo:'sala'},{tipo:'cozinha'},{tipo:'quarto'}],exterior:{jardim:true,piscina:true},cores:{},telhado:'plano',modo:'aberta',arquetipo:arq};
   const p=g.planta(sp,g.sorteio(seed)), q=g.planta(sp,g.sorteio(seed)), ext=p.salas.filter(z=>z.externo);
   assert.equal(p.assinatura,q.assinatura);
   assert(ext.some(z=>z.tipo==='piscina')&&ext.some(z=>z.tipo==='jardim'),arq+' '+seed);
   const visitadas=new Set();
   for(const z of ext){
     if(z.paisagem) perfis.add(z.paisagem);
     for(let y=z.ret.y;y<z.ret.y+z.ret.h;y++)for(let x=z.ret.x;x<z.ret.x+z.ret.w;x++){
       const k=x+','+y;
       assert(x>=0&&y>=0&&x<p.W&&y<p.H);
       assert(!visitadas.has(k),'setores externos sobrepostos: '+k); visitadas.add(k);
     }
   }
   if(['U','patio'].includes(arq)&&ext.some(z=>z.local==='patio'&&Math.min(z.ret.w,z.ret.h)>=5))
     assert(ext.some(z=>z.tipo==='piscina'&&z.local==='patio'));
 }
 assert.equal(perfis.size,4);
 console.log('Fase 2.1: 72 plantas, 4 perfis paisagísticos e setores determinísticos OK.');

// Fase 2.2: escadas e terraços
{
const G=g;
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

}

// A prévia gira em uma cópia e mantém intactos os dados enviados para Colar.
{
 const original=JSON.stringify(q.copia);
 const c=g.importarVista(original);
 let vista=g.previa.ler(c);
 for(let i=0;i<4;i++)vista=g.girarVista(vista);
 assert.deepEqual(vista,g.previa.ler(c));
 assert.equal(JSON.stringify(c),original);
 assert.throws(()=>g.importarVista(JSON.stringify({...c,floor:[{...c.floor[0],x:64}]})),/inválida/);
 assert.throws(()=>ctx.validar(c,new Map(),g),/não encontrados/);
 const incompleto=new Map(floor);incompleto.delete(c.floor[0].spriteId);
 assert.throws(()=>ctx.validar(c,incompleto,g),/não encontrados/);
 incompleto.set(c.floor[0].spriteId,{...correct,xdim:0});
 assert.throws(()=>ctx.validar(c,incompleto,g),/medidas/);
 const corrigir=g.corrigir;
 try{
   g.corrigir=(plano)=>({plano,relatorio:{ok:true,nota:99,avisos:[],depois:{salaSemCaminho:1}}});
   assert.throws(()=>g.gerar('Casa',{tentativas:1,semente:42}),e=>e.code==='GQ_ESTRUTURA');
 }finally{g.corrigir=corrigir;}
}
{
 const html=fs.readFileSync(path.resolve(__dirname,'../saida/gerador-de-quartos.html'),'utf8');
 const fonte=html.split('<script>')[1].split('</script>')[0];
 const catalogo=JSON.parse(fonte.split('fonte:()=>modulosGQ+";GQ.trabalhar(self);", catalogo: ')[1].split(' });')[0]);
 for(const codigo of [fonte.split(';const modulosGQ=')[0]+';GQ.trabalhar(self);',
    vm.runInContext('cobraGQCriar.toString()',ctx)+';cobraGQCriar().trabalhar(self);']){
   let resposta;
   const self={postMessage:r=>resposta=r};
   vm.runInNewContext(codigo,{self,TextEncoder,TextDecoder});
   self.onmessage({data:{catalogo}});
   assert(resposta.pronto);
   self.onmessage({data:{id:1,pedido:{texto:'Casa moderna',opcoes:{arquetipo:'Z',andares:2,perfil:'minimal',criatividade:'criativo',semente:117}}}});
   assert(!resposta.erro,resposta.erro);
   const projeto=resposta.ok[0];
   assert.equal(projeto.arquetipo,'Z');
   assert.equal(projeto.andares,2);
   assert.equal(projeto.relatorio.detalhamento.perfil,'minimal');
   assert.equal(projeto.relatorio.autoavaliacao.sementeInicial,117);
   assert.equal(projeto.relatorio.ok,true);
 }
 console.log('Workers, catálogo embarcado, prévia, rotação e bloqueio de sala isolada OK.');
}

// Simula somente a passagem da cópia para os painéis, sem executar compras ou colagem.
{
 const mock={S:{liberado:true,bloqueado:false,nivel:'total',copy:null,furni:{floor}},
   ui:{panel:{hidden:true},root:{appendChild(){},querySelector(){return null;}}},
   job:null,setCopy:c=>mock.S.copy=c,normalizeCopy:c=>c,toast(){},render(){}};
 Object.assign(ctx,mock);
 vm.runInContext('cobraGQ=G;this.enviar=cobraGQCarregar;',ctx);
 ctx.enviar(q.copia,null,'map');
 assert.equal(mock.ui.tab,'map');
 assert.equal(mock.S.copy.room.heightmap,q.copia.room.heightmap);
 assert.throws(()=>ctx.enviar(q.copia,null,'paste'),/mudou/);
 ctx.enviar(q.copia,mock.S.copy,'paste');
 assert.equal(mock.ui.tab,'paste');assert.equal(mock.S.copy.floor.length,q.total);
 mock.S.liberado=false;
 assert.throws(()=>ctx.enviar(q.copia,mock.S.copy,'map'),/acesso/);
 console.log('Transferência local para Floor e Colar, controle de acesso e proteção da cópia OK.');
}
