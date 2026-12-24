const G=require('../base.js');require('../kit.js');require('../arquitetura.js');const fs=require('fs');
const [,,arq,tema,and,sem,modo]=process.argv;
const spec={tema,tipo:'casa',tamanho:'m',andares:+and,comodos:[{tipo:'sala',qtd:1},{tipo:'cozinha',qtd:1},{tipo:'jantar',qtd:1},{tipo:'quarto',qtd:2},{tipo:'banheiro',qtd:2},{tipo:'escritorio',qtd:1}],exterior:{jardim:true,piscina:true},cores:{},telhado:'detalhado',modo:modo||'aberta',arquetipo:arq,limite:2000};
const p=G.planta(spec,G.sorteio(sem||1));const c=G.exportar(p,arq);
fs.writeFileSync(`saida/arq-${arq}.json`,JSON.stringify(c));console.log(arq,p.W,p.H,p.itens.length,p.assinatura,p.salas.map(s=>s.tipo+s.ret.w+'x'+s.ret.h).join(' '),'escadas',p.escadas);
