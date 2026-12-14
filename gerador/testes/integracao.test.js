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
assert(q.total>20&&q.total<=1500);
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
   g.planta=()=>({itens:Array(++attempts===1?1501:1400).fill({}),avisos:[]});
   g.decorar=()=>{};
   g.corrigir=p=>({plano:p,relatorio:{nota:attempts===1?100:91,avisos:[]}});
   g.exportar=p=>({floor:p.itens});
   const spa=g.gerar('spa',{spec:{tipo:'spaCasa',tema:'oriental',andares:1},semente:7,tentativas:2});
   assert.equal(attempts,2);
   assert.equal(spa.total,1400);
   assert.match(spa.titulo,/^Spa · /);
   attempts=1;
   const empresa=g.gerar('empresa',{spec:{tipo:'escritorioPredio',tema:'moderno',andares:1},semente:7,tentativas:1});
   assert.match(empresa.titulo,/^Empresa · /);
   assert.throws(()=>ctx.validar({...q.copia,floor:Array(1501).fill(q.copia.floor[0])},floor,g),/1\.500/);
 } finally { Object.assign(g,saved); }
 console.log('Regressão: títulos e prioridade ao limite de mobis OK.');

const detalhado=g.interpretar('Casa moderna de 2 andares; térreo: sala e cozinha; segundo andar: dois quartos e banheiro; até 1.200 mobis');
assert.equal(detalhado.limite,1200);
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
 g.planta=()=>({itens:Array(1501).fill({}),avisos:[]});g.decorar=()=>{};
 g.corrigir=p=>({plano:p,relatorio:{nota:100,avisos:[]}});g.exportar=p=>({floor:p.itens});
 assert.throws(()=>g.gerar('Casa',{tentativas:1}),e=>e.code==='GQ_LIMITE');
 g.planta=s=>({itens:Array(s.tamanho==='p'?800:1600).fill({}),avisos:[]});
 const menor=g.gerar('Casa grande',{semente:7});assert.equal(menor.total,800);assert.equal(menor.spec.tamanho,'p');
 g.exportar=()=>({floor:Array(1501).fill({})});assert.throws(()=>g.gerar('Casa pequena',{tentativas:1}),e=>e.code==='GQ_LIMITE');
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
 assert(alternativas.every(x=>x.plano.arquetipo==='L'&&x.total<=1500));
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
