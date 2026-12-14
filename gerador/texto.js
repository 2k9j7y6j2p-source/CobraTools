/* Texto: entende o pedido escrito, separa vários pedidos, acha mobis pelo nome e inventa ideias de quarto. */
(function (G) {
  'use strict';
  const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 }, RN = '(\\d{1,2}|' + Object.keys(NUM).join('|') + ')';
  const val = (n) => NUM[n] || +n || 1;
  const tem = (t, l) => l.split('|').find((p) => (' ' + t + ' ').includes(' ' + p + ' '));
  // [nome, palavras, tema sugerido, cômodos de fábrica]
  const TP = {
    halloween: ["Halloween", "halloween|dia das bruxas", "gotico", "masmorra salao biblioteca"],
    futuro: ["Base futurista", "base futurista|construcao futurista|futuristic base", "industrial", "laboratorio salao jogos quarto"],
    vertical: ["Arranha-céu", "arranha ceu|skyscraper|rascacielos", "industrial", "recepcao escritorio quarto varanda"],
    aeroporto: ["Aeroporto", "aeroporto|airport|aeropuerto", "moderno", "recepcao salao loja cafe deposito"],
    estacao: ["Estação ferroviária", "estacao ferroviaria|train station|estacion de tren", "industrial", "recepcao cafe deposito salao"],
    aldeia: ["Vilarejo", "vilarejo|aldeia|village|aldea", "medieval", "cozinha quarto quarto taverna deposito"],
    fazenda: ["Fazenda", "fazenda|granja|farm", "rustico", "cozinha deposito quarto varanda"],
    aquario: ["Aquário", "aquario|aquarium|acuario", "praia", "recepcao laboratorio salao"],
    zoo: ["Zoológico", "zoologico|zoo", "floresta", "recepcao varanda laboratorio deposito"],
    praca: ["Praça", "praca|plaza|town square", "grego", "varanda cafe palco"],
    parque: ["Parque", "parque|park", "floresta", "cafe varanda jogos"],
    estadio: ["Estádio", "estadio|stadium", "moderno", "salao academia bar banheiro"],
    teatro: ["Teatro", "teatro|theater|theatre", "luxo", "recepcao palco salao bar"],
    museu: ["Museu", "museu|museo|museum", "grego", "recepcao salao biblioteca deposito"],
    shopping: ["Shopping", "shopping|mall|centro comercial", "moderno", "loja loja loja cafe salao"],
    igreja: ["Igreja", "igreja|iglesia|church", "gotico", "capela salao palco"],
    hospital: ["Hospital", "hospital|clinica", "moderno", "recepcao laboratorio quarto quarto banheiro escritorio"],
    universidade: ["Universidade", "universidade|universidad|university", "moderno", "biblioteca laboratorio salao escritorio cafe"],
    palacio: ["Palácio", "palacio|palace", "luxo", "salaTrono salao jantar biblioteca quarto"],
    casa: ['Casa', 'casa|casinha|sobrado|lar|residencia|moradia|vivenda|villa|vila residencial', null, 'sala cozinha quarto banheiro'], mansao: ['Mansão', 'mansao|mansion|palacete|casa de luxo|residencia de luxo', 'luxo', 'sala cozinha jantar quarto quarto banheiro escritorio'],
    castelo: ['Castelo', 'castelo|fortaleza|castle|castillo', 'medieval', 'salaTrono salao quarto arsenal'], apartamento: ['Apartamento', 'apartamento|ape|loft|kitnet|flat', 'moderno', 'sala cozinha quarto banheiro'],
    cabana: ['Cabana', 'cabana|chale|rancho|bungalo|cottage', 'rustico', 'sala cozinha quarto'], taverna: ['Taverna', 'taverna|estalagem|hospedaria|pub', 'pirata', 'taverna cozinha quarto deposito'],
    templo: ['Templo', 'templo|santuario|dojo', 'grego', 'capela salao biblioteca'], hotel: ['Hotel', 'hotel|pousada|resort', 'luxo', 'recepcao quarto quarto quarto banheiro'],
    restaurante: ['Restaurante', 'restaurante|lanchonete|pizzaria|diner|boteco|bistro', 'retro', 'jantar cozinha bar'], cafe: ['Café', 'cafeteria|cafe tema|cafe grande|cafe pequeno|cafe', 'retro', 'cafe cozinha'],
    loja: ['Loja', 'loja tema|loja grande|loja pequeno|loja pequena|loja de|mercado|boutique', 'moderno', 'loja deposito recepcao'], escola: ['Escola', 'escola|academia de magia|faculdade', 'magia', 'biblioteca laboratorio salao quarto'],
    boate: ['Boate', 'boate|balada|discoteca|casa de shows|clube noturno', 'retro', 'palco bar salao'], escritorioPredio: ['Empresa', 'empresa|predio comercial|agencia', 'moderno', 'recepcao escritorio escritorio salao'],
    spaCasa: ['Spa', 'spa tema|spa grande|spa pequeno|casa de banho|centro de bem estar', 'oriental', 'recepcao spa banheiro'], bibliotecaCasa: ['Biblioteca', 'biblioteca publica|grande biblioteca|biblioteca tema|biblioteca grande|biblioteca pequeno', 'gotico', 'biblioteca escritorio salao'],
  };
  G.TIPOS = Object.fromEntries(Object.keys(TP).map((k) => [k, TP[k][0]]));
  const COM = { cinema:'sala de cinema|cinema|home theater', salaTrono: 'sala do trono|sala de trono|salas do trono|trono', quartoInfantil: 'quarto infantil|quartos infantis|quarto de crianca|quarto das criancas|quarto de bebe', sala: 'sala de estar|salas de estar|sala de tv|living|estar social|sala principal', jantar: 'sala de jantar|salas de jantar|jantar', jogos: 'sala de jogos|salas de jogos|fliperama|sala gamer|game room', recepcao: 'recepcao|lobby', quarto: 'suites master|suite master|quartos de hospedes|quarto de hospedes|quartos|quarto|suites|suite|dormitorio|dormitorios|alcova', cozinha: 'cozinha integrada|cozinha americana|cozinha aberta|cozinhas|cozinha', banheiro: 'banheiros|banheiro|lavabo', escritorio: 'escritorios|escritorio|home office', biblioteca: 'bibliotecas|biblioteca', closet: 'closets|closet', salao: 'salao de festas|saloes|salao', masmorra: 'masmorras|masmorra|calabouco|prisao', arsenal: 'arsenal|sala de armas', laboratorio: 'laboratorio|sala de pocoes', academia: 'academia', capela: 'capela|altar', deposito: 'deposito|porao|adega', palco: 'palco|pista de danca', bar: 'bar|bares', taverna: 'taverna', cafe: 'cafeteria', loja: 'loja|lojas', spa: 'spa|ofuro', sala2: 'salas|sala' };
  const EXT = { jardim: 'jardim zen|jardim japones|jardim interno|jardim|jardins|quintal|paisagismo', piscina: 'piscina de borda infinita|piscina lateral|piscina central|piscina|piscinas', praia: 'na praia|beira mar|mar|areia', garagem: 'garagem|carro|carros', churrasqueira: 'churrasqueira|churrasco|area gourmet', varanda: 'varanda|varandas|sacada', fonte: 'fonte|chafariz' };
  const COR = { 'azul-claro': 'azul claro|azuis claros', azul: 'azul|azuis', vermelho: 'vermelho|vermelha|vermelhos|vermelhas', verde: 'verde|verdes', amarelo: 'amarelo|amarela|amarelos|amarelas', laranja: 'laranja', roxo: 'roxo|roxa|roxos|roxas', rosa: 'rosa|rosas', branco: 'branco|branca|brancos|brancas', preto: 'preto|preta|pretos|pretas', cinza: 'cinza', marrom: 'marrom|marrons', bege: 'bege', dourado: 'dourado|dourada|dourados|douradas', turquesa: 'turquesa' };
  const MATERIAIS = { madeira:'madeira|carvalho|nogueira|wood|oak', marmore:'marmore|marble', pedra:'pedra|stone|granito', tijolo:'tijolo|tijolos|brick', concreto:'concreto|cimento|concrete', vidro:'vidro|glass', metal:'metal|aco|ferro|steel', tecido:'tecido|linho|veludo|fabric' };
  G.materialCombina = (c,material) => {
    const m=G.mobi(c); if(!m||!MATERIAIS[material])return false;
    return new RegExp('(?:^| )('+MATERIAIS[material]+')(?: |$)').test(norm((m.n||'')+' '+c));
  };
  const NEG = { planta: 'plantas|planta', tv: 'tv|televisao', tapete: 'tapetes|tapete', janela: 'janelas|janela', luz: 'luzes|luz', enfeite: 'enfeites|decoracao', jardim: 'jardim|quintal', cozinha: 'cozinha', banheiro: 'banheiro', telhado: 'telhado', piscina: 'piscina' };
  const ARQ = {
    passarela:'torres independentes com passarelas|torres independentes com passarela|torres independentes|pasarela',
    passarelas:'passarelas entre edificios|passarelas|passarela|ponte entre torres|skybridge',
    claustros:'patios interligados|claustros|patios conectados',
    "S": "em s|formato de s", "E": "em forma de e|formato de e|planta em e", "F": "em f|formato de f", "C": "em c|formato de c", "octogonal": "octogonal|octagono|octagonal", "circular": "circular|redonda|redondo|round", "diagonal": "diagonal escalonada|diagonal", "modular": "modular assimetrica|modular assimetrico|modular", "alas": "duas alas assimetricas|alas independentes|alas assimetricas", "palaciano": "complexo palaciano|palaciano|palaciana", "vilarejo": "vilarejo|aldeia|village|aldea", "multipatio": "multiplos patios|dois patios|double courtyard", "campus": "campus|multiplos edificios|varios edificios",
    Z: 'em z|formato de z|planta em z', H: 'em h|formato de h|planta em h', cruz: 'em cruz|formato de cruz|planta cruciforme|planta em cruz', L: 'em l|formato de l', U: 'em u|formato de u', T: 'em t|formato de t', torres: 'torres|torre', patio: 'patio|patio interno', mezanino: 'mezanino', pavilhoes: 'anexos|pavilhoes', degraus: 'terracos|em degraus' };


  const ANDAR = 'terreo|terrea|andar superior|piso superior|primeiro andar|segundo andar|terceiro andar|quarto andar|primeiro pavimento|segundo pavimento|terceiro pavimento|quarto pavimento|[1-4] (?:andar|pavimento)';
  const indiceAndar = (s) => /^(?:terreo|terrea|primeiro|1 )/.test(s) ? 0 : /^(?:andar superior|piso superior|segundo|2 )/.test(s) ? 1 : /^(?:terceiro|3 )/.test(s) ? 2 : 3;
  const aliasesComodo = Object.entries(COM).flatMap(([k,v]) => v.split('|').map(p => [p,k === 'sala2' ? 'sala' : k])).sort((a,b) => b[0].length-a[0].length);
  const nomesComodo = new Map(aliasesComodo);
  const rxComodo = () => new RegExp('\\b(?:' + RN + ' )?(' + aliasesComodo.map(x=>x[0]).join('|') + ')\\b','g');
  function lerAndares(texto) {
    const por = [], partes = String(texto || '').split(/[;.\n]+|,(?=\s*(?:(?:no|na) )?(?:t[eé]rre[oa]|(?:primeiro|segundo|terceiro|quarto|[1-4][º°o]?) (?:andar|pavimento))\s*:)/i);
    const add = (trecho, andar) => {
      // Do not turn explicitly negated rooms into assignments.
      const limpo = norm(trecho).replace(/\b(?:sem|nao quero|nada de) (?:o |a |os |as )?[a-z]+(?: (?:e|nem) [a-z]+)*/g,' ');
      for (const m of limpo.matchAll(rxComodo())) por.push({tipo:nomesComodo.get(m[2]),qtd:Math.min(6,val(m[1])),andar});
    };
    for (const parte of partes) {
      const colon = parte.indexOf(':');
      if (colon >= 0) {
        const inicio = norm(parte.slice(0,colon)).replace(/^(?:no|na|o|a) /,'').replace(/([1-4])o /,'$1 ');
        if (new RegExp('^(?:' + ANDAR + ')$').test(inicio)) { add(parte.slice(colon+1),indiceAndar(inicio)); continue; }
      }
      const n = norm(parte).replace(/\b([1-4])o (?=andar|pavimento)/g,'$1 ');
      const rx = new RegExp('\\b(?:no|na) ('+ANDAR+')\\b','g'); let inicio=0;
      for(const m of n.matchAll(rx)) { add(n.slice(inicio,m.index),indiceAndar(m[1])); inicio=m.index+m[0].length; }
    }
    const mapa = new Map();
    for(const c of por){const k=c.tipo+':'+c.andar; const a=mapa.get(k); if(a)a.qtd=Math.min(6,a.qtd+c.qtd); else mapa.set(k,c);}
    return Array.from(mapa.values());
  }
  function lerLimite(texto) {
    const a=String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const m=a.match(/\b(?:ate|no maximo|maximo de|limite de|orcamento de)\s+([0-9]{1,4}(?:[., ]\d{3})?)\s+(?:mobis|moveis|itens)\b/);
    return m ? Math.max(1,Math.min(4000,Number(m[1].replace(/[., ]/g,'')))) : null;
  }

  G.acharMobi = function (texto, catalogo) {
    const q = norm(texto), u = q.replace(/s$/, ''); if (u.length < 3) return null; let m = null, n = 0;
    const nota = (nome, c) => { const a = norm(nome); if (String(c).toLowerCase() === String(texto).trim().toLowerCase()) return 100; if (a === q || a === u) return 90; const p = a.split(' '); if (p[0] === u || p[0] === q) return 70 - p.length; if ((' ' + a + ' ').includes(' ' + u + ' ')) return 50 - p.length; return 0; };
    for (const c in G.MOBIS || {}) { const k = G.MOBIS[c], s = nota(k.n, c); if (s && s + 5 > n) { n = s + 5; m = { c, id: k.id, n: k.n, w: k.w, d: k.d, canstandon: k.pisa, cansiton: k.senta, canlayon: k.deita }; } }
    for (const k of catalogo || []) { const s = nota(k.name, k.classname); if (s > n) { n = s; m = k; } }
    return m;
  };
  // um pedido por linha (ou numerado, ou separado por ;)
  G.separarPedidos = (t) => String(t || '').split(/\n+/).flatMap(l => /;\s*(?:(?:no|na) )?(?:t[eé]rre[oa]|(?:primeiro|segundo|terceiro|quarto|[1-4][º°o]?) (?:andar|pavimento))\s*:/i.test(l) ? [l] : l.split(';')).map((l) => l.replace(/^\s*(?:\d+\s*[.)-]|[-*•])\s*/, '').trim()).filter((l) => norm(l).length > 2);

  const vocabulario = {
    house:'casa',school:'escola',escuela:'escola',restaurant:'restaurante',library:'biblioteca publica',
    apartment:'apartamento',cabin:'cabana',temple:'templo',store:'loja tema',modern:'moderno',
    contemporary:'contemporanea',small:'pequena',large:'grande',
    with:'com',con:'com',and:'e',y:'e',without:'sem',sin:'sem',one:'um',two:'dois',
    three:'tres',four:'quatro',cuatro:'quatro',floors:'andares',stories:'andares',storeys:'andares',
    bedrooms:'quartos',bedroom:'quarto',habitaciones:'quartos',habitacion:'quarto',kitchen:'cozinha',
    cocina:'cozinha',bathroom:'banheiro',bathrooms:'banheiros',bano:'banheiro',banos:'banheiros',
    garden:'jardim',jardin:'jardim',pool:'piscina',garage:'garagem',garaje:'garagem',gym:'academia',
    balcony:'varanda',balcon:'varanda',stairs:'escada',escalera:'escada',roof:'telhado',walls:'paredes',
    white:'branco',blanco:'branco',black:'preto',negro:'preto',blue:'azul',red:'vermelho',rojo:'vermelho',
    green:'verde',madera:'madeira',cristal:'vidro',piscin:'piscina',piscna:'piscina',mancao:'mansao'
  };
  function traduzir(t){
    return t.replace(/\b(dos|tres|cuatro|[1-4]) plantas\b/g,'$1 pisos').replace(/\bdos (pisos|habitaciones|banos)\b/g,'dois $1').replace(/\b([sefcuzhlt]) shaped\b|\ben forma de ([sefcuzhlt])\b/g,(_,a,b)=>'planta em '+(a||b))
      .replace(/\b(?:glass facade|fachada de cristal)\b/g,'fachada de vidro')
      .replace(/\b(?:flat roof|techo plano)\b/g,'telhado plano')
      .replace(/\b(?:japanese garden|jardin japones)\b/g,'jardim japones')
      .replace(/\b(?:living room|sala de estar)\b/g,'sala de estar')
      .replace(/\b(?:side pool|piscina al lado)\b/g,'piscina lateral')
      .replace(/\b(?:one|two|three|four|[1-4]) floor\b/g,m=>m+'s')
      .replace(/\b[a-z]+\b/g,k=>Object.hasOwn(vocabulario,k)?vocabulario[k]:k);
  }
  G.interpretar = function (texto, op) {
    op = op || {}; const andaresPedidos = lerAndares(texto), limitePedido = lerLimite(texto);
    // Referências são traduzidas para temas existentes, sem criar materiais fictícios.
    const referencias = [
      ['bauhaus|brutalismo|brutalista|contemporanea|contemporaneo|minimalista|minimalismo|le corbusier','moderno'],
      ['art deco|art nouveau','luxo'],
      ['japandi|arquitetura japonesa|estilo japones|estilo japonesa|jardim zen','oriental'],
      ['mediterraneo|mediterranea|toscan[oa]|provençal|provencal','rustico'],
      ['victoriano|victoriana|neogotico|neogotica','gotico'],
      ['loft industrial|estilo fabril','industrial']
    ];
    const todo = traduzir(norm(texto)); let t = todo; const ent = [], ign = [], sem = [], S = { texto, tema: null, tipo: null, tamanho: 'm', andares: 0, comodos: [], exterior: {}, cores: { parede: null, telhado: null, moveis: null }, telhado: 'detalhado', modo: 'aberta', arquetipo: null, limite: 4000, extras: [], sem, entendido: ent, ignorado: ign };
    t = (' ' + t + ' ').replace(/ (?:sem|nao quero|nada de) (?:o |a |os |as |nenhum |nenhuma )?([a-z]+(?: (?:e|nem|ou)(?: sem)? [a-z]+)*)/g, (x, l) => { let r = ''; for (const p of l.split(/ (?:e|nem|ou)(?: sem)? /)) { const k = Object.keys(NEG).find((n) => tem(p, NEG[n])); if (k) { sem.push(k); ent.push('sem ' + p); } else r += ' ' + p; } return r; });
    S.opcionais=[];
    t=t.replace(/\bgaragem subterranea( se (?:suportada|possivel))?\b/g,(_,opcional)=>{
      if(opcional)S.opcionais.push('garagem subterrânea');
      ign.push('Garagem subterrânea'+(opcional?' (opcional)':'')+' indisponível neste modelo');
      return ' ';
    });
    const tira = (p) => { t = (' ' + t + ' ').split(' ' + p + ' ').join(' , '); };
    let p = t.match(new RegExp(' ' + RN + ' (?:andar|andares|pisos|pavimentos) ')); if (p) { S.andares = Math.max(1, Math.min(4, val(p[1]))); t = t.replace(p[0], ' '); } else if (/ (terreo|terrea) /.test(t)) S.andares = 1; else if (/ sobrado /.test(t)) S.andares = 2;
    if (p = tem(t, 'pequeno|pequena|mini|compacto|compacta|aconchegante')) { S.tamanho = 'p'; tira(p); } else if (p = tem(t, 'enorme|gigante|grande|imenso|imensa|espacoso|espacosa|amplo|ampla')) { S.tamanho = 'g'; tira(p); } else if (p = tem(t, 'medio|media')) tira(p);
    if ((p = tem(t,'so a fachada|apenas a fachada|por fora|vista de fora|fechada')) || (!/\bfachada (de|em|com|assimetrica|monumental)\b/.test(todo) && (p=tem(t,'fachada')))) { S.modo = 'fechada'; tira(p); ent.push('só a fachada'); }
    if (sem.includes('telhado')) S.telhado = 'nenhum'; else if (p = tem(t, 'telhado plano|laje')) { S.telhado = 'plano'; tira(p); ent.push('telhado plano'); }
    // Reconhece a escada antes da planta em L/U: conceitos independentes.
    for(const [chave,nomes] of [
      ['jardimAlto','jardim multinivel|jardim suspenso|jardins multinivel|sky garden|jardin elevado'],
      ['sacadaAlta','varanda suspensa|sacada suspensa|balcon suspendido|raised balcony'],
      ['porAmbiente','telhados independentes por ambiente|telhados independentes|telhado por ambiente|independent roofs|techos independientes']
    ]){
      if(p=tem(t,nomes)){
        tira(p);ent.push(p);S[chave]=true;
        if(chave==='porAmbiente')S.telhado='independente';
        else if(!S.andares)S.andares=2;
      }
    }
    const pedidoEscada=t.match(/ escadas? (?:em l|em u|curvas?|em curva|retas?) /);
    if(pedidoEscada){
      const nome=pedidoEscada[0].trim();
      S.escada=/ em l$/.test(nome)?'L':/ em u$/.test(nome)?'U':/curva/.test(nome)?'curva':'reta';
      tira(nome);ent.push('escada '+S.escada);
    }else if(p=tem(t,'escadas|escada')){S.escada='auto';tira(p);}
    const pedidoTerraco=(' '+t+' ').match(/ (?:([1-4]|um|uma|dois|duas|tres|quatro) )?(terracos?) /);
    if(pedidoTerraco&&!/ (?:sem|nao quero) (?:um |os |o )?terracos? /.test(' '+todo+' ')){
      S.terracos=pedidoTerraco[1]?val(pedidoTerraco[1]):pedidoTerraco[2]==='terracos'?2:1;
      tira(pedidoTerraco[0].trim());ent.push(S.terracos+' terraço(s)');S.arquetipo='degraus';
    }
    if(/\bem e$/.test(todo))t+=' planta em e ';
    for (const k in ARQ) if (p = tem(t, ARQ[k])) { S.arquetipo = k; tira(p); ent.push(G.nomeArquetipo ? G.nomeArquetipo[k] : k); break; }
    for (const [campo, pal] of [['parede', 'paredes|parede'], ['telhado', 'telhado|teto'], ['moveis', 'moveis|movel|mobilia']]) for (const c in COR) { const r = t.match(new RegExp(' (?:' + pal + ') (?:de cor |na cor |em )?(?:' + COR[c] + ') ')); if (r) { S.cores[campo] = c; t = t.replace(r[0], ' , '); ent.push(campo + ': ' + c); break; } }
    S.materiais={};
    for(const [campo,alvos] of [['parede','paredes?|fachada'],['piso','pisos?|chao|assoalho'],['moveis','moveis|movel|mobilia']]){
      for(const [mat,nomes] of Object.entries(MATERIAIS)){
        const re=new RegExp('\\b(?:'+alvos+') (?:de |em |com )?(?:'+nomes+')\\b');
        const m=t.match(re);
        if(m){S.materiais[campo]=mat;tira(m[0]);ent.push(campo+' · '+mat);break;}
      }
    }
    const paletas=[['tons neutros','bege','branco'],['tons terrosos','bege','marrom'],['preto e branco','branco','preto'],['tons pasteis','creme','rosa'],['tons de madeira','bege','marrom']];
    for(const [frase,parede,moveis] of paletas)if(tem(t,frase)){
      S.cores.parede=S.cores.parede||parede;S.cores.moveis=S.cores.moveis||moveis;tira(frase);ent.push('paleta: '+frase);break;
    }
    // First building mention wins; at the same position use the more specific phrase.
    const tipos = Object.entries(TP).flatMap(([k,v]) => v[1].split('|').map(p => ({k,p,i:(' '+todo+' ').indexOf(' '+p+' ')}))).filter(x=>x.i>=0).sort((a,b)=>a.i-b.i||b.p.length-a.p.length);
    const principal = tipos[0]; if(principal){S.tipo=principal.k;tira(principal.p);tira(principal.p.split(' ')[0]);}
    if (!S.tipo && /^(?:crie |gere |monte )?(?:um |uma )?spa\b/.test(todo)) { S.tipo='spaCasa'; tira('spa'); }
    let semQ = ' ' + t + ' '; for (const x of COM.quartoInfantil.split('|')) semQ = semQ.split(x).join(',');
    let melhor = 0; for (const k in G.TEMAS) { const T = G.TEMAS[k]; for (const s of [T.nome].concat(T.sinonimos || [])) { const n = norm(s); for (const v of [n, n.replace(/o$/, 'a'), n + 's']) if (n && semQ.includes(' ' + v + ' ') && n.length > melhor) { melhor = n.length; S.tema = k; S._t = v; } } }
    // Híbridos explícitos: estilos adjacentes ligados por conectores, não palavras soltas.
    const nomes = Object.entries(G.TEMAS).flatMap(([k,v]) => [v.nome,...(v.sinonimos||[]),...(k==='oriental'?['japones','japonesa']:[])].flatMap(n=>[norm(n),norm(n).replace(/o$/,'a')]).map(n=>({k,n}))).filter(x=>x.n).sort((a,b)=>b.n.length-a.n.length);
    const hits=[]; let cursor=0;
    while(cursor<todo.length){
      const h=nomes.find(x=>(cursor===0||todo[cursor-1]===' ')&&todo.slice(cursor,cursor+x.n.length)===x.n&&(cursor+x.n.length===todo.length||todo[cursor+x.n.length]===' '));
      if(h){hits.push({...h,i:cursor});cursor+=h.n.length;}else cursor++;
    }
    const mistura=[];
    for(let i=1;i<hits.length;i++){
      const a=hits[i-1],b=hits[i],entre=todo.slice(a.i+a.n.length,b.i).trim();
      if(a.k!==b.k&&/^(?:com|e|mais|misturado com|mesclado com|inspirado em)$/.test(entre)){
        for(const h of [a,b])if(!mistura.includes(h.k)&&mistura.length<3)mistura.push(h.k);
      }
    }
    if(mistura.length>1){S.temas=mistura;S.tema=mistura[0];for(const h of hits)if(mistura.includes(h.k))tira(h.n);ent.push('arquitetura híbrida: '+mistura.map(k=>G.TEMAS[k].nome).join(' + '));delete S._t;}
    if (S._t) { if (!/^(praia|mar|beira mar)$/.test(S._t)) tira(S._t); delete S._t; }
    const temaPedido=Object.keys(G.TEMAS).find(k=>tem(todo,'tema '+norm(G.TEMAS[k].nome)));
    if(temaPedido&&!S.temas){S.tema=temaPedido;tira(norm(G.TEMAS[temaPedido].nome));}
    const vistos = {};
    for (const k in COM) { const tipo = k === 'sala2' ? 'sala' : k, r = new RegExp(' (?:' + RN + ' )?(?:' + COM[k] + ') '), m = (' ' + t + ' ').match(r); if (m) { t = (' ' + t + ' ').replace(m[0], ' , '); if (!sem.includes(tipo)) { vistos[tipo] = 1; S.comodos.push({ tipo, qtd: Math.min(6, val(m[1])) }); } } }
    const jardim=todo.match(/\bjardim (japones|zen|frances|tropical|medieval|moderno)\b/);
    if(jardim&&!sem.includes('jardim')){
      S.paisagem=jardim[1]==='zen'?'japones':jardim[1];
      ent.push('jardim '+S.paisagem);
      tira(jardim[0]);S.exterior.jardim=true;
    }
    for (const k in EXT) if (p = tem(t, EXT[k])) { S.exterior[k] = true; tira(p); }
    S.posicoesExterior = {};
    for (const [tipo, nomes] of [['piscina','piscinas?'],['jardim','jardins?'],['garagem','garagem'],['churrasco','churrasqueira|churrasco']]) {
      const m = todo.match(new RegExp('\\b(?:'+nomes+') (?:na |no |ao |em |de |do |da )?(lateral|lado|frente|frontal|centro|central|patio interno|patio)\\b'));
      if(m) {
        const local = /lateral|lado/.test(m[1])?'lateral':/frente|frontal/.test(m[1])?'frente':'patio';
        S.posicoesExterior[tipo]=local; ent.push(tipo+' · '+local);
      }
    }
    if (S.tema === 'praia' && S.exterior.jardim == null) S.exterior.praia = true;
    const referencia = referencias.find(([nomes,k]) => G.TEMAS[k] && new RegExp('(?:^| )(?:'+nomes+')(?: |$)').test(todo));
    if(referencia && !S.tema){ S.tema=referencia[1]; ent.push('referência arquitetônica: '+G.TEMAS[S.tema].nome); }
    if(S.arquetipo==='passarela'&&!S.andares)S.andares=2;
    if(S.tipo==='vertical'&&!S.andares)S.andares=4;
    if(S.tipo==='aldeia'&&!S.andares)S.andares=1;
    if (!S.tipo) S.tipo = 'casa'; if (!S.tema) S.tema = TP[S.tipo][2] || 'moderno';
    const fab = {}; for (const c of TP[S.tipo][3].split(' ')) fab[c] = (fab[c] || 0) + 1;
    const poucos = S.comodos.reduce((a, c) => a + c.qtd, 0) < 3; if (poucos) for (const c in fab) if (!vistos[c] && !sem.includes(c)) S.comodos.push({ tipo: c, qtd: fab[c] });
    // Replace unscoped counts only for room types explicitly assigned to a floor.
    const fixos = andaresPedidos.filter(c=>!sem.includes(c.tipo));
    if(fixos.length){
      const tiposFixos=new Set(fixos.map(c=>c.tipo));
      S.comodos=S.comodos.filter(c=>!tiposFixos.has(c.tipo)).concat(fixos);
      S.andares=Math.max(S.andares,1+Math.max(...fixos.map(c=>c.andar)));
    }
    if(limitePedido !== null){S.limite=limitePedido; ent.push('limite de '+S.limite+' mobis');}
    if (!S.comodos.length) S.comodos.push({ tipo: 'sala', qtd: 1 });
    S.relacoesInteriores = [];
    if(/\bcozinha (?:integrada|americana|aberta|conectada)(?:\b)/.test(todo)&&!/\b(?:sem|nao quero) cozinha\b/.test(todo)){
      const destino=/cozinha (?:integrada|aberta|conectada) (?:a |ao |com a |com o )?sala de jantar/.test(todo)?'jantar':'sala';
      if(S.comodos.some(c=>c.tipo==='cozinha')&&S.comodos.some(c=>c.tipo===destino)){
        S.relacoesInteriores.push({a:'cozinha',b:destino,tipo:'integrada'});
        ent.push('cozinha integrada · '+destino);
      }
    }
    const total = S.comodos.reduce((a, c) => a + c.qtd, 0); if (!S.andares) S.andares = total > 7 ? 3 : total > 2 ? 2 : 1;
    if (sem.includes('jardim')) S.exterior.jardim = false; else if (S.exterior.jardim == null) S.exterior.jardim = true; if (sem.includes('piscina')) S.exterior.piscina = false;
    // Preferências de densidade independentes do estilo arquitetônico.
    const perfis = [
      ['ultra', /\b(?:ultra detalhad[ao]|maximo de detalhes|altissimo detalhamento)\b/g],
      ['detalhado', /\b(?:muito detalhad[ao]|rica em detalhes|decoracao abundante|alto detalhamento)\b/g],
      ['minimal', /\b(?:poucos mobis|pouca decoracao|decoracao essencial|baixa densidade)\b/g],
      ['equilibrado', /\b(?:decoracao equilibrada|densidade media)\b/g]
    ];
    for(const [perfil,re] of perfis){if(todo.match(re)){if(!S.perfil)S.perfil=perfil;t=t.replace(re,' ');}}
    if(S.perfil)ent.push('detalhamento: '+S.perfil);
    // Complexidade da planta, independente da densidade de decoração.
    const complexidades=[
      ['extrema', /\b(?:arquitetura extremamente complexa|complexidade extrema|construcao extremamente complexa|geometria elaborada)\b/g],
      ['monumental', /\b(?:arquitetura monumental|construcao monumental|mansao monumental|castelo monumental|complexidade monumental)\b/g],
      ['sofisticada', /\b(?:arquitetura sofisticada|construcao sofisticada|mansao sofisticada|complexidade alta)\b/g],
      ['simples', /\b(?:arquitetura simples|construcao simples|casa simples|complexidade baixa|planta simples)\b/g]
    ];
    for(const [nivel,re] of complexidades)if(todo.match(re)){if(!S.complexidade)S.complexidade=nivel;t=t.replace(re,' ');}
    if(S.complexidade)ent.push('complexidade arquitetônica: '+S.complexidade);
    const luzPerfis=[
      ['suave', /\b(?:iluminacao suave|iluminacao aconchegante|luz quente|iluminacao indireta)\b/g],
      ['intensa', /\b(?:iluminacao intensa|iluminacao abundante|bem iluminad[ao]|luz forte)\b/g],
      ['cinematografica', /\b(?:iluminacao cinematografica|iluminacao dramatica|luz de destaque)\b/g]
    ];
    for(const [perfil,re] of luzPerfis)if(todo.match(re)){if(!S.iluminacao)S.iluminacao={perfil};t=t.replace(re,' ');}
    const luzExt=/\b(?:jardim iluminado|jardins iluminados|iluminacao externa|iluminacao do jardim)\b/g;
    if(todo.match(luzExt)){S.iluminacao={...(S.iluminacao||{}),exterior:true};t=t.replace(luzExt,' ');}
    if(S.iluminacao)ent.push('iluminação: '+(S.iluminacao.perfil||'padrão')+(S.iluminacao.exterior?' + exterior':''));
    // o que sobrou depois de "com": mobi pedido pelo nome
    const LIXO = new Set('com e de da do das dos a o as os um uma uns umas em no na nos nas para pra por quero queria gostaria faca crie criar monte montar gere gerar quarto tema estilo bem muito muita muitos muitas que tenha ter tem mais todo toda bonito bonita lindo linda moderno area lugar ao lado perto dentro fora frente cheio cheia'.split(' '));
    for (const tr of t.split(/ , | e | com /)) { const w = tr.trim().split(' ').filter((x) => x && x !== ',' && !LIXO.has(x)); if (!w.length) continue; let q = 1; if (new RegExp('^' + RN + '$').test(w[0])) q = val(w.shift()); if (!w.length) continue; const nome = w.slice(0, 3).join(' '); if (nome.length > 2 && G.acharMobi(nome, op.catalogo || G.CATALOGO)) { S.extras.push({ texto: nome, qtd: Math.min(10, q), comodo: null }); ent.push((q > 1 ? q + ' ' : '') + nome); } else ign.push(nome); }
    ent.unshift(G.TIPOS[S.tipo], 'tema ' + G.TEMAS[S.tema].nome, S.andares + (S.andares > 1 ? ' andares' : ' andar')); for (const c of S.comodos) ent.push(c.qtd + '× ' + (NOME[c.tipo] || c.tipo) + (c.andar == null ? '' : ' · ' + (c.andar === 0 ? 'térreo' : (c.andar+1) + 'º nível'))); for (const k in S.exterior) if (S.exterior[k]) ent.push(k);
    return S;
  };
  const NOME = { sala: 'sala', quarto: 'quarto', quartoInfantil: 'quarto infantil', salaTrono: 'sala do trono', jantar: 'sala de jantar', jogos: 'sala de jogos', escritorio: 'escritório', salao: 'salão', laboratorio: 'laboratório', recepcao: 'recepção', deposito: 'depósito' };

  const EXTRAS_C = 'escritorio biblioteca closet jantar jogos academia bar quartoInfantil spa'.split(' '), EX = ['piscina', 'garagem', 'churrasqueira', 'varanda', 'fonte'], CP = ['branco', 'azul', 'amarelo', 'rosa', 'verde', 'bege', 'vermelho'];
  const COMBINA = { castelo: 'medieval gotico magia', taverna: 'pirata medieval rustico', templo: 'grego oriental', cabana: 'rustico floresta natal', escola: 'magia gotico moderno', spaCasa: 'oriental luxo moderno', boate: 'retro industrial kawaii', apartamento: 'moderno industrial luxo kawaii' };
  const VELHO = new Set(['medieval', 'gotico', 'magia', 'pirata', 'grego']);
  G.sugerirPedidos = function (semente, n, f) {
    f = f || {}; const r = G.sorteio(semente), o = [], ja = new Set();
    for (let i = 0; o.length < n && i < n * 30; i++) {
      let tipo = f.tipo, tema = f.tema; if (!tipo) tipo = r.um(tema ? Object.keys(TP).filter((k) => !COMBINA[k] || COMBINA[k].includes(tema)) : Object.keys(TP)); if (!tema) tema = r.um(COMBINA[tipo] ? COMBINA[tipo].split(' ') : Object.keys(G.TEMAS));
      const andares = f.andares || r.int(1, 3), tamanho = f.tamanho || r.um(['p', 'm', 'm', 'g']), c = {}; for (const x of TP[tipo][3].split(' ')) c[x] = (c[x] || 0) + 1;
      for (const x of r.baralha(EXTRAS_C.filter((x) => !c[x] && !(VELHO.has(tema) && /jogos|academia|closet/.test(x)))).slice(0, tamanho === 'p' ? 0 : r.int(0, 2))) c[x] = 1;
      const ext = r.baralha(EX.filter((x) => !(VELHO.has(tema) && /piscina|garagem|churras/.test(x)))).slice(0, r.int(0, 2)), cor = r.sim(0.3) && !VELHO.has(tema) ? r.um(CP) : null;
      const lista = Object.keys(c).map((x) => (c[x] > 1 ? c[x] + ' ' + (x === 'quarto' ? 'quartos' : (NOME[x] || x) + 's') : NOME[x] || x)).concat(ext, cor ? ['paredes ' + ({ branco: 'brancas', amarelo: 'amarelas', vermelho: 'vermelhas', azul: 'azuis', verde: 'verdes' }[cor] || cor)] : []);
      const texto = G.TIPOS[tipo] + ' ' + (tamanho === 'p' ? 'pequeno ' : tamanho === 'g' ? 'grande ' : '') + 'tema ' + G.TEMAS[tema].nome.toLowerCase() + ' de ' + andares + (andares > 1 ? ' andares' : ' andar') + ' com ' + lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1];
      if (ja.has(texto)) continue; ja.add(texto); o.push({ titulo: G.TIPOS[tipo] + ' · ' + G.TEMAS[tema].nome, texto, tema, tipo, tags: [andares + (andares > 1 ? ' andares' : ' andar')].concat(ext), dificuldade: Math.min(3, andares), semente: r.int(1, 2e9) });
    }
    return o;
  };
  // temas × construções × andares × tamanhos × formatos × cores × pares de cômodos extras × áreas de fora
  G.totalPossibilidades = () => Object.keys(G.TEMAS).length * Object.keys(TP).length * 4 * 3 * G.ARQUETIPOS.length * (CP.length + 1) * 46 * 16;
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
