/* Motor: junta tudo. Texto -> entendimento -> arquitetura -> decoração -> correção -> cópia pronta para o app. */
(function (G) {
  'use strict';
  const K = G.chave;
  // coloca os mobis pedidos pelo nome no catálogo do jogo
  function resolverExtras(spec, catalogo, rng) {
    const avisos = [];
    for (const e of spec.extras || []) {
      if (e.c) continue;
      const m = G.acharMobi ? G.acharMobi(e.texto, catalogo || [], rng) : null;
      if (!m) { avisos.push('Não achei "' + e.texto + '" entre os mobis do hotel.'); continue; }
      const c=m.classname||m.c, id=m.id, w=m.xdim??m.w, d=m.ydim??m.d;
      if(!c||!Number.isSafeInteger(id)||id<=0||![w,d].every(n=>Number.isInteger(n)&&n>0&&n<=64)){
        avisos.push('Medidas ou identificação ausentes para '+e.texto);continue;
      }
      if(!Object.hasOwn(G.MOBIS,c)){
        const dirs=m.dirs, z=m.z, top=m.top;
        if(!Array.isArray(dirs)||!dirs.length||!dirs.every(v=>[0,2,4,6].includes(v))||
           !Number.isFinite(z)||z<0||!Number.isFinite(top)||top<=0||c in G.MOBIS){
          avisos.push('Altura ou rotação não confirmada para '+e.texto);continue;
        }
        G.MOBIS[c]={id,n:m.name,w,d,z,top,pisa:!!m.canstandon,senta:!!m.cansiton,deita:!!m.canlayon,dirs:[...dirs],p:[],novo:true};
      }
      Object.assign(e,{c,id,nome:m.name||m.n,w,d});
    }
    return avisos;
  }
  function titulo(spec) {
    const t = (spec.titulo || '').trim(); if (t) return t;
    const T = G.TEMAS[spec.tema] || { nome: spec.tema }, tp = String((G.TIPOS || {})[spec.tipo] || spec.tipo || 'casa');
    return tp[0].toUpperCase() + tp.slice(1)  + ' · ' + (Array.isArray(spec.temas)&&spec.temas.length>1?spec.temas.map(k=>G.TEMAS[k]?.nome||k).join(' + '):T.nome) + (spec.andares > 1 ? ' · ' + spec.andares + ' andares' : '');
  }
  G.nomeArquetipo = {
    passarelas:'alas com ligação transversal',claustros:'pátios interligados',
    passarela:'torres independentes com passarelas',
    "S": "planta em S", "E": "planta em E", "F": "planta em F", "C": "planta em C", "octogonal": "octogonal", "circular": "circular", "diagonal": "diagonal escalonada", "modular": "modular assimetrica", "alas": "duas alas assimetricas", "palaciano": "complexo palaciano", "vilarejo": "vilarejo", "multipatio": "multiplos patios", "campus": "campus",
    retangulo: 'casa comprida', L: 'planta em L', abraco: 'andar de cima abraça a frente', degraus: 'terraços em degraus', U: 'planta em U', patio: 'pátio no meio', torres: 'com torres', T: 'corpo central e alas', mezanino: 'mezanino', pavilhoes: 'anexos separados', cruz: 'planta em cruz', H: 'planta em H', Z: 'planta em Z' };

  // Heurísticas estéticas independentes da validação técnica. Sem alterar os mobis.
  G.avaliarEstetica = function(plano,spec){
    const clamp=n=>Math.max(0,Math.min(100,n)), media=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:75;
    const salas=(plano.salas||[]).filter(s=>!s.externo&&s.ret&&s.ret.w>0&&s.ret.h>0);
    const itens=plano.itens||[], por=new Map();
    for(const i of itens){if(!i.sala)continue;if(!por.has(i.sala))por.set(i.sala,[]);por.get(i.sala).push(i);}
    const estrutura=i=>/^(piso|parede|divisoria|janela|telhado|escada|pilar|guarda|corpo|porta)/i.test(i.grupo||'');
    const proporcao=[], ocupacao=[], variedade=[], paleta=[];
    for(const sala of salas){
      const r=sala.ret, area=r.w*r.h, razao=Math.max(r.w,r.h)/Math.min(r.w,r.h);
      proporcao.push(clamp(100-Math.max(0,razao-2)*18));
      const decor=(por.get(sala.id)||[]).filter(i=>!estrutura(i));
      const cel=new Set(), cores=new Map(), modelos=new Set();
      for(const i of decor){
        modelos.add(i.c);
        const m=G.mobi(i.c)||{};
        if(typeof m.cor==='string'&&/^[0-9a-f]{6}$/i.test(m.cor)){
          const rgb=[0,2,4].map(p=>parseInt(m.cor.slice(p,p+2),16));
          if(Math.max(...rgb)-Math.min(...rgb)>=35){
            const k=rgb.map(v=>Math.floor(v/64)).join(',');
            cores.set(k,(cores.get(k)||0)+1);
          }
        }
        if(Math.abs((i.z||0)-(sala.nivel||0))<0.25)for(const [x,y] of G.celulas(i)){
          if(x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h)cel.add(G.chave(x,y));
        }
      }
      const dens=cel.size/area;
      ocupacao.push(clamp(100-Math.max(0,0.12-dens)*200-Math.max(0,dens-0.58)*180));
      if(decor.length>=5)variedade.push(clamp(70+30*Math.min(1,modelos.size/Math.min(8,decor.length))));
      if(cores.size){const total=[...cores.values()].reduce((a,b)=>a+b,0),top=[...cores.values()].sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0);paleta.push(65+35*top/total);}
    }
    const metricas={proporcao:Math.round(media(proporcao)),ocupacao:Math.round(media(ocupacao)),variedade:Math.round(media(variedade)),paleta:Math.round(media(paleta))};
    const nota=Math.round(metricas.proporcao*.25+metricas.ocupacao*.35+metricas.variedade*.2+metricas.paleta*.2);
    return {nota,...metricas,metodo:'heuristica-v1'};
  };

  // Avaliação espacial: métricas separadas da segurança técnica.
  G.avaliarEspaco = function(plano,spec,relatorio){
    const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
    const salas=(plano.salas||[]).filter(s=>!s.externo&&s.ret&&s.ret.w>0&&s.ret.h>0);
    if(plano.fechada||!salas.length)return {nota:75,aplicavel:false};
    const por=new Map(salas.map(s=>[s.id,s])), grafo=new Map(salas.map(s=>[s.id,[]]));
    for(const c of plano.conexoes||[])if(por.has(c.a)&&por.has(c.b)){grafo.get(c.a).push(c.b);grafo.get(c.b).push(c.a);}
    let isoladas=0, alcançadas=0;
    for(const nivel of new Set(salas.map(s=>s.andar))){
      const grupo=salas.filter(s=>s.andar===nivel), vistos=new Set();let maior=0;
      for(const s of grupo){if(vistos.has(s.id))continue;const fila=[s.id];vistos.add(s.id);
        for(let i=0;i<fila.length;i++)for(const id of grafo.get(fila[i]))if(!vistos.has(id)&&por.get(id).andar===nivel){vistos.add(id);fila.push(id);}
        maior=Math.max(maior,fila.length);
      }
      alcançadas+=maior;
      isoladas+=grupo.filter(s=>grupo.length>1&&!grafo.get(s.id).length).length;
    }
    const proporcao=clamp(salas.reduce((n,s)=>n+Math.min(100,100*Math.min(s.ret.w,s.ret.h)/Math.max(s.ret.w,s.ret.h)*1.8),0)/salas.length);
    const circulacao=clamp(100*alcançadas/salas.length-10*(relatorio?.depois?.salaSemCaminho||0));
    const vertical=clamp(100*Math.min(1,(plano.escadas||0)/Math.max(1,(spec.andares||1)-1)));
    const pedidos=spec.relacoesInteriores||[], integracoes=plano.integracoes||[];
    const integracao=pedidos.length?clamp(100*pedidos.filter(p=>integracoes.some(c=>c.includes(p.a)&&c.includes(p.b))).length/pedidos.length):100;
    const cobertura=clamp(100* Math.min(1,salas.length/Math.max(1,(spec.comodos||[]).reduce((n,c)=>n+(c.qtd||1),0))));
    const v=(spec.andares||1)<=1?100:vertical;
    return {aplicavel:true,nota:clamp(proporcao*.2+circulacao*.35+v*.2+integracao*.15+cobertura*.1),proporcao,circulacao,vertical:v,integracao,cobertura,isoladas};
  };

  function montar(spec, semente, op) {
    const rng = G.sorteio(semente), avisos = resolverExtras(spec, op.catalogo, rng);
    const plano = G.planta(spec, rng); plano.avisos = avisos.concat(plano.avisos || []);
    if (G.decorar) G.decorar(plano, spec, rng);
    if (!G.corrigir) return { plano, relatorio: null };
    const r = G.corrigir(plano, spec, { catalogo: op.catalogo, aVenda: op.aVenda });
    // A correção de decoração não pode abrir uma passagem estrutural.
    // Rejeitar o candidato aqui permite ao gerador redesenhar a planta inteira.
    const pendencias=r.relatorio.depois||{};
    if(pendencias.salaSemCaminho||pendencias.giroErrado||pendencias.degrauSemPisar)r.relatorio.ok=false;
    r.relatorio.avisos = (r.plano.avisos || plano.avisos || []).concat(r.relatorio.avisos || []);
    return r;
  }
  // Nova semente por pedido, inclusive entre navegadores; semente explícita continua repetível.
  let contadorSemente = 0;
  G.sementeNova = function (texto) {
    const c = globalThis.crypto;
    if (c && typeof c.getRandomValues === 'function') {
      const n = new Uint32Array(1); c.getRandomValues(n); return n[0];
    }
    const tempo = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
    return G.semente([texto || '', Date.now(), tempo, ++contadorSemente].join('|'));
  };
  // Diagnose corrected plans without confusing appearance with technical validity.
  G.diagnosticarProjeto = function(plano,spec,relatorio,estetica,espaco,limite){
    const q=relatorio?.depois||{},total=plano.itens.length,problemas=[];
    const add=(codigo,n)=>{if(n>0)problemas.push({codigo,quantidade:n});};
    add('orcamento',Math.max(0,total-limite)+(total===0?1:0));
    add('tecnica',relatorio&&relatorio.ok!==true?1:0);
    if(!plano.fechada){
      add('circulacao',(q.salaSemCaminho||0)+(q.salaBloqueada||0)+(q.passagemBloqueada||0)+(q.portaBloqueada||0));
      add('comodos',q.faltaComodo||0);
      add('vertical',Math.max(0,(spec.andares||1)-(plano.andares||1),(spec.andares||1)-1-(plano.escadas||0)));
      add('ocupacao',q.salaEntulhada||0);
      add('mobiliario',q.salaVazia||0);
      add('proporcao',espaco.aplicavel&&espaco.proporcao<75?1:0);
      add('integracao',espaco.aplicavel&&espaco.integracao<100?1:0);
    }
    add('estetica',estetica.nota<80?1:0);
    const perdas=problemas.reduce((n,p)=>n+({circulacao:8,comodos:12,vertical:20,ocupacao:4,mobiliario:4,proporcao:5,integracao:8}[p.codigo]||0)*p.quantidade,0);
    return {problemas,funcionalidade:Math.max(0,100-perdas)};
  };
  G.proporRedesenho = function(base,melhor,indice){
    const spec=JSON.parse(JSON.stringify(base));
    const causas=melhor.diagnostico.problemas.map(p=>p.codigo);
    if(causas.includes('orcamento')){
      spec.tamanho=base.tamanho==='g'?'m':'p';
    }else{
      if(causas.some(c=>['circulacao','comodos','vertical','proporcao','integracao'].includes(c))){
        spec.folga=1.12;
        if(!G.ARQUETIPOS.includes(base.arquetipo)&&!base.complexidade&&!(base.temas?.length>1)){
          const pool=G.candidatosTipo(base);
          const alternativas=pool.filter(a=>a!==melhor.plano.arquetipo);
          if(alternativas.length)spec.arquetipo=alternativas[indice%alternativas.length];
        }
      }
      if(!base.perfil){
        if(causas.includes('ocupacao')||causas.includes('circulacao'))spec.perfil='minimal';
        else if(causas.includes('mobiliario'))spec.perfil='detalhado';
      }
    }
    return {spec,causas};
  };
  G.preferirProjeto = function(a,b){
    return !b||(a.cabe!==b.cabe?a.cabe:a.cabe?(a.valido!==b.valido?a.valido:a.nota>b.nota):a.total<b.total||(a.total===b.total&&a.nota>b.nota));
  };
  G.avaliarPedido=function(p,s){
    const metas=[],salas=p.salas||[];
    const meta=(nome,ok)=>metas.push({nome,ok:!!ok});
    if(s.arquetipo)meta('planta '+s.arquetipo,p.arquetipo===s.arquetipo);
    if(s.andares)meta('andares',p.andares===s.andares);
    if(!p.fechada){
      for(const c of s.comodos||[])meta((c.qtd||1)+' × '+c.tipo,salas.filter(z=>z.tipo===c.tipo&&(c.andar==null||c.andar===z.andar)).length>=(c.qtd||1));
      for(const [k,v] of Object.entries(s.exterior||{}))if(v&&k!=='fonte'){
        const tipo=k==='churrasqueira'?'churrasco':k,local=s.posicoesExterior?.[tipo];
        meta(tipo,salas.some(z=>z.tipo===tipo&&(!local||z.local===local)));
      }
      if(s.jardimAlto||s.sacadaAlta)meta('varanda elevada',salas.some(z=>z.tipo==='varanda'&&z.nivel>0));
      if(s.escada&&s.escada!=='auto')meta('escada '+s.escada,p.desenhoEscadas?.some(e=>e.tipo===s.escada));
    }
    if(s.materiais?.parede)meta('parede de '+s.materiais.parede,G.materialCombina(p.pecas?.parede,s.materiais.parede));
    if(s.porAmbiente)meta('telhados independentes',p.coberturas?.length>1);
    const pendentes=metas.filter(m=>!m.ok).map(m=>m.nome);
    return {metas,pendentes,nota:Math.round(100*(1-pendentes.length/Math.max(1,metas.length)))};
  };
  function configurar(texto,op){
    const base=op.spec?JSON.parse(JSON.stringify(op.spec)):G.interpretar(texto||'',{catalogo:op.catalogo});
    if(op.referencia?.materiais){
      base.referencia=op.referencia;
      if(!base.escada&&op.referencia.escada)base.escada=op.referencia.escada;
    }
    if(op.tema&&Object.hasOwn(G.TEMAS,op.tema)){base.tema=op.tema;delete base.temas;}
    if(['conservador','equilibrado','criativo','experimental'].includes(op.criatividade))base.criatividade=op.criatividade;
    if(['minimal','equilibrado','detalhado','ultra'].includes(op.perfil))base.perfil=op.perfil;
    if(['p','m','g'].includes(op.tamanho))base.tamanho=op.tamanho;
    if([1,2,3,4].includes(op.andares))base.andares=op.andares;
    return base;
  }
  // Bounded comparison; redesign reconstructs the plan, never trims structural pieces.
  // Somente frequências, distâncias verticais e proporções. Nenhuma coordenada persistida.
  G.perfilReferencia=function(itens){
    if(!Array.isArray(itens)||!itens.length||itens.length>4000)throw Error('Referência fora do limite.');
    const cont=new Map(),pilhas=new Map(),xs=[],ys=[];
    const inc=k=>cont.set(k,(cont.get(k)||0)+1);
    for(const f of itens){
      const c=f.classname||f.c,m=Object.hasOwn(G.MOBIS,c)&&G.mobi(c);
      if(!m||f.spriteId!=null&&f.spriteId!==m.id||![f.x,f.y].every(x=>Number.isInteger(x)&&x>=0&&x<64)||!Number.isFinite(f.z)||Math.abs(f.z)>63)continue;
      xs.push(f.x);ys.push(f.y);
      const k=f.x+','+f.y;
      if(!pilhas.has(k))pilhas.set(k,[]);
      pilhas.get(k).push({c,z:f.z});
      inc('material/'+c);
      for(const papel of m.p||[])inc('uso/'+papel);
      inc('nivel/'+Math.floor(f.z/(G.ALT_ANDAR||4)));
    }
    if(!xs.length)throw Error('Nenhum mobi medido reconhecido.');
    for(const [k,p] of pilhas){
      p.sort((a,b)=>a.z-b.z);
      const [x,y]=k.split(',').map(Number);
      for(let i=1;i<p.length;i++)inc('pilha/'+p[i-1].c+'/'+p[i].c+'/'+Math.round(10*(p[i].z-p[i-1].z)));
      for(const viz of [(x+1)+','+y,x+','+(y+1)]){
        const q=pilhas.get(viz);
        if(q)inc('par/'+[p[0].c,q.reduce((a,b)=>a.z<b.z?a:b).c].sort().join('/'));
      }
    }
    const span=a=>Math.max(...a)-Math.min(...a)+1;
    return {n:xs.length,aspecto:span(xs)/span(ys),densidade:xs.length/pilhas.size,
      pesos:[...cont].sort((a,b)=>b[1]-a[1]).slice(0,256).map(([k,v])=>[k,v/xs.length])};
  };
  G.afinidade=function(a,b){
    const t=new Map(b.pesos),ratio=(x,y)=>Math.min(x,y)/Math.max(x,y);
    let soma=0,total=0;
    for(const [k,v] of a.pesos){soma+=Math.min(v,t.get(k)||0);total+=v;}
    return 100*(.7*soma/total+.15*ratio(a.aspecto,b.aspecto)+.15*ratio(a.densidade,b.densidade));
  };
  G.gerar = function (texto, op) {
    op = op || {}; const base = configurar(texto,op);
    if (op.limite) base.limite = Math.min(Number(base.limite) || 4000, Number(op.limite) || 4000); if (op.arquetipo) base.arquetipo = op.arquetipo;
    // Limite configurado do gerador: 4000 mobis; a capacidade real do hotel deve ser validada. A nota não pode escolher uma opção que não cabe.
    const limite = Math.max(1, Math.min(4000, Math.floor(Number(base.limite) || 4000))); base.limite = limite;
    const s0 = op.semente == null ? G.sementeNova(texto) : op.semente; let melhor = null, erro = null;
    const normais = Math.max(1,Math.min(8,Math.floor(Number(op.tentativas)||3)));
    const extras = op.tentativas == null ? (base.tamanho === 'p' ? 3 : 6) : 0;
    const historico=[],geometrias=[];
    const revisoes=op.tentativas==null?1:0;
    for (let i = 0; i < normais + Math.max(extras,revisoes); i++) {
      if(i>=normais&&melhor?.cabe&&(i>=normais+revisoes||!melhor.diagnostico.problemas.length))break;
      let spec = JSON.parse(JSON.stringify(base)); const semente = (s0 + i * 7919) >>> 0;
      let estrategia='alternativa',causas=[];
      if(i>=2&&melhor&&melhor.diagnostico.problemas.length&&melhor.cabe){
        ({spec,causas}=G.proporRedesenho(base,melhor,i)); estrategia='redesenho';
      }
      if(i >= normais && !melhor?.cabe){
        estrategia='escala reduzida'; causas=['orcamento'];
        // Rebuild at a smaller scale; never trim structural pieces from a completed plan.
        spec.tamanho = base.tamanho === 'g' && i < normais+3 ? 'm' : 'p';
      }
      try {
        const r = montar(spec, semente, op), tecnica = r.relatorio ? r.relatorio.nota : 50;
        const estetica=G.avaliarEstetica(r.plano,spec);
        if(r.relatorio){r.relatorio.estetica=estetica;r.relatorio.detalhamento={perfil:spec.perfil||'equilibrado',total:r.plano.itens.length,limite,aproveitamento:Math.round(r.plano.itens.length/limite*100)};}
        const valido=r.relatorio ? r.relatorio.ok===true : true;
        if(r.relatorio&&spec.iluminacao){
          const metas=r.plano.metasIluminacao||[], luzes=r.plano.itens.filter(i=>i.grupo==='luz');
          const salas=metas.map(m=>({...m,total:luzes.filter(i=>i.sala===m.sala).length}));
          r.relatorio.iluminacao={...spec.iluminacao,salas,total:luzes.length};
          if(salas.some(s=>s.total<s.alvo))r.relatorio.avisos.push('Alguns pontos de luz não couberam ou não estavam disponíveis.');
        }
        if(r.relatorio&&spec.complexidade){
          const candidatos=G.candidatosComplexidade(spec);
          const explicito=G.ARQUETIPOS.includes(spec.arquetipo);
          const atendida=explicito?r.plano.arquetipo===spec.arquetipo:candidatos.includes(r.plano.arquetipo);
          r.relatorio.complexidade={nivel:spec.complexidade,arquetipo:r.plano.arquetipo,atendida,explicito};
          if(!atendida)r.relatorio.avisos.push('Geometria simplificada para preservar a montagem.');
        }
        const espaco=G.avaliarEspaco(r.plano,spec,r.relatorio);
        if(r.relatorio)r.relatorio.espaco=espaco;
        const diagnostico=G.diagnosticarProjeto(r.plano,base,r.relatorio,estetica,espaco,limite);
        const fidelidade=G.avaliarPedido(r.plano,base);
        const mapa=G.mascaraPlanta(r.plano);
        const criatividade=melhor?Math.round(100*(1-G.similaridade(mapa,G.mascaraPlanta(melhor.plano)))):null;
        if(r.relatorio)Object.assign(r.relatorio,{fidelidade,criatividade});
        const qualidade=espaco.aplicavel?tecnica*.65+estetica.nota*.10+espaco.nota*.15+diagnostico.funcionalidade*.10:tecnica*.85+estetica.nota*.15;
        const afinidade=op.referencia?.pesos&&r.plano.itens.length<=4000?G.afinidade(op.referencia,G.perfilReferencia(r.plano.itens)):null;
        const mascara=G.mascaraPlanta(r.plano);
        const novidade=geometrias.length?100*(1-Math.max(...geometrias.map(m=>G.similaridade(mascara,m)))):null;
        if(valido)geometrias.push(mascara);
        const salas=(r.plano.salas||[]).filter(s=>!s.externo);
        const metas=(base.comodos||[]).flatMap(c=>Array(c.qtd||1).fill(c.tipo));
        const tipos=salas.flatMap(s=>[s.tipo,...(s.junto||[])]);
        const acertos=metas.filter(t=>{const i=tipos.indexOf(t);if(i<0)return false;tipos.splice(i,1);return true;});
        const fidelidadeSalas=metas.length?100*acertos.length/metas.length:100;
        const referencia=afinidade===null?qualidade:qualidade*.85+afinidade*.15;
        const notaBase=base.criatividade==='experimental'?referencia*.90+fidelidadeSalas*.06+(novidade??50)*.04:referencia;
        if(r.relatorio)r.relatorio.comparacao={novidade,fidelidade:fidelidadeSalas};
        if(r.relatorio&&afinidade!==null)r.relatorio.afinidade=afinidade;
        const nota=notaBase*.84+fidelidade.nota*.14+(criatividade??50)*.02;
        const total = r.plano.itens.length, cabe = total > 0 && total <= limite;
        historico.push({semente,estrategia,causas,afinidade,novidade,criatividade,fidelidade:fidelidade.nota,arquetipo:r.plano.arquetipo,assinatura:r.plano.assinatura,tamanho:spec.tamanho,perfil:spec.perfil||'equilibrado',total,cabe,valido,nota:Math.round(nota*100)/100,tecnica,estetica:estetica.nota,espaco:espaco.aplicavel?espaco.nota:null,...diagnostico});
        // Entre opções válidas, preserva a qualidade; entre excedentes, procura a menor.
        const candidato={nota,valido,total,cabe,semente,spec,plano:r.plano,relatorio:r.relatorio,diagnostico};
        if(G.preferirProjeto(candidato,melhor))melhor=candidato;
        // Keep the existing fast path for clean projects.
        if(!op.referencia&&cabe&&valido&&!diagnostico.problemas.length&&tecnica>=92&&estetica.nota>=90&&(!espaco.aplicavel||espaco.nota>=90)&&i>=Math.min(1,normais-1))break;
      } catch (e) { erro = e; historico.push({semente,estrategia,causas,erro:String(e?.message||e)}); }
    }
    if (!melhor) throw erro || new Error('Não consegui montar esse pedido.');
    const erroLimite = () => Object.assign(new Error('Não foi possível montar uma construção completa dentro do limite de '+limite+' mobis. Reduza o tamanho, os andares ou os cômodos.'),{code:'GQ_LIMITE'});
    if(!melhor.cabe) throw erroLimite();
    if(melhor.relatorio?.ok===false || (!melhor.plano.fechada && melhor.plano.andares!=null &&
        (melhor.plano.andares!==(base.andares||1)||melhor.plano.escadas<melhor.plano.andares-1))){
      throw Object.assign(new Error('Projeto reprovado na verificação estrutural. Tente outra semente ou ajuste a planta.'),{code:'GQ_ESTRUTURA'});
    }
    if(melhor.relatorio){
      melhor.relatorio.autoavaliacao={metodo:'redesenho-v1',sementeInicial:s0,selecionada:melhor.semente,
        nota:Math.round(melhor.nota*100)/100,alternativas:historico,problemas:melhor.diagnostico.problemas,
        funcionalidade:melhor.diagnostico.funcionalidade,redesenhos:historico.filter(h=>h.estrategia==='redesenho'||h.estrategia==='escala reduzida').length};
    }
    const t = op.titulo || titulo(melhor.spec), copia = G.exportar(melhor.plano, t);
    if(!copia || !Array.isArray(copia.floor) || copia.floor.length < 1 || copia.floor.length > limite) throw erroLimite();
    if(melhor.spec.tamanho !== base.tamanho && melhor.relatorio) melhor.relatorio.avisos.push('Escala reduzida para respeitar o limite de mobis.');
    return { titulo: t, texto, semente: melhor.semente, spec: melhor.spec, plano: melhor.plano, relatorio: melhor.relatorio, copia, total: copia.floor.length, arquitetura: G.nomeArquetipo[melhor.plano.arquetipo] || melhor.plano.arquetipo };
  };
  // Compara células por andar e posição de divisórias, sem considerar os mobis.
  G.mascaraPlanta=function(p){
    const mapa=new Map();
    for(const s of p.salas||[]){
      const b=s.bruto;if(s.externo||!b)continue;
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        mapa.set((b.y+y)*64+b.x+x,4*s.andar+(x===0?1:0)+(y===0?2:0));
      }
    }
    return mapa;
  };
  G.similaridade=function(a,b){
    let comuns=0,iguais=0;
    for(const [k,v] of a)if(b.has(k)){comuns++;if(v===b.get(k))iguais++;}
    return iguais/Math.max(1,a.size+b.size-comuns);
  };
  // o mesmo pedido em n arquiteturas diferentes
  G.variantes = function (texto, n, op) {
    op = op || {}; const base = configurar(texto,op), s = op.semente == null ? G.sementeNova(texto) : op.semente, rng = G.sorteio(s + 77);
    let arq = rng.baralha(G.candidatosTipo(base));
    if (op.arquetipo || base.arquetipo) arq = [op.arquetipo || base.arquetipo];
    const saida = [], vistas = new Set(), mapas=[]; let falha = null;
    for (let i = 0; saida.length < n && i < n * 4; i++) {
      let r; try { r = G.gerar(texto, { ...op, spec: base, arquetipo: arq[i % arq.length], semente: s + i * 101 }); }
      catch(e) { if(!['GQ_LIMITE','GQ_ESTRUTURA'].includes(e.code)) throw e; falha=e; continue; }
      const mapa=G.mascaraPlanta(r.plano);
      if(vistas.has(r.plano.assinatura)||mapas.some(m=>G.similaridade(m,mapa)>=.98))continue;
      mapas.push(mapa);vistas.add(r.plano.assinatura); saida.push(r);
    }
    if(!saida.length && falha) throw falha;
    return saida;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
