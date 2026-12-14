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
   attempts=0;
   const empresa=g.gerar('empresa',{spec:{tipo:'escritorioPredio',tema:'moderno',andares:1},semente:7,tentativas:1});
   assert.match(empresa.titulo,/^Empresa · /);
   assert.throws(()=>ctx.validar({...q.copia,floor:Array(1501).fill(q.copia.floor[0])},floor,g),/1\.500/);
 } finally { Object.assign(g,saved); }
 console.log('Regressão: títulos e prioridade ao limite de mobis OK.');
