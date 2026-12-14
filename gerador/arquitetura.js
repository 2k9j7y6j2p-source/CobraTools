/* Arquitetura 3D: planta, andares, paredes, escadas, janelas, telhados e terreno.
   Ideia: casa de boneca. Cada andar de cima recua para o fundo, então nada fica escondido; atrás de tudo vem o corpo fechado com telhado. */
(function (G) {
  'use strict';
  const K = G.chave;
  // área livre desejada e altura preferida (0 = térreo, 1 = andar de cima)
  const COM = {
    cinema: [64, 1], sala: [56, 0], quarto: [42, 1], quartoInfantil: [36, 1], cozinha: [36, 0], jantar: [40, 0], banheiro: [20, 1], escritorio: [30, 1], biblioteca: [42, 1], closet: [20, 1], corredor: [16, 0],
    varanda: [28, 2], salaTrono: [90, 0], salao: [90, 0], taverna: [70, 0], masmorra: [40, 0], arsenal: [36, 0], laboratorio: [40, 1], loja: [60, 0], cafe: [60, 0], bar: [48, 0], palco: [70, 0],
    academia: [48, 1], jogos: [48, 1], recepcao: [42, 0], capela: [72, 0], deposito: [20, 0], spa: [42, 1],
  };
  const area = (t) => (COM[t] || [36, 0])[0];
  const pref = (t) => (COM[t] || [36, 0])[1];
  const perfis = ["S", "E", "F", "C", "octogonal", "circular", "diagonal", "modular", "alas", "palaciano", "vilarejo", "multipatio", "campus", "passarelas", "claustros"];
  G.ARQUETIPOS = ['retangulo', 'L', 'abraco', 'degraus', 'U', 'patio', 'torres', 'T', 'mezanino', 'pavilhoes', 'cruz', 'H', 'Z', 'passarela', ...perfis];

  // Pools de geometria por programa arquitetônico; os temas não substituem o tipo.
  G.candidatosTipo = function(spec) {
    const pools = {
      palacio: ["palaciano", "multipatio", "alas"],
      universidade: ["campus", "E", "H"],
      hospital: ["E", "H", "cruz"],
      igreja: ["cruz", "T", "octogonal"],
      shopping: ["C", "multipatio", "E"],
      museu: ["octogonal", "circular", "patio"],
      teatro: ["T", "circular", "octogonal"],
      estadio: ["patio", "U", "circular"],
      parque: ["campus", "pavilhoes"],
      praca: ["patio", "C"],
      zoo: ["vilarejo", "campus"],
      aquario: ["circular", "S"],
      fazenda: ["vilarejo", "pavilhoes", "L"],
      aldeia: ["vilarejo", "campus"],
      estacao: ["F", "diagonal"],
      aeroporto: ["alas", "E", "F"],
      vertical: ["degraus", "torres"],
      futuro: ["modular", "diagonal", "S"],
      halloween: ["Z", "H", "torres"],

      casa:['L','T','U','retangulo','degraus'], mansao:['U','patio','pavilhoes','L','degraus','Z'],
      castelo:['torres','patio','U'], apartamento:['retangulo','degraus','mezanino'],
      cabana:['retangulo','L','T'], taverna:['T','L','retangulo'], templo:['T','patio','torres','cruz'],
      hotel:['U','patio','degraus','pavilhoes','H'], restaurante:['L','T','U','patio'],
      cafe:['L','T','retangulo'], loja:['retangulo','T','L'], escola:['U','patio','pavilhoes','H'],
      boate:['T','retangulo','mezanino'], escritorioPredio:['retangulo','degraus','U','Z'],
      spaCasa:['patio','pavilhoes','U'], bibliotecaCasa:['T','U','mezanino','cruz']
    };
    let pool=(pools[spec.tipo]||G.ARQUETIPOS).filter(a=>(spec.andares||1)>1||!['abraco','mezanino'].includes(a));
    const temas=[...new Set([spec.tema,...(spec.temas||[])])];
    if(temas.length>1){
      const hibridos=temas.some(k=>k==='medieval'||k==='gotico')?['torres','U','T']:temas.includes('oriental')?['patio','pavilhoes','L']:['L','degraus','U'];
      const inter=pool.filter(a=>hibridos.includes(a));
      if(inter.length)pool=inter;
    }
    const complexos=G.candidatosComplexidade ? G.candidatosComplexidade(spec) : [];
    if(complexos.length){const inter=pool.filter(a=>complexos.includes(a));pool=inter.length?inter:complexos;}
    if(!complexos.length && temas.length<=1){
      if(spec.criatividade==='conservador')pool=pool.slice(0,2);
      if(spec.criatividade==='criativo')pool.push('modular','alas','diagonal','octogonal');
      if(spec.criatividade==='experimental')pool.push(...perfis);
    }
    return [...new Set(pool)];
  };

  // Roof volume varies by building program, independently of decoration.
  G.perfilCobertura = function(spec, largura, rng) {
    const compacto=['apartamento','escritorioPredio','loja','boate','spaCasa'].includes(spec.tipo);
    const profundo=['cabana','taverna','templo','castelo'].includes(spec.tipo);
    const base=compacto?Math.max(3,Math.min(4,Math.round(largura/10))):
      profundo?Math.max(4,Math.min(7,Math.round(largura/6))):
      Math.max(3,Math.min(6,Math.round(largura/7)));
    return Math.max(3,Math.min(7,base+rng.int(-1,1)));
  };

  // Facade rhythm uses the existing catalog pieces, without changing their footprints.
  G.perfilFachada = function(spec, rng) {
    const tipo=spec.tipo;
    const perfisTipo={"palacio": "monumental", "universidade": "regular", "hospital": "regular", "igreja": "monumental", "shopping": "ampla", "museu": "monumental", "teatro": "monumental", "estadio": "regular", "parque": "rustica", "praca": "ampla", "zoo": "rustica", "aquario": "ampla", "fazenda": "rustica", "aldeia": "rustica", "estacao": "regular", "aeroporto": "regular", "vertical": "regular", "futuro": "ampla", "halloween": "monumental"};
    const nome=perfisTipo[tipo] || (['castelo','templo','bibliotecaCasa'].includes(tipo)?'monumental':
      ['hotel','apartamento','escritorioPredio','loja'].includes(tipo)?'regular':
      ['cabana','taverna'].includes(tipo)?'rustica':
      ['mansao','spaCasa','restaurante'].includes(tipo)?'ampla':'residencial');
    const espaco={monumental:4,regular:1,rustica:3,ampla:2,residencial:2}[nome];
    return {nome,espaco,alternar:nome==='rustica'||nome==='residencial',deslocamento:rng.int(-1,1)};
  };

  // ---------- cômodos por andar ----------
  function distribuir(spec, rng) {
    const n = Math.max(1, Math.min(4, spec.andares || 1)), por = Array.from({ length: n }, () => []), livres = [];
    for (const c of spec.comodos || []) for (let i = 0; i < (c.qtd || 1); i++) {
      if (c.andar != null && c.andar >= 0 && c.andar < n) por[c.andar].push(c.tipo); else livres.push(c.tipo);
    }
    if (!livres.length && !por.some((p) => p.length)) livres.push('sala', 'cozinha', 'quarto');
    livres.sort((a, b) => pref(a) - pref(b));
    const tot = livres.concat(...por).reduce((s, t) => s + area(t), 0), alvo = Array.from({ length: n }, (_, i) => tot * (n - i) / (n * (n + 1) / 2));
    let a = 0;
    livres.forEach((t, i) => {
      const cheio = por[a].reduce((s, q) => s + area(q), 0), faltam = livres.length - i, vazios = por.slice(a + 1).filter((p) => !p.length).length;
      if (a < n - 1 && por[a].length && (cheio + area(t) / 2 > alvo[a] || faltam <= vazios)) a++;
      por[a].push(t);
    });
    // Aproxima ambientes relacionados sem mover os que receberam andar explícito.
    for(const rel of spec.relacoesInteriores||[]){
      const fixos=tipo=>(spec.comodos||[]).filter(c=>c.tipo===tipo&&c.andar!=null);
      if(fixos(rel.a).length||fixos(rel.b).length) continue;
      const i=por.findIndex(p=>p.includes(rel.a)),j=por.findIndex(p=>p.includes(rel.b));
      if(i>=0&&j>=0&&i!==j&&por[i].length>1){por[i].splice(por[i].indexOf(rel.a),1);por[j].push(rel.a);}
    }
    const extra = { casa: ['varanda', 'escritorio', 'biblioteca', 'jogos'] }, pool = rng.baralha(extra.casa);
    for (let i = 0; i < n; i++) if (!por[i].length) por[i].push(i === n - 1 ? 'varanda' : pool.pop());
    // Terraços são cômodos abertos em patamares reais do mapa.
    if(spec.terracos && spec.modo!=='fechada'){
      const qtd=Math.min(n,Math.max(1,Math.floor(Number(spec.terracos)||1)));
      for(let k=n-1;k>=n-qtd;k--)if(!por[k].includes('varanda'))por[k].push('varanda');
    }
    if((spec.jardimAlto||spec.sacadaAlta)&&n>1&&!por[n-1].includes('varanda'))por[n-1].push('varanda');
    // Varandas integradas entram no orçamento da planta antes do dimensionamento.
    // Não altera pedidos com distribuição explícita, terraços ou exclusão de varanda.
    const varandaPedida=(spec.exterior||{}).varanda===true||(spec.comodos||[]).some(c=>c.tipo==='varanda');
    const varandaNegada=(spec.exterior||{}).varanda===false||/\b(?:sem|nao quero) varanda\b/.test(String(spec.texto||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());
    if(n>1&&spec.modo!=='fechada'&&!spec.terracos&&!varandaNegada&&!(spec.comodos||[]).some(c=>c.andar!=null)){
      const tipos=['mansao','hotel','apartamento','spaCasa'];
      if((varandaPedida||tipos.includes(spec.tipo))&&!por.some(p=>p.includes('varanda')))por[n-1].push('varanda');
    }
    return por;
  }

  // divide um retângulo entre cômodos, cortando sempre o lado maior
  function cortar(r, tipos, saida, rng) {
    if (tipos.length === 1 || (r.w < 8 && r.h < 8)) { saida.push({ x: r.x, y: r.y, w: r.w, h: r.h, tipo: tipos[0], andar: r.andar, sobra: tipos.slice(1) }); return; }
    let m = Math.ceil(tipos.length / 2), A = tipos.slice(0, m), B = tipos.slice(m);
    if (rng.sim(0.5)) [A, B] = [B, A];
    const s = (l) => l.reduce((q, t) => q + area(t), 0), f = s(A) / (s(A) + s(B)), emX = r.w * 1.15 >= r.h;
    const lado = emX ? r.w : r.h, c = Math.max(4, Math.min(lado - 4, Math.round(lado * f)));
    if (emX) { cortar({ x: r.x, y: r.y, w: c, h: r.h, andar: r.andar }, A, saida, rng); cortar({ x: r.x + c, y: r.y, w: r.w - c, h: r.h, andar: r.andar }, B, saida, rng); }
    else { cortar({ x: r.x, y: r.y, w: r.w, h: c, andar: r.andar }, A, saida, rng); cortar({ x: r.x, y: r.y + c, w: r.w, h: r.h - c, andar: r.andar }, B, saida, rng); }
  }
  // reparte a lista de cômodos entre vários retângulos do mesmo andar, pela área
  function repartir(rets, tipos, saida, rng) {
    rets = rets.filter((r) => r.w >= 4 && r.h >= 4).sort((a, b) => b.w * b.h - a.w * a.h);
    const falta = rets.map((r) => r.w * r.h), listas = rets.map(() => []);
    tipos.slice().sort((a, b) => area(b) - area(a)).forEach((t) => { let k = 0; falta.forEach((v, i) => { if (v > falta[k]) k = i; }); const vazio = listas.findIndex((l) => !l.length); if (falta[k] < 0 && vazio >= 0) k = vazio; listas[k].push(t); falta[k] -= area(t) * 1.35; });
    const reserva = ['corredor', 'varanda', 'sala', 'biblioteca'];
    rets.forEach((r, i) => { if (!listas[i].length) listas[i].push(r.w * r.h < 34 ? 'corredor' : reserva[1 + i % 3]); cortar(r, listas[i], saida, rng); });
  }

  // Caminho descendente em células ortogonais com patamares.
  G.tracarEscada = function (tipo, altura, lado = 1) {
    if (!Number.isInteger(altura) || altura < 2 || altura > 5 || !['L','U','curva'].includes(tipo) || ![-1,1].includes(lado)) return null;
    const f=[1,0], l=[0,lado], b=[-1,0];
    const movimentos=tipo==='L'?[f,f,...Array.from({length:Math.max(2,altura-2)},()=>l)]:tipo==='U'?[f,f,f,l,l,b]:Array.from({length:Math.max(4,altura)},(_,i)=>i%2===0?f:l);
    let u=0,v=0; const pontos=[{u,v,altura}];
    for(const [du,dv] of movimentos){u+=du;v+=dv;pontos.push({u,v,altura:altura-Math.floor(pontos.length*(altura-1)/movimentos.length)});}
    const [du,dv]=movimentos[movimentos.length-1];
    return {pontos,chegada:{u:u+du,v:v+dv}};
  };

  // ---------- formas da casa ----------
  // cada forma devolve retângulos {x,y,w,h,andar} (y=0 é o fundo da parte aberta) e pátios externos
  function forma(tipo, A, rng, esc) {
    const n = A.length, T = A.reduce((a, b) => a + b, 0), r = [], patios = [], lim = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
    let W = lim(Math.sqrt(T) * (1.25 + rng() * 0.5), 14, 44), y = 0, torres = [], alas = null;
    const faixas = (w, de) => { for (let k = n - 1; k >= (de || 0); k--) { const h = lim(A[k] / w, 7, 18); r.push({ x: 0, y, w, h, andar: k }); y += h; } };
    if(tipo==='passarela'){
      // Torres em lotes distintos. Cada pavimento tem um corredor sobre terreno
      // elevado contínuo. A grade não permite outro caminho sob a ponte.
      W=lim(W,30,44);
      const a=lim(W*(.28+rng()*.08),9,15),b=lim(W*.32,9,14);
      for(let k=n-1;k>=0;k--){
        const h=lim(A[k]/(a+b),10,Math.min(17,46-y-10*k));
        const ponte={x:a,y:y+3,w:W-a-b,h:4,andar:k,ponte:true};
        r.push({x:0,y,w:a,h,andar:k},{x:W-b,y,w:b,h,andar:k},ponte);
        if(k===0)patios.push({x:a,y:y+7,w:W-a-b,h:h-7});
        y+=h;
      }
    } else if (perfis.includes(tipo)) {
      // Faixas em décimos da largura. As margens contínuas ligam os recuos ao jardim.
      W=lim(W,28,44);
      const full=[0,10], left=[0,3], right=[7,10], split=[0,3,7,10];
      const desenho={
        S:[full,left,full,right,full],
        E:[full,left,[0,8],left,full],
        F:[full,left,[0,8],left],
        C:[full,left,full],
        octogonal:[[2,8],full,[2,8]],
        circular:[[3,7],[1,9],full,[1,9],[3,7]],
        diagonal:[[0,5],[2,7],[4,9],[5,10]],
        modular:[[0,6],[2,10],[1,7],[3,8]],
        alas:[[0,4],full,split,right],
        palaciano:[[3,7],full,[0,3,4,6,7,10]],
        multipatio:[full,[0,2,4,6,8,10],full],
        passarelas:[split,[1,9],split],
        claustros:[full,[0,2,4,6,8,10],full,split,full],
        campus:[split,[],[1,9]],
        vilarejo:[[0,2,4,6,8,10],[],split]
      }[tipo];
      // Reserva pelo menos seis linhas sob a escada e quatro por módulo.
      const minimo=6+4*(desenho.length-1);
      for(let k=n-1;k>0;k--){
        const h=lim(A[k]/W,7,Math.min(16,46-y-minimo-7*(k-1)));
        r.push({x:0,y,w:W,h,andar:k});y+=h;
      }
      const inicio=y, espelho=rng.sim(.5);
      const coluna=i=>2+Math.round((W-4)*i/10);
      let saldo=lim(A[0]/((W-4)*.68),minimo,46-y)-minimo;
      for(const [j,l] of desenho.entries()){
        const extra=Math.floor(saldo/(desenho.length-j));
        const h=(j?4:6)+extra; saldo-=extra;
        const xs=espelho?l.map(i=>10-i).reverse():l;
        let x=2;
        for(let i=0;i<xs.length;i+=2){
          const a=coluna(xs[i]), b=coluna(xs[i+1]);
          if(a>x)patios.push({x,y,w:a-x,h});
          r.push({x:a,y,w:b-a,h,andar:0});x=b;
        }
        if(x<W-2)patios.push({x,y,w:W-2-x,h});
        y+=h;
      }
      for(const x of [0,W-2])patios.push({x,y:inicio,w:2,h:y-inicio});
      if(tipo==='palaciano')torres=['O','L'];
    } else if (tipo === 'T' && n > 1) {
      // Upper floors recede behind a genuine transverse ground-floor plan.
      W=Math.max(22,W);
      faixas(W,1);
      const h1=lim(A[0]*0.55/W,6,12), w2=lim(W*(0.32+rng()*0.16),7,W-8);
      const h2=lim(A[0]*0.45/w2,6,14), x=lim((W-w2)*(0.35+rng()*0.30),3,W-w2-3);
      r.push({x:0,y,w:W,h:h1,andar:0},{x,y:y+h1,w:w2,h:h2,andar:0});
      patios.push({x:0,y:y+h1,w:x,h:h2},{x:x+w2,y:y+h1,w:W-x-w2,h:h2});
      y+=h1+h2; alas={x,w:w2};
    } else if (tipo === 'T' && n === 1) {
      // Corpo transversal e avanço frontal real; o eixo pode ficar deslocado.
      W = Math.max(18, W);
      const h1 = lim(A[0] * 0.62 / W, 7, 15), w2 = lim(W * (0.36 + rng() * 0.14), 7, W - 8), h2 = lim(A[0] * 0.38 / w2, 6, 14);
      const x = lim((W - w2) * (0.30 + rng() * 0.40), 3, W - w2 - 3);
      r.push({ x: 0, y: 0, w: W, h: h1, andar: 0 }, { x, y: h1, w: w2, h: h2, andar: 0 });
      patios.push({ x: 0, y: h1, w: x, h: h2 }, { x: x + w2, y: h1, w: W - x - w2, h: h2 });
      y = h1 + h2; alas = { x, w: w2 };
    } else if (tipo === 'retangulo' || tipo === 'torres' || tipo === 'mezanino' || tipo === 'T') {
      faixas(W, 0);
      if (tipo === 'torres') torres = rng.sim(0.5) ? ['O', 'L'] : [rng.um(['O', 'L'])];
      if (tipo === 'T') alas = { x: lim(W * 0.28, 5, 12), w: lim(W * 0.45, 7, 20) };
    } else if (tipo === 'L' || tipo === 'degraus') {
      // retângulos aninhados: o de cima fica no canto do fundo, os de baixo abraçam pela direita e pela frente
      let w = 0, h = 0;
      for (let k = n - 1; k >= 0; k--) {
        if (k === n - 1 && n > 1) { w = lim(Math.sqrt(A[k] * (tipo === 'L' ? 1.1 : 1.5)), 8, 26); h = lim(A[k] / w, 7, 22); r.push({ x: 0, y: 0, w, h, andar: k }); continue; }
        if (n === 1) { // térrea em L: corpo no fundo e ala na direita ou na esquerda
          const proporcao = 0.54 + rng() * 0.17, w1 = lim(Math.sqrt(A[0]) * (1.05 + rng() * 0.35), 12, 34), h1 = lim(A[0] * proporcao / w1, 7, 16), w2 = lim(w1 * (0.36 + rng() * 0.19), 6, 14), h2 = lim(A[0] * (1 - proporcao) / w2, 6, 16), esq = rng.sim(0.5);
          r.push({ x: 0, y: 0, w: w1, h: h1, andar: 0 }, { x: esq ? 0 : w1 - w2, y: h1, w: w2, h: h2, andar: 0 }); patios.push({ x: esq ? w2 : 0, y: h1, w: w1 - w2, h: h2 }); w = w1; h = h1 + h2; break;
        }
        const dw = lim(A[k] / (h * 2.4), tipo === 'L' ? 7 : 6, 16), resto = A[k] - dw * h, dh = lim(resto / (w + dw), 6, 14);
        r.push({ x: w, y: 0, w: dw, h, andar: k }, { x: 0, y: h, w: w + dw, h: dh, andar: k }); w += dw; h += dh;
      }
      W = w; y = h;
    } else if (tipo === 'abraco') {
      if (n === 1) return forma('U', A, rng, esc);
      let k = n - 1; for (; k >= 2; k--) { const h = lim(A[k] / W, 7, 14); r.push({ x: 0, y, w: W, h, andar: k }); y += h; }
      const lw = lim(W * 0.36, 7, 13), df = lim(A[0] / (W - lw), 8, 20), db = lim((A[1] - lw * df) / W, 7, 14);
      r.push({ x: 0, y, w: W, h: db, andar: 1 }, { x: 0, y: y + db, w: lw, h: df, andar: 1 }, { x: lw, y: y + db, w: W - lw, h: df, andar: 0 }); y += db + df;
    } else if (tipo === 'U' || tipo === 'patio') {
      W = Math.max(W, 24); if (n > 1) faixas(W, 1);
      const a0 = A[0], lw = lim(W * (0.25 + rng() * 0.08), 7, 12), rw = lim(W * (0.24 + rng() * 0.09), 7, Math.min(12, W - lw - 5)), c = W - lw - rw; let resto = a0;
      if (n === 1) { const h = lim(a0 * 0.45 / W, 7, 12); r.push({ x: 0, y, w: W, h, andar: 0 }); y += h; resto -= W * h; }
      const hf = tipo === 'patio' ? 6 : 0; resto -= W * hf; const h = lim(resto / (lw + rw), 8, 18);
      r.push({ x: 0, y, w: lw, h, andar: 0 }, { x: W - rw, y, w: rw, h, andar: 0 }); patios.push({ x: lw, y, w: c, h, dentro: tipo === 'patio' }); y += h;
      if (hf) { r.push({ x: 0, y, w: W, h: hf, andar: 0 }); y += hf; }
    } else if (tipo === 'Z') {
      W=Math.max(24,W);
      if(n>1)faixas(W,1);
      const margem=2, largura=W-2*margem;
      const ala=lim(largura*(0.62+rng()*0.10),12,largura-4);
      const espinha=lim(largura*0.28,6,10), centro=margem+Math.floor((largura-espinha)/2);
      const h1=lim(A[0]*0.38/ala,6,12), h2=lim(A[0]*0.24/espinha,5,9), h3=lim(A[0]*0.38/ala,6,12);
      const direita=W-margem-ala;
      r.push({x:margem,y,w:ala,h:h1,andar:0},{x:centro,y:y+h1,w:espinha,h:h2,andar:0},
        {x:direita,y:y+h1+h2,w:ala,h:h3,andar:0});
      patios.push({x:margem+ala,y,w:largura-ala,h:h1},
        {x:margem,y:y+h1,w:centro-margem,h:h2},{x:centro+espinha,y:y+h1,w:W-margem-centro-espinha,h:h2},
        {x:margem,y:y+h1+h2,w:direita-margem,h:h3},
        {x:0,y,w:margem,h:h1+h2+h3},{x:W-margem,y,w:margem,h:h1+h2+h3});
      y+=h1+h2+h3;
    } else if (tipo === 'H') {
      W=Math.max(24,W);
      if(n>1)faixas(W,1);
      const margem=2, lw=lim(W*(0.24+rng()*0.06),6,11), rw=lim(W*(0.24+rng()*0.06),6,11);
      const c=W-2*margem-lw-rw;
      const h1=lim(A[0]*0.26/(lw+rw),5,9), h2=lim(A[0]*0.48/(W-2*margem),6,12), h3=lim(A[0]*0.26/(lw+rw),5,9);
      const dir=W-margem-rw;
      r.push({x:margem,y,w:lw,h:h1,andar:0},{x:dir,y,w:rw,h:h1,andar:0},
        {x:margem,y:y+h1,w:W-2*margem,h:h2,andar:0},
        {x:margem,y:y+h1+h2,w:lw,h:h3,andar:0},{x:dir,y:y+h1+h2,w:rw,h:h3,andar:0});
      patios.push({x:margem+lw,y,w:c,h:h1},{x:margem+lw,y:y+h1+h2,w:c,h:h3},
        {x:0,y,w:margem,h:h1+h2+h3},{x:W-margem,y,w:margem,h:h1+h2+h3});
      y+=h1+h2+h3;
    } else if (tipo === 'cruz') {
      // Connected cross: narrow central spine, wide transverse hall and front projection.
      W=Math.max(22,W);
      const w=lim(W*(0.36+rng()*0.10),8,W-10), x=Math.floor((W-w)/2);
      // Leave two exterior circulation lanes along the transverse hall.
      const margem=2;
      if(n>1)faixas(W,1);
      const h1=lim(A[0]*0.22/w,5,10), h2=lim(A[0]*0.56/W,7,14), h3=lim(A[0]*0.22/w,5,10);
      r.push({x,y,w,h:h1,andar:0},{x:margem,y:y+h1,w:W-2*margem,h:h2,andar:0},{x,y:y+h1+h2,w,h:h3,andar:0});
      for(const [yy,hh] of [[y,h1],[y+h1+h2,h3]])patios.push({x:0,y:yy,w:x,h:hh},{x:x+w,y:yy,w:W-x-w,h:hh});
      patios.push({x:0,y:y+h1,w:margem,h:h2},{x:W-margem,y:y+h1,w:margem,h:h2});
      y+=h1+h2+h3;alas={x,w};
    } else if (tipo === 'pavilhoes') { // bloco principal ao fundo e anexos térreos separados por jardim
      const a0 = A[0] * 0.55; faixas(W, 1); if (n === 1) { const h = lim(a0 / W, 7, 12); r.push({ x: 0, y, w: W, h, andar: 0 }); y += h; } else { const h = lim(a0 / W, 7, 12); r.push({ x: 0, y, w: W, h, andar: 0 }); y += h; }
      const w2 = lim(W * 0.36, 7, 13), h2 = lim(A[0] * 0.45 / (2 * w2), 7, 12), v = 4;
      patios.push({ x: 0, y, w: W, h: v }); r.push({ x: 0, y: y + v, w: w2, h: h2, andar: 0, solto: true }, { x: W - w2, y: y + v, w: w2, h: h2, andar: 0, solto: true }); patios.push({ x: w2, y: y + v, w: W - 2 * w2, h: h2 }); y += v + h2;
    }
    return { W, D: y, rets: r, patios, torres, alas };
  }

  // ---------- peças ----------
  const distCor = (a, b) => { if (!a || !b) return 999; const p = (h) => [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const CORES = { creme: 'e8dcc0', bege: 'd8c6a0', amarelo: 'e8c83c', laranja: 'e08030', rosa: 'f0a0c0', vermelho: 'b03028', marrom: '7a5230', verde: '4c9040', lima: 'a0d040', roxo: '704090', violeta: 'a070c0', lilas: 'b898d8', azul: '3860b0', 'azul-claro': '88c0e8', turquesa: '40b0a8', cinza: '909090', branco: 'f0f0f0', preto: '282828', dourado: 'd0a040' };
  const BLOCO = { creme: 1, bege: 1, amarelo: 2, dourado: 2, laranja: 3, rosa: 4, vermelho: 5, marrom: 6, verde: 7, lima: 8, roxo: 9, violeta: 10, lilas: 10, azul: 11, 'azul-claro': 12, turquesa: 12, cinza: 13, preto: 13, branco: 14 };
  const bloco = (cor) => 'bc_block_1*' + (typeof cor === 'number' ? cor : BLOCO[cor] || 13);
  const altPeca = (p) => { if (p.alt) return p.alt; const m = G.mobi(p.c) || {}; return Math.max(1, (p.pilha || 1) * Math.max(m.z || 0, p.pilha > 1 ? 0 : (m.top || 4.6) - 0.6)); };
  function pecas(T, spec, rng) {
    const cor = spec.cores || {}, op = [T.parede].concat(T.paredesAlt || []).filter((p) => p && G.mobi(p.c));
    let parede = rng.sim(0.5) ? op[0] : rng.um(op);
    if (cor.parede) { const b = op.map((p) => [distCor((G.mobi(p.c) || {}).cor, CORES[cor.parede]), p]).sort((x, y) => x[0] - y[0])[0]; parede = b && b[0] < 70 ? b[1] : { c: bloco(cor.parede), frente: 4, lado: 2, w: 1, pilha: 4, alt: 4 }; }
    if(spec.referencia&&!cor.parede){
      const similares=op.filter(p=>spec.referencia.materiais.includes(p.c));
      if(similares.length)parede=rng.um(similares);
    }
    if(spec.materiais?.parede&&G.materialCombina&&!cor.parede){
      const materiais=op.filter(p=>G.materialCombina(p.c,spec.materiais.parede));
      if(materiais.length)parede=rng.um(materiais);
    }
    if (!parede) parede = { c: bloco('cinza'), frente: 4, lado: 2, w: 1, pilha: 4, alt: 4 };
    const tel = (T.telhado || []).filter((t) => G.mobi(t.c));
    let telhado = tel.length ? rng.um(tel) : null;
    if(spec.referencia&&!cor.telhado){
      const similares=tel.filter(p=>spec.referencia.materiais.includes(p.c));
      if(similares.length)telhado=rng.um(similares);
    }
    if (cor.telhado && tel.length) {
      const todos = Object.values(G.TEMAS).flatMap((t) => t.telhado || []).filter((t) => G.mobi(t.c));
      telhado = todos.find((t) => t.cor === cor.telhado) || todos.map((t) => [distCor(G.mobi(t.c).cor, CORES[cor.telhado]), t]).sort((a, b) => a[0] - b[0])[0][1];
    }
    const corP = (G.mobi(parede.c) || {}).cor, corBloco = [...new Set(Object.values(BLOCO))].filter((n) => G.mobi('bc_block_1*' + n)).map((n) => [distCor(corP, G.mobi('bc_block_1*' + n).cor), n]).sort((a, b) => a[0] - b[0])[0][1];
    // bloco colorido: um giro só, para a cor das duas faces ficar igual
    const giroUnico = (q) => (q && /^bc_block/.test(q.c) ? { ...q, frente: 2, lado: 2 } : q); parede = giroUnico(parede);
    return { parede, telhado, div: T.divisoria && G.mobi(T.divisoria.c) ? giroUnico(T.divisoria) : { c: bloco(corBloco), frente: 4, lado: 2, w: 1, alt: 1 }, guarda: T.guarda && G.mobi(T.guarda.c) ? giroUnico(T.guarda) : null, degrau: T.degrau && G.mobi(T.degrau.c) ? T.degrau.c : bloco(corBloco), bloco: bloco(corBloco), pilar: T.pilar && G.mobi(T.pilar.c) && G.mobi(T.pilar.c).w === 1 && G.mobi(T.pilar.c).d === 1 && G.mobi(T.pilar.c).top > 3.3 ? T.pilar.c : null, janela: T.janela && G.mobi(T.janela.c) ? T.janela : null, porta: T.porta && G.mobi(T.porta.c) ? T.porta : null };
  }

  // ---------- planta ----------
  G.planta = function (spec, rng) {
    const explicito=G.ARQUETIPOS.includes(spec.arquetipo);
    const pool=rng.baralha(G.candidatosTipo(spec));
    let p=null;
    for(let i=0;i<7;i++){
      const arquetipo=explicito?spec.arquetipo:pool[Math.floor(i/2)%pool.length];
      p=planta({...spec,arquetipo,folga:Math.max(0.9,Math.min(1.2,Number(spec.folga)||1))+(i%3)*0.08},rng);
      if(p.fechada||(p.andares===(spec.andares||1)&&p.escadas>=p.andares-1))return p;
    }
    return p;
  };
  // fachada fechada: volumes com todos os andares empilhados, telhado inteiro
  function formaFechada(arq, n, total, rng) {
    if(perfis.includes(arq)||arq==='passarela'){
      const f=forma(arq,[total/n],rng);
      return {...f,vol:f.rets.map(q=>({...q,n:q.y===0?n:Math.max(1,n-1)})),rets:[],patios:[]};
    }
    const lim = (v, a, b) => Math.max(a, Math.min(b, Math.round(v))), W = lim(Math.sqrt(total / n) * (1.5 + rng() * 0.4), 14, 34), D = lim(W * 0.42, 7, 11), v = [{ x: 0, y: 0, w: W, h: D, n }], m = Math.max(1, n - 1); let h = D;
    const aw = lim(W * (0.26 + rng() * 0.12), 5, 10), ah = lim(D * (0.55 + rng() * 0.35), 4, 7);
    if (arq === 'L') { v.push({ x: rng.sim(0.5) ? 0 : W - aw, y: D, w: aw, h: ah, n: m }); h += ah; }
    else if (arq === 'patio') {
      const bw=lim(aw,5,Math.min(10,Math.floor((W-5)/2))), bh=Math.max(6,ah);
      v.push({x:0,y:D,w:bw,h:bh,n:m},{x:W-bw,y:D,w:bw,h:bh,n:m},{x:0,y:D+bh,w:W,h:4,n:1});
      h+=bh+4;
    }
    else if (arq === 'U' || arq === 'abraco') { const bw = lim(aw + rng.int(-2, 2), 5, Math.min(12, W - aw - 3)), bh = lim(ah + rng.int(-2, 2), 4, 8); v.push({ x: 0, y: D, w: aw, h: ah, n: m }, { x: W - bw, y: D, w: bw, h: bh, n: m }); h += Math.max(ah, bh); }
    else if (arq === 'T') { const c = lim(W * 0.36, 6, 11), y = lim(D * 0.4, 3, 4); v.push({ x: (W - c) >> 1, y: D, w: c, h: y, n }); h += y; }
    else if (arq === 'torres') { v.push({ x: 0, y: D - 4, w: 5, h: 6, n: n + 1 }, { x: W - 5, y: D - 4, w: 5, h: 6, n: n + 1 }); h += 2; }
    else if (arq === 'degraus' || arq === 'mezanino') { const c = lim(W * 0.6, 8, 20); v.push({ x: rng.sim(0.5) ? 0 : W - c, y: D, w: c, h: 5, n: 1 }); h += 5; }
    else if (arq === 'Z') {
      const ala=lim(W*0.68,9,W-3),espinha=lim(W*0.30,5,9),x=Math.floor((W-espinha)/2);
      v.length=0;v.push({x:0,y:0,w:ala,h:D,n},{x,y:D,w:espinha,h:ah,n:m},{x:W-ala,y:D+ah,w:ala,h:D,n:m});h=2*D+ah;
    }
    else if (arq === 'H') {
      const lw=lim(W*0.25,4,8),rw=lim(W*0.28,4,9),x=W-rw;
      v.length=0;v.push({x:0,y:0,w:lw,h:D+2*ah,n},{x,y:0,w:rw,h:D+2*ah,n},{x:lw,y:ah,w:W-lw-rw,h:D,n:m});h=D+2*ah;
    }
    else if (arq === 'cruz') {
      const w=lim(W*0.42,6,W-8),x=Math.floor((W-w)/2);
      v.length=0;v.push({x,y:0,w,h:D,n},{x:0,y:D,w:W,h:ah,n},{x,y:D+ah,w,h:ah,n:m});h=D+2*ah;
    }
    else if (arq === 'pavilhoes') { v.push({ x: 0, y: D + 4, w: aw, h: 6, n: 1 }); h += 10; }
    return { W, D: h, rets: [], patios: [], torres: [], alas: null, vol: v };
  }
  // Pools use only existing, validated geometry primitives.
  G.PERFIS_COMPLEXIDADE = Object.freeze({
    simples: Object.freeze(['retangulo']),
    sofisticada: Object.freeze(['L','degraus','T']),
    monumental: Object.freeze(['patio','torres','U']),
    extrema: Object.freeze(['pavilhoes','patio','abraco','mezanino'])
  });
  G.candidatosComplexidade = function(spec){
    const pool=G.PERFIS_COMPLEXIDADE[spec.complexidade];
    if(!pool)return [];
    return pool.filter(a=>((spec.andares||1)>1||!['abraco','mezanino'].includes(a))&&((spec.andares||1)===1||a!=='T'));
  };
  function planta(spec, rng) {
    const T = G.TEMAS[spec.tema] || Object.values(G.TEMAS)[0], P = pecas(T, spec, rng), esc = { p: 0.95, m: 1.2, g: 1.6 }[spec.tamanho] || 1.2, nAnd = Math.max(1, Math.min(4, spec.andares || 1));
    const temas = [...new Set([spec.tema,...(Array.isArray(spec.temas)?spec.temas:[])])].filter(k=>G.TEMAS[k]).slice(0,3);
    const hibrido = temas.length>1;
    const temaSetor = (x,y,w,h) => hibrido ? temas[Math.min(temas.length-1,Math.floor(Math.max(0,x)*temas.length/Math.max(1,w)))] : spec.tema;
    const fechada = spec.modo === 'fechada', ext = spec.exterior || {};
    let arq = G.ARQUETIPOS.includes(spec.arquetipo) ? spec.arquetipo : rng.um(G.ARQUETIPOS.filter((a) => !(a === 'mezanino' && (spec.andares || 1) < 2) && !(a === 'abraco' && (spec.andares || 1) < 2)));
    if(hibrido && !spec.arquetipo){
      const candidatos = temas.some(k=>k==='medieval'||k==='gotico') ? ['torres','U','T'] : temas.includes('oriental') ? ['patio','pavilhoes','L'] : ['L','degraus','U'];
      arq=rng.um(candidatos);
    }
    const complexos=G.candidatosComplexidade(spec);
    if(!G.ARQUETIPOS.includes(spec.arquetipo)&&complexos.length)arq=rng.um(complexos);
    const por = distribuir(spec, rng), aP = altPeca(P.parede);
    let HA = Math.max(3, Math.min(5, Math.floor(aP + 0.3))); if (arq === 'mezanino' && !fechada) HA = 2;
    const HP = arq === 'mezanino' && !fechada ? Math.max(3, Math.min(5, Math.floor(aP + 0.3))) : HA;      // altura da parede do corpo do fundo
    let F, s = esc * (spec.folga || 1) * (({simples:0.92,sofisticada:1,monumental:1.08,extrema:1.12})[spec.complexidade]||1);
    if(spec.referencia)s*=Math.max(.92,Math.min(1.08,spec.referencia.proporcao));
    const AREA = () => por.map((l) => l.reduce((a, t) => a + area(t) * 1.35 * s, 0));
    let brutas = [], andaresUsados = [];
    if (fechada) { F = formaFechada(arq, nAnd, AREA().reduce((a, b) => a + b, 0), rng); andaresUsados = [0]; }
    for (let i = 0; i < 16 && !fechada; i++) {
      const st = G.sorteio(Math.floor(rng() * 1e9)); F = forma(arq, AREA(), st, s); if (F.W > 50 || F.D > 46) { s *= 0.88; continue; }
      brutas = []; andaresUsados = [...new Set(F.rets.map((q) => q.andar))]; for (const k of andaresUsados) {
        repartir(F.rets.filter(q=>q.andar===k&&!q.ponte),por[k],brutas,rng);
        for(const q of F.rets)if(q.andar===k&&q.ponte)brutas.push({...q,tipo:'corredor'});
      }
      if (!brutas.some((b) => b.sobra && b.sobra.length)) break; s *= 1.12;       // algum cômodo não coube: aumenta a casa
    }
    const R = spec.telhado === 'nenhum' || fechada ? 0 : G.perfilCobertura(spec,F.W,rng);   // profundidade do corpo com telhado
    const temExt = Object.keys(ext).filter((k) => ext[k]), nExt = temExt.length;
    const frente = nExt ? Math.min(13, 8 + Math.round(rng() * 2) + (nExt > 2 ? 2 : 0)) : 3;
    let dir = nExt > 1 && F.W < 34 ? rng.int(7, 10) : (nExt && rng.sim(0.4) ? rng.int(5, 7) : 2);
    const X0 = 0, Y0 = R ? R : 0;
    if(Object.values(spec.posicoesExterior || {}).includes('lateral')) dir=Math.max(dir,7);
    let W = Math.min(64, F.W + dir), H = Math.min(64, Y0 + F.D + frente);
    dir = W - F.W;
    const alt = [], S = [], dono = [];                                                          // S = altura cheia (chão ou topo do corpo fechado)
    for (let y = 0; y < H; y++) { alt.push(new Array(W).fill(0)); S.push(new Array(W).fill(0)); dono.push(new Array(W).fill(null)); }
    const itens = [], ocupado = {}, reservado = {}, salas = [], corpo = [];
    const por2 = (c, x, y, z, rot, grupo, sala, st) => { const it = { c, x, y, z: Math.round(z * 1000) / 1000, rot: G.giro(c, rot), grupo }; if (sala) it.sala = sala; if (st) it.st = st; itens.push(it); return it; };

    // cômodos
    brutas.forEach((b, i) => {
      const r = { x: X0 + b.x, y: Y0 + b.y, w: b.w, h: b.h }, nivel = b.andar * HA;
      const sl = { id: 's' + i, tipo: b.tipo, externo: false, andar: b.andar, nivel, bruto: r, ret: { x: r.x + 1, y: r.y + 1, w: r.w - 1, h: r.h - 1 }, parede: { N: false, O: false, S: false, L: false }, passagens: [] };
      if(b.ponte){
        sl.ponte=true;
        for(let x=r.x+1;x<r.x+r.w;x++)for(let y=r.y+1;y<r.y+r.h;y++)reservado[K(x,y)]=true;
      }
      if(sl.tipo==='varanda'&&sl.andar>0&&spec.jardimAlto)sl.paisagem=spec.paisagem||'linear';
      if (b.sobra && b.sobra.length) sl.junto = b.sobra;
      if(hibrido) sl.tema=temaSetor(r.x+r.w/2,r.y,F.W,F.D);
      salas.push(sl);
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { alt[y][x] = nivel; S[y][x] = nivel; dono[y][x] = sl; }
    });
    const doFundo = (x) => { for (let y = Y0; y < H; y++) if (dono[y] && dono[y][x]) return dono[y][x].bruto.y === Y0 ? dono[y][x] : null; return null; };
    // corpo do fundo, fechado, com telhado em cima
    if (R) for (let x = 0; x < F.W; x++) { const d = doFundo(x); if (!d) continue; let z = d.nivel + HP; if (F.alas && (x < F.alas.x || x >= F.alas.x + F.alas.w)) z = d.nivel + Math.max(2, HP - 1); for (let y = 0; y < Y0; y++) { S[y][x] = z; alt[y][x] = d.nivel; dono[y][x] = 'corpo'; } }
    for (const t of F.torres) { const tw = Math.min(R + 1, 5), x0 = t === 'O' ? 0 : F.W - tw; for (let y = 0; y < Y0; y++) for (let x = x0; x < x0 + tw; x++) if (dono[y][x] === 'corpo') { S[y][x] += HP; } }
    if (fechada) for (const q of F.vol) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { S[y][x] = Math.max(dono[y][x] ? S[y][x] : 0, q.n * HP); dono[y][x] = 'corpo'; }
    const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const casa = (x, y) => dentro(x, y) && !!dono[y][x];
    const altoDe = (x, y, d) => { if (dentro(x, y)) return S[y][x]; if (x >= W || y >= H) return 0; return d ? d.nivel + HP : 0; };     // fora do lote, à esquerda/fundo: parede externa

    // faces: tudo que é mais alto que a casa da frente ou da direita ganha parede
    const cantos = [], faces = { f: {}, l: {} }, baixas = { f: {}, l: {} }, por1 = (o, k, v) => { (o[k] = o[k] || []).push(v); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = dono[y][x], sl = d && d !== 'corpo' ? d : null, base = S[y][x];
      const n = altoDe(x, y - 1, sl), o = altoDe(x - 1, y, sl), no = altoDe(x - 1, y - 1, sl);
      const bN = sl && y === sl.bruto.y, bO = sl && x === sl.bruto.x;
      if (n > base) { por1(faces.f, y + '|' + base + '|' + n, x); if (sl && bN) sl.parede.N = true; ocupado[K(x, y)] = true; }
      if (o > base) { por1(faces.l, x + '|' + base + '|' + o, y); if (sl && bO) sl.parede.O = true; ocupado[K(x, y)] = true; }
      const topo = Math.max(base, n, o); if (no > topo + 1.5) { cantos.push([x, y, topo, no]); ocupado[K(x, y)] = true; }        // canto de fora
      if (sl && !ocupado[K(x, y)]) {
        if (bN && !(n > base)) { por1(baixas.f, y + '|' + base, x); ocupado[K(x, y)] = true; }
        else if (bO && !(o > base)) { por1(baixas.l, x + '|' + base, y); ocupado[K(x, y)] = true; }
      }
    }
    const abertas = {};   // casas de parede abertas para porta ou escada
    const livreIn = (sl, x, y) => x >= sl.ret.x && y >= sl.ret.y && x < sl.ret.x + sl.ret.w && y < sl.ret.y + sl.ret.h;

    // portas entre cômodos do mesmo andar
    const pai = {}; const raiz = (a) => (pai[a] === undefined || pai[a] === a ? a : (pai[a] = raiz(pai[a])));
    const lig = [];
    for (const a of salas) for (const b of salas) if (a !== b && a.andar === b.andar) {
      const c = [];
      if (a.bruto.y + a.bruto.h === b.bruto.y) for (let x = b.ret.x; x < b.ret.x + b.ret.w; x++) if (livreIn(a, x, b.bruto.y - 1)) c.push([x, b.bruto.y]);
      if (a.bruto.x + a.bruto.w === b.bruto.x) for (let y = b.ret.y; y < b.ret.y + b.ret.h; y++) if (livreIn(a, b.bruto.x - 1, y)) c.push([b.bruto.x, y]);
      if (c.length) lig.push({ a, b, c });
    }
    const integrada=l=>(spec.relacoesInteriores||[]).some(r=>r.tipo==='integrada'&&((r.a===l.a.tipo&&r.b===l.b.tipo)||(r.b===l.a.tipo&&r.a===l.b.tipo)));
    const ligOrdenadas=rng.baralha(lig);
    if((spec.relacoesInteriores||[]).length)ligOrdenadas.sort((a,b)=>Number(integrada(b))-Number(integrada(a)));
    const integracoes=[], conexoes=[];
    for (const l of ligOrdenadas) {
      const ra = raiz(l.a.id), rb = raiz(l.b.id); if (ra === rb && !rng.sim(0.25)) continue; pai[ra] = rb;
      const v = integrada(l) ? Math.min(5,l.c.length) : l.c.length >= 4 ? 2 : 1, emX = l.c[0][1] === l.c[l.c.length - 1][1] && l.c.length > 1 ? true : l.b.bruto.y === l.c[0][1];
      // porta perto da frente quando é parede lateral: assim o fundo fica livre para os móveis
      let i = emX ? Math.floor((l.c.length - v) / 2) + (l.c.length > 6 ? rng.int(-1, 1) : 0) : l.c.length - v; i = Math.max(0, i);
      conexoes.push({a:l.a.id,b:l.b.id,largura:v});
      if(integrada(l)&&v>=3)integracoes.push([l.a.tipo,l.b.tipo]);
      i=Math.min(i,l.c.length-v);
      for (let k = 0; k < v; k++) { const [x, y] = l.c[i + k]; abertas[K(x, y)] = l.b; delete ocupado[K(x, y)]; reservado[K(x, y)] = true; const q = emX ? [[x, y - 1, l.a], [x, y + 1, l.b]] : [[x - 1, y, l.a], [x + 1, y, l.b]]; for (const [px, py, sl] of q) { reservado[K(px, py)] = true; sl.passagens.push([px, py]); } }
    }
    // escadas
    const escadas=[], avisosVerticais=[];
    if(spec.materiais?.parede&&G.materialCombina&&!G.materialCombina(P.parede.c,spec.materiais.parede))avisosVerticais.push('Material de parede solicitado indisponível ou incompatível com a cor e o tema.');
    for(const r of spec.relacoesInteriores||[])if(!integracoes.some(p=>p.includes(r.a)&&p.includes(r.b)))avisosVerticais.push('Integração '+r.a+' / '+r.b+' não coube na planta.');
    const tipoEscada=spec.escada||(spec.terracos?'auto':'reta');
    const materialDegrau=G.mobi(P.degrau);
    const degrauValido=materialDegrau&&materialDegrau.pisa&&materialDegrau.w===1&&materialDegrau.d===1&&Math.abs(materialDegrau.z-1)<0.001;
    for (let k = 1; k < andaresUsados.length + 1; k++) {
      const op = [];
      for (const b of salas.filter((q) => q.andar === k - 1)) for (const a of salas.filter((q) => q.andar === k)) {
        if (a.bruto.y + a.bruto.h === b.bruto.y) for (let x = b.ret.x; x + 1 < b.ret.x + b.ret.w; x++) if (livreIn(a, x, b.bruto.y - 1) && livreIn(a, x + 1, b.bruto.y - 1) && b.ret.h >= HA) op.push({ a, b, x, y: b.bruto.y, dx: 0, dy: 1, p: Math.min(x - b.ret.x, b.ret.x + b.ret.w - 2 - x) * 3 + (b.tipo === 'banheiro' ? 30 : 0) + (a.tipo === 'banheiro' ? 30 : 0) + rng() * 4 });
        if (a.bruto.x + a.bruto.w === b.bruto.x) for (let y = b.ret.y; y + 1 < b.ret.y + b.ret.h; y++) if (livreIn(a, b.bruto.x - 1, y) && livreIn(a, b.bruto.x - 1, y + 1) && b.ret.w >= HA) op.push({ a, b, x: b.bruto.x, y, dx: 1, dy: 0, p: (b.ret.y + b.ret.h - 2 - y) * 2 + (b.tipo === 'banheiro' ? 30 : 0) + (a.tipo === 'banheiro' ? 30 : 0) + rng() * 8 });
      }
      op.sort((q, w) => q.p - w.p);
      // Só usa uma escada dobrada se o trajeto e os dois acessos couberem.
      let curva=null;
      if(tipoEscada!=='reta'&&degrauValido){
        const tipos=tipoEscada==='auto'?rng.baralha(['L','U','curva','reta']):[tipoEscada];
        busca: for(const tipo of tipos){
          if(tipo==='reta')break;
          for(const o of op)for(const lado of [1,-1]){
            const tr=G.tracarEscada(tipo,HA,lado);if(!tr)continue;
            const xy=({u,v})=>({x:o.x+o.dx*u+o.dy*v,y:o.y+o.dy*u+o.dx*v});
            const pontos=tr.pontos.map(p=>({...xy(p),altura:p.altura}));
            const cima=xy({u:-1,v:0}),baixo=xy(tr.chegada);
            const livre=(p,sl)=>dentro(p.x,p.y)&&dono[p.y][p.x]===sl&&livreIn(sl,p.x,p.y)&&!ocupado[K(p.x,p.y)]&&!reservado[K(p.x,p.y)];
            if(!livre(cima,o.a)||!livre(baixo,o.b))continue;
            if(new Set(pontos.map(p=>K(p.x,p.y)).concat(K(baixo.x,baixo.y))).size!==pontos.length+1)continue;
            if(!pontos.every((p,i)=>i===0?dentro(p.x,p.y)&&dono[p.y][p.x]===o.b&&!reservado[K(p.x,p.y)]:livre(p,o.b)))continue;
            curva={...o,tipo,trajeto:pontos,cima,baixo};break busca;
          }
        }
      }
      if(curva){
        escadas.push(curva);
        for(const p of curva.trajeto){
          const key=K(p.x,p.y);abertas[key]=curva.b;ocupado[key]=true;reservado[key]=true;
          for(let q=0;q<p.altura;q++)por2(P.degrau,p.x,p.y,curva.b.nivel+q,2,'escada',curva.b.id);
        }
        for(const [p,sl] of [[curva.cima,curva.a],[curva.baixo,curva.b]]){
          reservado[K(p.x,p.y)]=true;abertas[K(p.x,p.y)]=sl;sl.passagens.push([p.x,p.y]);
        }
        continue;
      }
      const e = op.find((o) => { for (let i = -1; i <= HA; i++) for (let j = 0; j < 2; j++) { const x = o.x + o.dx * i + o.dy * j, y = o.y + o.dy * i + o.dx * j; if (i > 0 && (reservado[K(x, y)] || ocupado[K(x, y)])) return false; } return true; }) || op[0];
      if (!e) continue; escadas.push({...e,tipo:'reta'});
      if(tipoEscada!=='reta'&&tipoEscada!=='auto')avisosVerticais.push('Escada '+tipoEscada+' não coube entre os níveis '+k+' e '+(k+1)+'; foi usada uma reta.');
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < HA; i++) { const x = e.x + e.dx * i + e.dy * j, y = e.y + e.dy * i + e.dx * j; abertas[K(x, y)] = e.b; ocupado[K(x, y)] = true; reservado[K(x, y)] = true; for (let q = 0; q < HA - i; q++) por2(P.degrau, x, y, e.b.nivel + q, 2, 'escada', e.b.id); }
        const xt = e.x + e.dy * j - e.dx, yt = e.y + e.dx * j - e.dy, xb = e.x + e.dx * HA + e.dy * j, yb = e.y + e.dy * HA + e.dx * j;
        reservado[K(xt, yt)] = true; e.a.passagens.push([xt, yt]); if (dentro(xb, yb)) { reservado[K(xb, yb)] = true; e.b.passagens.push([xb, yb]); }
      }
    }

    // monta uma faixa contínua com peças de comprimento w (a última recua para terminar certinho)
    const corrida = (lista) => { lista.sort((a, b) => a - b); const o = []; let i = 0; while (i < lista.length) { let j = i; while (j + 1 < lista.length && lista[j + 1] === lista[j] + 1) j++; o.push([lista[i], lista[j] - lista[i] + 1]); i = j + 1; } return o; };
    const faixa = (p, emX, fixo, ini, n, z, grupo, sala) => {
      const w = p.w || 1; if (n < w && P.pilar && altPeca(p) > 2.9) { for (let k = 0; k < n; k++) por2(P.pilar, emX ? ini + k : fixo, emX ? fixo : ini + k, z, 4, grupo, sala); return; }
      if (n < w) { const b = p.alt && p.alt <= 1.6 ? 1 : Math.round(altPeca(p)); for (let k = 0; k < n; k++) for (let q = 0; q < b; q++) por2(P.bloco, emX ? ini + k : fixo, emX ? fixo : ini + k, z + q, 2, grupo, sala); return; }
      const m = G.mobi(p.c) || { z: 1 };
      for (let k = 0; k < n; k += w) { const at = Math.min(k, n - w), e = at < k ? 0.02 : 0; for (let q = 0; q < (p.pilha || 1); q++) por2(p.c, emX ? ini + at : fixo, emX ? fixo : ini + at, z + q * (m.z || 1) + e, emX ? p.frente : p.lado, grupo, sala); }
    };
    // Só mistura painéis estruturalmente equivalentes; o original permanece como fallback.
    const alternativas=hibrido?temas.map(k=>[G.TEMAS[k].parede,...(G.TEMAS[k].paredesAlt||[])].filter(p=>p&&G.mobi(p.c)).find(p=>{
      const a=G.mobi(p.c),b=G.mobi(P.parede.c);
      return b&&a.w===b.w&&a.d===b.d&&Math.abs(a.z-b.z)<0.001&&Math.abs(altPeca(p)-aP)<0.001&&(p.w||1)===(P.parede.w||1)&&(p.pilha||1)===(P.parede.pilha||1);
    })||P.parede):[];
    const parede = (emX, fixo, ini, n, z0, z1) => {
      const material=hibrido&&!(spec.cores||{}).parede?alternativas[temas.indexOf(temaSetor(emX?ini+n/2:fixo,0,F.W,F.D))]||P.parede:P.parede;
      let z = z0; while (z1 - z > 0.4) { const falta = z1 - z; if (falta >= Math.min(3, aP - 1.2)) { faixa(material, emX, fixo, ini, n, z, 'parede'); z += Math.min(falta, HP); } else { faixa({ c: P.bloco, frente: 2, lado: 2, w: 1, alt: 1 }, emX, fixo, ini, n, z, 'parede'); z += 1; } }
    };
    const janelas = [];
    for (const [x, y, z0, z1] of cantos) { // canto de fora: uma peça de frente e uma de lado, recuadas sobre as vizinhas
      const w = P.parede.w || 1, m = G.mobi(P.parede.c) || { z: 1 };
      for (let z = z0; z1 - z > 0.4; z += HP) for (let q = 0; q < (P.parede.pilha || 1); q++) { const zz = z + q * (m.z || 1) + 0.01; por2(P.parede.c, Math.max(0, x - w + 1), y, zz, P.parede.frente, 'parede'); if (!P.parede.pilha || P.parede.pilha < 2) por2(P.parede.c, x, Math.max(0, y - w + 1), zz, P.parede.lado, 'parede'); }
    }
    for (const k of Object.keys(faces.f)) { const [y, z0, z1] = k.split('|').map(Number); for (const [ini, n] of corrida(faces.f[k].filter((x) => !abertas[K(x, y)]))) { parede(true, y, ini, n, z0, z1); janelas.push({ emX: true, fixo: y, ini, n, z0, z1 }); } }
    for (const k of Object.keys(faces.l)) { const [x, z0, z1] = k.split('|').map(Number); for (const [ini, n] of corrida(faces.l[k].filter((y) => !abertas[K(x, y)] && !itens.some((i) => i.grupo === 'parede' && i.x === x && i.y === y && G.celulas(i).length === 1 && i.z >= z0)))) { parede(false, x, ini, n, z0, z1); janelas.push({ emX: false, fixo: x, ini, n, z0, z1 }); } }
    const bz = P.div;
    for (const k of Object.keys(baixas.f)) { const [y, z] = k.split('|').map(Number); for (const [ini, n] of corrida(baixas.f[k].filter((x) => !abertas[K(x, y)]))) faixa(bz, true, y, ini, n, z, 'divisoria'); }
    for (const k of Object.keys(baixas.l)) { const [x, z] = k.split('|').map(Number); for (const [ini, n] of corrida(baixas.l[k].filter((y) => !abertas[K(x, y)]))) faixa(bz, false, x, ini, n, z, 'divisoria'); }

    // janelas e portas nas paredes altas
    let portas = 0, colPorta = 1; const semJanela = {};
    const fachada=G.perfilFachada(spec,G.sorteio(G.semente([spec.tipo,F.W,F.D,arq].join('|'))));
    if(spec.referencia?.ritmo&&P.janela){
      fachada.espaco=Math.max(1,Math.min(6,spec.referencia.ritmo-(P.janela.w||1)));
    }
    if (fechada) { // porta no meio da frente do corpo principal (ou do avanço central)
      const q = arq === 'T' ? F.vol[1] : F.vol[0], D = P.porta; colPorta = q.x + (q.w >> 1) - 1; if (arq === 'degraus' || arq === 'mezanino') colPorta = F.vol[1].x + (F.vol[1].w >> 1) - 1;
      let y = H - 1; while (y > 0 && !dono[y][colPorta]) y--; y++; for (let i = -2; i < 4; i++) semJanela[K(colPorta + i, y)] = true;
      if (D) { const dw = D.w || 1, fr = D.modo === 'frente'; if (!fr) for (let i = itens.length - 1; i >= 0; i--) if (itens[i].grupo === 'parede' && itens[i].z < HP - 0.6 && G.celulas(itens[i]).every(([a, b]) => b === y && a >= colPorta && a < colPorta + dw)) itens.splice(i, 1); por2(D.c, colPorta, y + (fr ? 1 : 0), D.z || 0, D.frente == null ? 4 : D.frente, 'porta'); }
    }
    for (const j of janelas.sort((a, b) => b.n - a.n)) {
      const J = P.janela; if (!J || j.z1 - j.z0 < 3 || j.n < 3) continue;
      const fx = j.emX ? j.ini : j.fixo + 1, fy = j.emX ? j.fixo + 1 : j.ini, atras = j.emX ? (j.fixo > 0 ? dono[j.fixo - 1][j.ini] : null) : (j.fixo > 0 ? dono[j.ini][j.fixo - 1] : null);
      const corpoAtras = atras === 'corpo' || !atras, jw = J.w || 1, andares = Math.max(1, Math.floor((j.z1 - j.z0) / HP + 0.2)), passo = jw + fachada.espaco + (j.n > 14 && fachada.nome!=='regular' ? 1 : 0);
      const qtd = Math.max(1, Math.floor((j.n - 1) / passo)), sobra = j.n - (qtd * passo - (passo - jw)); let meio = -1;
      if (corpoAtras && P.porta && j.emX && portas < 2 && dentro(fx, fy) && dono[fy][fx] && dono[fy][fx] !== 'corpo' && P.porta.modo === 'frente') meio = Math.floor(qtd / 2);
      for (let a = 0; a < andares; a++) for (let q = 0; q < qtd; q++) {
        const margem=Math.max(0,Math.min(sobra,Math.floor(sobra/2)+(fachada.alternar&&a%2?fachada.deslocamento:0)));
        const at = j.ini + margem + q * passo, x = j.emX ? at : j.fixo + (J.modo === 'frente' ? 1 : 0), y = j.emX ? j.fixo + (J.modo === 'frente' ? 1 : 0) : at;
        if (a === 0 && j.emX && semJanela[K(at, j.fixo)]) continue;
        if (!dentro(x, y) || reservado[K(x,y)] || (J.modo === 'frente' && (ocupado[K(x, y)] || S[y][x] > j.z0 + 1))) continue;
        if (a === 0 && q === meio) { const D = P.porta; por2(D.c, x, y, j.z0 + (D.z || 0), D.frente == null ? 4 : D.frente, 'porta'); reservado[K(x, y)] = true; dono[y][x].passagens.push([x, y]); portas++; continue; }
        if (J.modo === 'frente') por2(J.c, x, y, j.z0 + a * HP + (J.z == null ? 1 : J.z), j.emX ? (J.frente == null ? 4 : J.frente) : (J.lado == null ? 2 : J.lado), 'janela');
        else { // no vão: tira os painéis do trecho e põe a janela no lugar
          const cs = []; for (let i = 0; i < jw; i++) cs.push(j.emX ? K(at + i, j.fixo) : K(j.fixo, at + i));
          if(cs.some(k=>reservado[k]))continue;
          const z = j.z0 + a * HP, sai = itens.filter((i) => i.grupo === 'parede' && Math.abs(i.z - z) < HP - 0.5 && i.z >= z - 0.1 && G.celulas(i).some(([cx, cy]) => cs.includes(K(cx, cy))));
          const cob = new Set(sai.flatMap((i) => G.celulas(i).map(([cx, cy]) => K(cx, cy)))); if ([...cob].some((c) => !cs.includes(c))) continue;
          for (const i of sai) itens.splice(itens.indexOf(i), 1);
          por2(J.c, j.emX ? at : j.fixo, j.emX ? j.fixo : at, z, j.emX ? (J.frente == null ? 4 : J.frente) : (J.lado == null ? 2 : J.lado), 'janela');
        }
      }
    }

    // guarda-corpo na beira dos andares de cima, em cima da parede
    if (P.guarda) {
      const beira = { f: {}, l: {} };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (dentro(x, y - 1) && dono[y - 1][x] && dono[y - 1][x] !== 'corpo' && S[y - 1][x] > S[y][x] && !abertas[K(x, y)] && !reservado[K(x,y)]) por1(beira.f, y + '|' + S[y - 1][x], x);
        if (dentro(x - 1, y) && dono[y][x - 1] && dono[y][x - 1] !== 'corpo' && S[y][x - 1] > S[y][x] && !abertas[K(x, y)]) por1(beira.l, x + '|' + S[y][x - 1], y);
      }
      for (const [x, y, , z1] of cantos) { const d = dentro(x - 1, y - 1) && dono[y - 1][x - 1]; if (d && d !== 'corpo' && S[y - 1][x - 1] === z1 && !reservado[K(x,y)]) por1(beira.f, y + '|' + z1, x); }
      const topo = (z) => z + Math.max(0, aP - HP) * (aP - HP > 0.9 ? 0 : 1);
      for (const k of Object.keys(beira.f)) { const [y, z] = k.split('|').map(Number); for (const [i, n] of corrida(beira.f[k])) if (n >= (P.guarda.w || 1)) faixa(P.guarda, true, y, i, n, topo(z), 'guarda'); }
      for (const k of Object.keys(beira.l)) { const [x, z] = k.split('|').map(Number); for (const [i, n] of corrida(beira.l[k])) if (n >= (P.guarda.w || 1)) faixa(P.guarda, false, x, i, n, topo(z), 'guarda'); }
    }

    // Tramo independente para cada cômodo encostado na fachada posterior.
    const tramos=salas.filter(s=>s.bruto.y===Y0).map(s=>({sala:s.id,x:s.bruto.x,w:s.bruto.w}));
    // telhado do corpo do fundo: água para a frente e para a direita, cumeeira no fundo, beirada reta
    if (R || (fechada && spec.telhado !== 'nenhum')) {
      const cel = (x, y) => dentro(x, y) && dono[y][x] === 'corpo';
      const plano = spec.telhado === 'plano' || !P.telhado, ps = P.telhado ? Math.min(0.5, P.telhado.passo || 0.5) : 0.5;
      const folga = Math.max(0.5, Math.min(1.3, aP - HP + 0.6)), bei = plano ? 1 : 2, sobreposto = (x, y) => { const o = []; for (let j = 0; j <= bei; j++) for (let i = 0; i <= bei; i++) if (cel(x - i, y - j)) o.push(S[y - j][x - i]); return o; };
      for (let y = 0; y < (fechada ? F.D : Y0) + bei && y < H; y++) for (let x = 0; x < F.W + bei && x < W; x++) {
        // o telhado cobre o corpo, a parede que o reveste e uma casa de beiral, na frente e na direita
        const refs = sobreposto(x, y); if (!refs.length) continue;
        if (plano) { if (cel(x, y)) corpo.push([x, y, S[y][x]]); continue; }
        const meuZ = cel(x, y) ? S[y][x] : -1, maior = Math.max(...refs);
        for (const z of meuZ >= 0 && maior > meuZ ? [meuZ, maior] : [maior]) {
        const meu = (a, b) => !(cel(a, b) && S[b][a] > z) && sobreposto(a, b).includes(z) && a < W;
        if (!meu(x, y)) continue;
        let dx = 0, dy = 0, ex = 0; while (dx < 16 && meu(x + dx + 1, y)) dx++; while (dy < 16 && meu(x, y + dy + 1)) dy++;
        while (ex < 16 && x - ex - 1 >= 0 && meu(x - ex - 1, y)) ex++;
        if (fechada) { // cumeeira no meio: quatro águas
          // altura = distância até a beirada mais próxima (também na diagonal, para as calhas fecharem)
          const fora = (c, d) => c < 0 || d < 0 || !meu(c, d); let q = 0, rot = 4;
          for (let k = 1; k < 24; k++) { let o = null; for (let i = 0; i <= k && o === null; i++) for (const sg of i ? [i, -i] : [0]) { if (fora(x + sg, y + k)) { o = 4; break; } if (fora(x + k, y + sg)) { o = 2; break; } if (fora(x + sg, y - k)) { o = 0; break; } if (fora(x - k, y + sg)) { o = 6; break; } } if (o !== null) { q = k - 1; rot = o; break; } }
          por2(P.telhado.c, x, y, z + folga + ps * (q - 1), rot, 'telhado'); if (q > 0 && fora(x + q + 1, y + q + 1) && rot === 4 && fora(x + q + 1, y)) por2(P.telhado.c, x, y, z + folga + ps * (q - 1) + 0.01, 2, 'telhado'); continue;
        }
        if(spec.telhado==='independente'){
          const tramo=tramos.find(q=>x>=q.x&&x<q.x+q.w)||tramos.at(-1);
          if(tramo){
            const oeste=x-tramo.x,leste=tramo.x+tramo.w-1-x;
            const faixa=Math.max(0,Math.min(oeste,leste,dy));
            por2(P.telhado.c,x,y,z+folga+ps*(faixa-1),faixa===dy?4:oeste<leste?6:2,'telhado',tramo.sala);
            continue;
          }
        }
        const livreEsq = x - ex - 1 >= 0 && cel(x - ex - 1, y) && S[y][x - ex - 1] < z;       // torre no meio: também cai para a esquerda
        const d = Math.min(dx, dy), q = livreEsq ? Math.min(d, ex + 1) : d;
        por2(P.telhado.c, x, y, z + folga + ps * (q - 1), q === dy ? 4 : q === dx ? 2 : 6, 'telhado');
        if (dx === dy && q === d) por2(P.telhado.c, x, y, z + folga + ps * (q - 1) + 0.01, 2, 'telhado');      // espigão: as duas águas se encontram
        }
      }
      if (plano) { const pl = {}; corpo.forEach(([x, y, z]) => por1(pl, y + '|' + z, x)); for (const k of Object.keys(pl)) { const [y, z] = k.split('|').map(Number); for (const [i, n] of corrida(pl[k])) faixa({ c: P.bloco, frente: 2, lado: 2, w: 1, alt: 1 }, true, y, i, n, z - 1 + 0.02, 'telhado'); } }
    }

    // terreno: caminho da porta até a casa, pátios e áreas externas
    const yCasa = Y0 + F.D, entrada = fechada ? colPorta : (() => { // coluna do caminho: onde o térreo encosta na frente, perto do meio
      const op = []; for (let x = 1; x + 1 < F.W; x++) { let y = H - 1; while (y >= 0 && !dono[y][x]) y--; let y2 = H - 1; while (y2 >= 0 && !dono[y2][x + 1]) y2--; const d = dono[y] && dono[y][x]; if (d && d !== 'corpo' && d.nivel === 0 && dono[y2] && dono[y2][x + 1] === d && !ocupado[K(x, y)] && !ocupado[K(x + 1, y2)]) op.push([Math.abs(x - F.W / 2) + (d.tipo === 'banheiro' ? 20 : 0) + rng() * 3, x, d]); }
      op.sort((a, b) => a[0] - b[0]); return op[0] ? op[0][1] : 1;
    })();
    const cam = []; for (let j = 0; j < 2; j++) for (let y = H - 1; y >= 0; y--) { const x = entrada + j; if (dono[y][x] || (fechada && ocupado[K(x, y)])) { if (fechada) break; const d = dono[y][x]; if (d.passagens) d.passagens.push([x, y]); reservado[K(x, y)] = true; break; } cam.push([x, y]); reservado[K(x, y)] = true; }
    const zonas = [], zona = (x, y, w, h, tipo) => { if (w < 2 || h < 2) return; const sl = { id: 'e' + zonas.length, tipo, externo: true, andar: 0, nivel: 0, bruto: { x, y, w, h }, ret: { x, y, w, h }, parede: { N: false, O: false, S: false, L: false }, passagens: [] }; zonas.push(sl); for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (reservado[K(a, b)]) sl.passagens.push([a, b]); };
    const tiposExt = []; if (ext.piscina) tiposExt.push('piscina'); if (ext.praia) tiposExt.push('praia'); if (ext.garagem) tiposExt.push('garagem'); if (ext.churrasqueira) tiposExt.push('churrasco'); if (ext.jardim || ext.fonte || !tiposExt.length) tiposExt.push('jardim');
    const areas = [];
    if (fechada) { // reentrâncias da frente viram jardim
      const ult = {}; for (let y = 0; y < F.D; y++) { let x = 0; while (x < F.W) { if (dono[y][x]) { x++; continue; } let w = 0; while (x + w < F.W && !dono[y][x + w]) w++; const k = x + ',' + w; if (ult[k] && ult[k].y + ult[k].h === y) ult[k].h++; else areas.push(ult[k] = { x, y, w, h: 1 }); x += w; } }
    }
    for (const p of F.patios) areas.push({ x: X0 + p.x, y: Y0 + p.y, w: p.w, h: p.h, patio: true });
    if (frente > 4) { areas.push({ x: 0, y: yCasa, w: entrada, h: frente }, { x: entrada + 2, y: yCasa, w: W - entrada - 2, h: frente }); }
    if (dir >= 2) areas.push({ x: F.W, y: 0, w: dir, h: yCasa });
    // Paisagismo procedural: conserva a origem de cada área e escolhe seu uso pela relação com a casa.
    const pec = [];
    for (const a of areas) {
      const local = a.patio ? 'patio' : a.y >= yCasa ? 'frente' : a.x >= F.W ? 'lateral' : 'reentrancia';
      const q = { ...a, local };
      if (a.w >= 5 && a.x < entrada && a.x + a.w > entrada + 2 && cam.some(([x, y]) => x === entrada && y >= a.y && y < a.y + a.h)) {
        pec.push({ ...q, w: entrada - a.x }, { ...q, x: entrada + 2, w: a.x + a.w - entrada - 2 });
      } else pec.push(q);
    }
    const gr = pec.filter(a => a.w >= 2 && a.h >= 2);
    // Se faltam setores, divide o espaço disponível no eixo longo.
    while (gr.length < tiposExt.length) {
      const candidatos = gr.filter(a => Math.max(a.w, a.h) >= 8 && Math.min(a.w, a.h) >= 4).sort((a,b) => b.w*b.h-a.w*a.h);
      if (!candidatos.length) break;
      const a = candidatos[0], emX = a.w >= a.h, lado = emX ? a.w : a.h;
      const m = Math.max(4, Math.min(lado - 4, Math.round(lado * (0.42 + rng() * 0.16))));
      const b = emX ? { ...a, x:a.x+m, w:a.w-m } : { ...a, y:a.y+m, h:a.h-m };
      gr.splice(gr.indexOf(a), 1, emX ? { ...a,w:m } : { ...a,h:m }, b);
    }
    const pontosBase = (a,tipo) => {
      const menor=Math.min(a.w,a.h), area=a.w*a.h, patio=a.local==='patio'||a.local==='reentrancia';
      if(tipo==='piscina') return area + 12*menor + (patio && menor>=5 && arq!=='pavilhoes' ? 350 : 0) - (menor<4 ? 400 : 0);
      if(tipo==='jardim') return area + 8*menor + (patio ? 300 : 0) + (arq==='pavilhoes'&&patio ? 200 : 0);
      if(tipo==='garagem') return area + 10*menor + (a.local==='frente'||a.local==='lateral'?200:-200);
      if(tipo==='praia') return area + 8*menor + (a.local==='frente'?180:0);
      return area + 10*menor + (a.local==='frente'||a.local==='lateral'?120:0);
    };
    const pontos = (a,tipo) => {
      const desejado=(spec.posicoesExterior||{})[tipo];
      const local=a.local==='reentrancia'?'patio':a.local;
      return pontosBase(a,tipo)+(desejado===local&&Math.min(a.w,a.h)>=(tipo==='piscina'?4:2)?100000:0);
    };
    const pendentes = gr.map(a=>({...a, desempate:rng()*8}));
    const alocar=(a,tipo)=>{
      const n=zonas.length;
      zona(a.x,a.y,a.w,a.h,tipo);
      if(zonas.length===n) return;
      const z=zonas[n]; z.local=a.local;
      if(tipo==='jardim'&&spec.paisagem)z.paisagem=spec.paisagem;
      else if(tipo==='jardim') z.paisagem = a.local==='patio' && arq==='pavilhoes' ? 'conexao' : a.local==='patio'||a.local==='reentrancia' ? 'patio' : a.local==='lateral' ? 'linear' : 'frontal';
    };
    tiposExt.sort((a,b)=>Number(!!(spec.posicoesExterior||{})[b])-Number(!!(spec.posicoesExterior||{})[a]));
    for(const tipo of tiposExt){
      if(!pendentes.length) break;
      pendentes.sort((a,b)=>pontos(b,tipo)+b.desempate-pontos(a,tipo)-a.desempate);
      alocar(pendentes.shift(),tipo);
    }
    for(const a of pendentes) alocar(a,'jardim');
    for(const [tipo,local] of Object.entries(spec.posicoesExterior||{})){
      if(tiposExt.includes(tipo)&&!zonas.some(z=>z.tipo===tipo&&(z.local===local||(local==='patio'&&z.local==='reentrancia')))) avisosVerticais.push('Não foi possível posicionar '+tipo+' em '+local+'.');
    }
    if (frente <= 4) zona(0, yCasa, W, frente, 'entrada');

    // pisos: peças 2x2 com a última sobreposta, 1x1 nas sobras
    const pisoDe = (tipo, tema) => { const p = (G.TEMAS[tema] || T).piso || {}, l = (p[tipo] && p[tipo].length ? p[tipo] : p.padrao) || []; return l.filter((c) => G.mobi(c)); };
    const escolha = {}; const umPiso = (tipo, tema) => {
      const k=tipo+'|'+(tema||spec.tema), l=pisoDe(tipo,tema);
      if(escolha[k])return escolha[k];
      const mat=spec.materiais?.piso, candidatos=mat&&G.materialCombina&&['padrao','quarto','cozinha','banheiro'].includes(tipo)?l.filter(c=>G.materialCombina(c,mat)):[];
      if(spec.referencia&&!(spec.materiais||{}).piso){
        const vistos=l.filter(c=>spec.referencia.materiais.includes(c));
        if(vistos.length)return escolha[k]=rng.um(vistos);
      }
      return escolha[k]=l.length?rng.um((candidatos.length?candidatos:l).slice(0,3)):null;
    };
    const forrar = (r, c, z, sala, pula) => {
      if (!c) return; const [a, b] = G.pegada(c, 2), rot = 2;
      for (let y = r.y; y < r.y + r.h; y += b) for (let x = r.x; x < r.x + r.w; x += a) {
        const px = Math.max(r.x, Math.min(x, r.x + r.w - a)), py = Math.max(r.y, Math.min(y, r.y + r.h - b)); if (r.w < a || r.h < b) continue;
        if (pula && pula(px, py, a, b)) continue; por2(c, px, py, z + (px < x || py < y ? 0.01 : 0), rot, 'piso', sala);
      }
    };
    for (const sl of salas) { const t = sl.tipo, g = /banheiro|spa/.test(t) ? 'banheiro' : /cozinha/.test(t) ? 'cozinha' : /quarto|closet/.test(t) ? 'quarto' : t === 'varanda' ? 'externo' : 'padrao'; forrar(sl.bruto, umPiso(g,sl.tema) || umPiso('padrao',sl.tema), sl.nivel, sl.id); }
    const grama = umPiso('grama') || umPiso('externo'), pisoCam = umPiso('caminho') || umPiso('externo');
    for (const z of zonas) forrar(z.ret, z.tipo === 'jardim' || z.tipo === 'piscina' ? grama : /garagem|churrasco|entrada/.test(z.tipo) ? umPiso('externo') || pisoCam : z.tipo === 'praia' ? umPiso('areia') || grama : grama, 0, z.id, (x, y, a, b) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (!reservado[K(x + i, y + j)] && !ocupado[K(x + i, y + j)]) return false; return true; });
    const ys = cam.filter((c) => c[0] === entrada).map((c) => c[1]).sort((a, b) => a - b);
    for (let i = 0; i < ys.length; i += 2) { const y = Math.min(ys[i], H - 2); if (pisoCam) { const [a] = G.pegada(pisoCam, 2); if (a === 2) por2(pisoCam, entrada, y, 0.03, 2, 'piso'); else for (let q = 0; q < 4; q++) por2(pisoCam, entrada + (q & 1), y + (q >> 1), 0.03, 2, 'piso'); } }
    // Colunata de entrada: usa apenas pilares reais e células externas livres.
    const colunasEntrada=[];
    if(fachada.nome==='monumental'&&P.pilar){
      const bloqueadas=new Set(itens.filter(i=>i.grupo!=='piso').flatMap(i=>G.celulas(i).map(([x,y])=>K(x,y))));
      const pares=[[-2,3],[-4,5]];
      for(const [a,b] of pares){
        const y=yCasa+1, pontos=[{x:entrada+a,y},{x:entrada+b,y}];
        if(!pontos.every(p=>dentro(p.x,p.y)&&p.y<H-1&&!dono[p.y][p.x]&&!ocupado[K(p.x,p.y)]&&!reservado[K(p.x,p.y)]&&!bloqueadas.has(K(p.x,p.y))))continue;
        for(const p of pontos){
          por2(P.pilar,p.x,p.y,0,4,'pilar');
          ocupado[K(p.x,p.y)]=true;colunasEntrada.push(p);
        }
      }
    }
    // faixa de um quadradinho que sobra ao lado da casa vira vazio
    const usado = {}; itens.forEach((i) => G.celulas(i).forEach(([x, y]) => { usado[K(x, y)] = true; })); zonas.forEach((z) => { for (let y = z.ret.y; y < z.ret.y + z.ret.h; y++) for (let x = z.ret.x; x < z.ret.x + z.ret.w; x++) usado[K(x, y)] = true; });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!dono[y][x] && !usado[K(x, y)] && !reservado[K(x, y)]) alt[y][x] = -1;
    for (const sl of salas) { const v = {}; sl.passagens = sl.passagens.filter(([x, y]) => (v[K(x, y)] ? false : (v[K(x, y)] = true))); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dono[y][x] === 'corpo') ocupado[K(x, y)] = true;
    if(hibrido) for(const z of zonas) z.tema=temas[temas.length-1];
    const varandas=salas.filter(sl=>sl.tipo==='varanda').map(sl=>({sala:sl.id,andar:sl.andar,nivel:sl.nivel,ret:{...sl.ret}}));
    const terracos=spec.terracos&&!fechada?salas.filter(sl=>sl.tipo==='varanda').map(sl=>({sala:sl.id,nivel:sl.nivel,andar:sl.andar,ret:{...sl.ret}})):[];
    if(spec.terracos&&(fechada||new Set(terracos.map(t=>t.andar)).size<Math.min(nAnd,Number(spec.terracos)||1)))avisosVerticais.push('Nem todos os terraços pedidos couberam como áreas abertas em níveis distintos.');
    const desenhoEscadas=escadas.map(e=>({tipo:e.tipo,nivel:e.b.nivel,origem:{x:e.x,y:e.y},...(e.trajeto?{trajeto:e.trajeto,cima:e.cima,baixo:e.baixo}:{})}));
    // Identidade geométrica: não inclui classname, cores, móveis nem nome do arquétipo.
    // Normaliza a ordem dos retângulos para não confundir ordem de geração com outra planta.
    const ordenar = (l) => l.map((v) => v.join(',')).sort().join(';');
    const assinatura = [
      fechada ? 'fachada' : 'aberta', W, H, HA, R, entrada,
      ordenar(F.rets.map((r) => [r.x, r.y, r.w, r.h, r.andar])),
      ordenar(fechada ? F.vol.map((r) => [r.x, r.y, r.w, r.h, r.n]) : []),
      ordenar(salas.map((r) => [r.bruto.x, r.bruto.y, r.bruto.w, r.bruto.h, r.nivel])),
      ordenar(F.patios.map((r) => [r.x, r.y, r.w, r.h])),
      ordenar(zonas.map((r) => [r.ret.x, r.ret.y, r.ret.w, r.ret.h, r.tipo])),
      ordenar(escadas.map((e) => [e.x, e.y, e.dx, e.dy, e.b.nivel,...(e.trajeto?[e.tipo,...e.trajeto.map(p=>[p.x,p.y,p.altura].join(':'))]:[])])),
      F.torres.slice().sort().join(','), F.alas ? F.alas.x + ',' + F.alas.w : ''
    ].join('|');
    return { W, H, alt, coberturas:spec.telhado==='independente'&&P.telhado?tramos:[], porta: { x: entrada, y: H - 1, dir: 0 }, arquetipo: arq, assinatura, andares: fechada ? nAnd : andaresUsados.length, fechada, altAndar: HA, tema: spec.tema, temas, conexoes, integracoes, salas: salas.concat(zonas), ocupado, reservado, itens, escadas: escadas.length, desenhoEscadas, terracos, varandas, fachada:{...fachada,colunasEntrada}, avisos: (fechada ? ['Só a fachada: os cômodos de dentro não são montados.'] : []).concat(avisosVerticais), pecas: { parede: P.parede.c, telhado: P.telhado && P.telhado.c } };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
