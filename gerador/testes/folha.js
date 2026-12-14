// node testes/folha.js saida.jpg "tema|tipo|andares|comodos,..|exterior,..|semente|modo" … : monta e desenha vários numa folha
const G=require('../base.js');for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor'])try{require('../'+f+'.js')}catch(e){if(f!=='texto')throw e}
const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const [,,sai,...l]=process.argv,dir=fs.mkdtempSync(path.join(os.tmpdir(),'gq-')),arq=[];
l.forEach((p,i)=>{let r;if(p.includes('|')){const [tema,tipo,an,com,ext,sem,modo]=p.split('|'),c={};for(const x of com.split(','))c[x]=(c[x]||0)+1;
 r=G.gerar(p,{semente:+sem||1,spec:{texto:p,tema,tipo,tamanho:'m',andares:+an,comodos:Object.entries(c).map(([tipo,qtd])=>({tipo,qtd})),exterior:Object.fromEntries((ext||'').split(',').filter(Boolean).map(x=>[x,true])),cores:{},telhado:'detalhado',modo:modo||'aberta',limite:1500,extras:[],sem:[]}});}
 else r=G.gerar(p,{semente:i+1});
 console.log(i+1,r.titulo,'|',r.arquitetura,'|',r.total,'mobis | nota',r.relatorio.nota,JSON.stringify(r.relatorio.depois),'|',(r.relatorio.avisos||[]).join(' '));
 const j=path.join(dir,i+'.json');fs.writeFileSync(j,JSON.stringify(r.copia));arq.push(j)});
cp.execFileSync('python3',[path.join(__dirname,'../ferramentas/folha.py'),sai,...arq],{stdio:'inherit'});
