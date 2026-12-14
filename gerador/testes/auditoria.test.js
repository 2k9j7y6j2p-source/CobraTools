'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const G=require('../base.js');
for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor','previa'])require('../'+f+'.js');
const casos=[
 'Casa moderna pequena de 1 andar com sala, cozinha e quarto, em L',
 'Mansão contemporânea de 3 andares com jardim, piscina e iluminação indireta',
 'Castelo medieval de 3 andares com torres, biblioteca e sala do trono',
 'Casa japonesa com pátio central, jardim e decoração essencial',
 'Casa de praia com piscina, jardim e decoração equilibrada',
 'Spa oriental de 2 andares com iluminação aconchegante',
 'Casa moderna e gótica com dois terraços, jardim e decoração detalhada',
 'Casa moderna com arquitetura extremamente complexa e poucos mobis',
 'Torres independentes com passarela de 3 andares, jardim multinível, telhados independentes por ambiente e escada em U',
 'Museu octogonal de 2 andares com pátio e jardim tropical',
 'Vilarejo medieval de 1 andar com fonte e jardim',
 'Casa modular de 3 andares com varanda suspensa e escada curva'
];
const sementes=[41,117,301,719], saida=path.resolve(process.argv[2]||'gerador/saida/auditoria'), dados=[], falhas=[];
fs.mkdirSync(saida,{recursive:true});
const check=(v,m)=>{if(!v)throw Error(m)};
for(const [i,pedido] of casos.entries()){
 const vistas=new Set();
 for(const semente of sementes){
  const inicio=performance.now(),id='projeto-'+(i+1)+'-'+semente;
  try{
   const r=G.gerar(pedido,{semente}),ms=Math.round(performance.now()-inicio),p=r.plano,c=r.copia,a=r.relatorio.autoavaliacao;
   check(r.relatorio.ok,'falha estrutural');
   check(r.total>0&&r.total<=4000&&c.floor.length===r.total,'orçamento/exportação');
   check(p.W>0&&p.W<=64&&p.H>0&&p.H<=64,'dimensões');
   check(c.format==='copiador-de-quarto'&&c.version===1,'contrato de exportação');
   check(c.floor.every(f=>G.mobi(f.classname)&&Number.isFinite(f.spriteId)&&Number.isInteger(f.x)&&Number.isInteger(f.y)&&Number.isFinite(f.z)&&[0,2,4,6].includes(f.rot)&&f.x>=0&&f.x<p.W&&f.y>=0&&f.y<p.H),'catálogo/coordenadas');
   check(a.alternativas.some(h=>h.semente===a.selecionada&&h.cabe),'seleção');
   check(!a.alternativas.some(h=>h.cabe&&h.valido)&&!r.relatorio.ok||r.relatorio.ok,'prioridade técnica');
   vistas.add(p.assinatura);
   fs.writeFileSync(path.join(saida,id+'.json'),JSON.stringify(c));
   dados.push({id,pedido,semente,ms,assinatura:p.assinatura,arquetipo:p.arquetipo,total:r.total,W:p.W,H:p.H,andares:p.andares,ok:r.relatorio.ok,tecnica:r.relatorio.nota,estetica:r.relatorio.estetica.nota,espaco:r.relatorio.espaco.aplicavel?r.relatorio.espaco.nota:null,funcionalidade:a.funcionalidade,nota:a.nota,tentativas:a.alternativas.length,redesenhos:a.redesenhos,problemas:a.problemas,avisos:r.relatorio.avisos,copia:c});
  }catch(e){falhas.push({pedido,semente,erro:e.message});}
 }
 if(vistas.size<2)falhas.push({pedido,erro:'menos de duas geometrias distintas em quatro sementes'});
}
const times=dados.map(r=>r.ms).sort((a,b)=>a-b),med=k=>dados.length?Math.round(dados.reduce((a,r)=>a+r[k],0)/dados.length*10)/10:null;
const resumo={pedidos:casos.length,esperados:casos.length*sementes.length,gerados:dados.length,geometrias:new Set(dados.map(r=>r.assinatura)).size,validos:dados.filter(r=>r.ok).length,tecnicaMedia:med('tecnica'),esteticaMedia:med('estetica'),funcionalidadeMedia:med('funcionalidade'),tempoMedianoMs:times.length?times[Math.floor((times.length-1)/2)]:null,tempoP95Ms:times.length?times[Math.ceil(times.length*.95)-1]:null,redesenhos:dados.reduce((n,r)=>n+r.redesenhos,0),falhas};
fs.writeFileSync(path.join(saida,'relatorio.json'),JSON.stringify({resumo,projetos:dados.map(({copia,...r})=>r)},null,2));
const mods=['base','kit','previa'].map(f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8')).join('\n;\n').replace(/<\/script/gi,'<\\/script');
const payload=JSON.stringify({resumo,dados}).replace(/</g,'\\u003c');
const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cobra Architect — Auditoria</title><style>body{font:15px system-ui;background:#101817;color:#e5eee9;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}article{background:#1b2824;border:1px solid #3c554b;border-radius:12px;padding:14px;min-width:0}canvas{width:100%;height:250px;background:#101817}a{color:#8ce4b5}small{color:#b6c8c0}button{padding:8px;margin:6px 6px 6px 0}pre{white-space:pre-wrap}</style><h1>Cobra Architect — Auditoria profissional</h1><p>Prévia isométrica conceitual do próprio motor, não captura do Habblet. Notas são heurísticas. Abra os JSONs no jogo para validar a montagem real.</p><pre id="resumo"></pre><main id="cards"></main><script>'+mods+'<\/script><script>const D='+payload+';document.getElementById("resumo").textContent=JSON.stringify(D.resumo,null,2);const root=document.getElementById("cards");const el=(tag,txt,parent)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;parent.appendChild(e);return e;};for(const r of D.dados){const a=el("article",null,root);el("h3",r.pedido,a);el("small","Semente "+r.semente+" · "+r.arquetipo+" · "+r.total+" mobis · "+r.W+"×"+r.H,a);const c=el("canvas",null,a);c.width=640;c.height=300;const desenhar=(esconder)=>{try{GQ.previa(c,r.copia,{largura:640,altura:300,esconder});}catch(e){el("p","Falha na prévia: "+e.message,a);}};desenhar([]);el("button","Vista completa",a).onclick=()=>desenhar([]);el("button","Sem telhado",a).onclick=()=>desenhar(["telhado"]);el("p","Técnica "+r.tecnica+" · Estética "+r.estetica+" · Funcionalidade "+r.funcionalidade+" · "+r.ms+" ms",a);el("p",(r.ok?"Sem falhas graves detectadas":"Problemas técnicos detectados")+" · "+r.redesenhos+" redesenhos",a);const d=el("details",null,a);el("summary","Diagnóstico",d);el("pre",JSON.stringify({problemas:r.problemas,avisos:r.avisos},null,2),d);const l=el("a","Baixar JSON do quarto",a);l.href=r.id+".json";l.download=r.id+".json";}<\/script></html>';
fs.writeFileSync(path.join(saida,'galeria.html'),html);
console.log(JSON.stringify(resumo,null,2));
assert.equal(falhas.length,0,'falhas de contrato ou diversidade');
