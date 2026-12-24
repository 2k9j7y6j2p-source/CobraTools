/* Correção do quarto gerado: acha defeitos, conserta (troca > move > tira) e conta o que fez. Funciona no node e no navegador.
   G.corrigir(plano, spec, opcoes) → {plano, relatorio} | G.conferir(plano, spec, opcoes) → relatorio (não altera) | G.conferirCopia(json, opcoes)
   Garantia: para só quando uma rodada inteira não muda nada; por isso a segunda chamada também não muda. */
(function (G) {
  'use strict';
  const FOLGA = 0.15, SUBIDA = 1.1, VAO = 2, RODADAS = 6;
  const set = (t) => new Set(t.split(' '));
  const MOVEIS = set('movel luz planta tapete enfeite externo');   // o resto (parede, telhado, escada, divisoria, guarda…) é estrutura
  const CHATO = set('piso tapete');
  const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // peso de cada problema; grave = não pode sobrar
  const GRAVES = set('numeroInexistente numeroTrocado medidaErrada mobiTecnico foraDaVenda foraDoQuarto niveisDiferentes alturaInvalida colisao flutuando duplicado portaBloqueada passagemBloqueada salaBloqueada assentoPreso negado acimaDoLimite');
  const MEDIOS = set('comodoErrado temaErrado tamanhoErrado giroErrado enterrado assentoParaParede degrauSemPisar escondido repetido salaVazia faltaComodo salaSemCaminho');
  const NOMES = {
    numeroInexistente: 'número que não existe no hotel', numeroTrocado: 'número não batia com o mobi', medidaErrada: 'tamanho diferente do hotel', mobiTecnico: 'mobi técnico (wired, invisível…)', foraDaVenda: 'fora da venda',
    foraDoQuarto: 'fora do quarto', niveisDiferentes: 'em cima de um degrau do chão', alturaInvalida: 'altura que o hotel não aceita', colisao: 'dois mobis no mesmo lugar', flutuando: 'flutuando', duplicado: 'repetido em cima de outro igual',
    portaBloqueada: 'na frente da porta', passagemBloqueada: 'fechando a passagem', salaBloqueada: 'fechando o caminho do cômodo', assentoPreso: 'sem como chegar até ele', negado: 'você pediu sem isso', acimaDoLimite: 'passou do limite de mobis',
    comodoErrado: 'cômodo errado', temaErrado: 'não combina com o tema', tamanhoErrado: 'grande demais para o cômodo', giroErrado: 'giro que não existe', enterrado: 'enterrado no chão', assentoParaParede: 'virado para a parede', escondido: 'não aparece na tela', degrauSemPisar: 'degrau em que não dá para pisar',
    repetido: 'repetido demais', vizinhosIguais: 'dois iguais lado a lado', corDestoa: 'cor não combina com o cômodo', tapaVista: 'tapando o que está atrás', luzDemais: 'luz demais',
    salaVazia: 'cômodo vazio', salaEntulhada: 'cômodo cheio demais', faltaComodo: 'cômodo pedido que faltou', salaSemCaminho: 'cômodo sem caminho a pé',
  };

  // ---- gosto: o que cada cômodo aceita, quanto pode repetir, o que é o principal ----
  const FORA = set('jardim piscina praia garagem churrasco entrada varanda');
  const SO_EM = {
    vasoSanitario: set('banheiro'), piaBanheiro: set('banheiro spa quarto'), banheira: set('banheiro spa quarto'), chuveiro: set('banheiro spa academia piscina praia'),
    fogao: set('cozinha taverna cafe bar churrasco laboratorio varanda'), geladeira: set('cozinha taverna cafe bar churrasco loja jantar deposito varanda garagem academia escritorio jogos'), armarioCozinha: set('cozinha taverna cafe bar churrasco jantar deposito'),
    cama: set('quarto quartoInfantil masmorra spa'), camaSolteiro: set('quarto quartoInfantil masmorra spa taverna'), carro: set('garagem jardim entrada loja praia'),
    arvore: set('jardim piscina praia churrasco entrada varanda garagem'), churrasqueira: set('churrasco jardim varanda piscina praia'), piscina: set('piscina jardim praia spa'),
    guardaSol: set('piscina praia jardim varanda churrasco cafe entrada'), espreguicadeira: set('piscina praia jardim varanda spa churrasco'), poste: set('jardim piscina praia garagem churrasco entrada varanda'),
    guardaRoupa: set('quarto quartoInfantil closet corredor deposito loja arsenal palco'), trono: set('salaTrono salao palco capela masmorra taverna sala quarto'), caldeirao: set('laboratorio masmorra cozinha taverna deposito jardim salao'),
  };
  const PRINCIPAL = {
    sala: 'sofa tv rack', quarto: 'cama camaSolteiro', quartoInfantil: 'cama camaSolteiro', cozinha: 'fogao geladeira pia balcao', jantar: 'mesaJantar cadeira', banheiro: 'vasoSanitario piaBanheiro banheira chuveiro',
    escritorio: 'escrivaninha cadeiraEscritorio computador', biblioteca: 'estante', closet: 'guardaRoupa', salaTrono: 'trono', salao: 'mesaJantar cadeira', taverna: 'balcao mesaJantar mesaCafe', masmorra: 'camaSolteiro', arsenal: 'armadura',
    laboratorio: 'caldeirao', loja: 'balcao vitrine', cafe: 'balcao mesaCafe', bar: 'balcao banqueta', palco: 'instrumento caixaSom', academia: 'esporte', jogos: 'jogo', recepcao: 'balcao', capela: 'altar', spa: 'banheira',
    jardim: 'fonte', piscina: 'piscina', praia: 'guardaSol espreguicadeira piscina', garagem: 'carro', churrasco: 'churrasqueira', deposito: 'barril', varanda: '', corredor: '', entrada: '',
  };
  for (const k in PRINCIPAL) PRINCIPAL[k] = set(PRINCIPAL[k]);
  const FILEIRA = set('estante balcao armarioCozinha pia banqueta cadeira arbusto flor guardaRoupa vitrine piscina rack bancoExterno tocha estandarte');
  const LIM = { planta: 2, plantaG: 2, enfeite: 2, cadeira: 4, banqueta: 6, estante: 3, abajur: 2, luzMesa: 3, tocha: 6, estandarte: 4, armadura: 4, barril: 4, bau: 3, vitrine: 4, mesaCafe: 8, mesaJantar: 4, criado: 4, cama: 2, camaSolteiro: 4, poltrona: 4, arvore: 4, arbusto: 8, flor: 8, poste: 6, bancoExterno: 4, espreguicadeira: 6, guardaSol: 4, livros: 3, louca: 4, bebida: 4, comida: 4, esporte: 3, jogo: 3, instrumento: 2, escrivaninha: 4, computador: 4, cadeiraEscritorio: 4, caixaSom: 4, guardaRoupa: 4, carro: 2, tapeteP: 3, tapeteG: 2 };
  const NAO_APOIA = set('planta plantaG arvore arbusto flor poste abajur luzMesa tocha estandarte computador chuveiro guardaSol');
  const NA_PAREDE = set('estandarte tocha tv livros armarioCozinha vitrine chuveiro estante');
  const VOLUMOSO = set('guardaRoupa estante geladeira armarioCozinha vitrine lareira caixaSom');
  const SEM = {
    planta: 'planta plantaG flor arbusto arvore', plantas: 'planta plantaG flor arbusto arvore', flores: 'flor', arvores: 'arvore', televisao: 'tv', televisor: 'tv', tv: 'tv', tapete: 'tapeteG tapeteP', tapetes: 'tapeteG tapeteP',
    luz: 'abajur luzMesa tocha poste', luzes: 'abajur luzMesa tocha poste', abajur: 'abajur luzMesa', cama: 'cama camaSolteiro', vaso: 'planta plantaG', privada: 'vasoSanitario', livro: 'livros', bebidas: 'bebida', comidas: 'comida',
    carros: 'carro', brinquedos: 'brinquedo', jogos: 'jogo', armario: 'guardaRoupa armarioCozinha', estatuas: 'estatua', bandeira: 'estandarte', piscina: 'piscina', cadeiras: 'cadeira', sofas: 'sofa',
  };
  const VIZINHOS_TEMA = {
    moderno: 'luxo industrial brasileiro retro kawaii', luxo: 'moderno grego oriental', rustico: 'medieval floresta brasileiro natal pirata', gotico: 'medieval magia', medieval: 'rustico gotico magia floresta pirata', pirata: 'medieval rustico praia',
    praia: 'brasileiro pirata floresta', brasileiro: 'praia rustico moderno floresta', natal: 'rustico', oriental: 'floresta luxo', floresta: 'rustico oriental magia brasileiro praia medieval', magia: 'gotico medieval floresta', grego: 'luxo', retro: 'moderno kawaii industrial', kawaii: 'moderno retro', industrial: 'moderno retro',
  };
  // época/estilo lido do nome quando o mobi não está em nenhuma lista
  const EPOCA = [
    ['natal', /xmas|christmas|natal|papai noel|rena\b/, 'natal'], ['halloween', /hween|halloween|halloween|abobora/, 'gotico magia'], ['pascoa', /easter|pascoa/, 'kawaii'],
    ['gotico', /goth|gotic|vampir|caixao|coffin/, 'gotico medieval magia'], ['pirata', /pirat/, 'pirata praia medieval'], ['kawaii', /kawaii/, 'kawaii moderno'], ['espaco', /^sf_|espacia|alien/, ''],
  ];
  const PELO_NOME = [
    ['vasoSanitario', /toilet|privada|vaso sanit/], ['fogao', /stove|fogao|\boven/], ['geladeira', /fridge|geladeira|refrigerador/], ['banheira', /bathtub|banheira/], ['chuveiro', /shower|chuveiro/], ['cama', /^bed_|^cama\b|\bbeliche/],
    ['carro', /(^|_)car(_|\d|$)|^carro\b|retrocar/], ['arvore', /(^|_)tree|^arvore|palmeira|coqueiro/], ['planta', /(^|_)plant|^planta|^vaso de/], ['tv', /(^|_)tv(_|$)|televis/], ['tapeteP', /(^|_)rug|tapete|carpet/], ['sofa', /^sofa/], ['cadeira', /^cadeira|^chair/],
  ];
  const TECNICO = /^wf_|wired|tile_stackmagic|tile_walk_magic|^room_invisible|invisible_seat|^roombg|background_color|^bg_|^ads_mpu|^roller|room_gh15_r(tele|banzai)|handitem_tester|hof_parameter|_test$|^clothing|^trax_|^sound_set/i;
  const NOME_TECNICO = /\bwired\b|invis[ií]ve|pilha m[aá]gica|\$furni/i;
  const BRILHO = /neon|glow|brilho|(^|_)light|\bluz(es)?\b|lumin/i;

  // ---- cores em Lab ----
  const labs = new Map();
  function lab(hex) {
    if (!/^[0-9a-f]{6}$/i.test(hex || '')) return null;
    if (labs.has(hex)) return labs.get(hex);
    const c = [0, 2, 4].map((i) => { const v = parseInt(hex.substr(i, 2), 16) / 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; });
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047), y = f(c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722), z = f((c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883);
    const r = [116 * y - 16, 500 * (x - y), 200 * (y - z)]; labs.set(hex, r); return r;
  }
  const dLab = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : 0);
  const croma = (a) => (a ? Math.hypot(a[1], a[2]) : 0);

  // ---- catálogo e papéis (guardados entre chamadas) ----
  const guardaCat = new WeakMap();
  function catalogo(cat) {
    if (!cat) return null;
    if (cat.roomitemtypes) cat = cat.roomitemtypes.furnitype;
    if (!Array.isArray(cat) || !cat.length) return null;   // sem catálogo: não confere, não apaga nada
    let m = guardaCat.get(cat);
    if (!m) { m = new Map(); for (const i of cat) { const l = m.get(i.classname); if (l) l.push(i); else m.set(i.classname, [i]); } guardaCat.set(cat, m); }
    return m;
  }
  const guardaPap = new WeakMap(), VAZIO = { temas: new Set(), neutro: false, papeis: [], porTema: {} };
  function papeisDe() {
    const T = G.TEMAS || {}; let idx = guardaPap.get(T);
    if (idx && idx.neutros === G.PAPEIS) return idx;
    idx = { m: new Map(), neutros: G.PAPEIS };
    const poe = (c, papel, tema) => {
      let r = idx.m.get(c); if (!r) idx.m.set(c, r = { temas: new Set(), neutro: false, papeis: [], porTema: {} });
      if (!r.papeis.includes(papel)) r.papeis.push(papel);
      if (tema) { r.temas.add(tema); (r.porTema[tema] = r.porTema[tema] || []).push(papel); } else r.neutro = true;
    };
    for (const t in T) for (const p in (T[t].papeis || {})) for (const c of T[t].papeis[p]) poe(c, p, t);
    for (const p in (G.PAPEIS || {})) for (const c of G.PAPEIS[p]) poe(c, p, null);
    guardaPap.set(T, idx); return idx;
  }
  const opcoesPapel = (tema, papel) => {
    if (G.papel) { try { return G.papel(tema, papel) || []; } catch (e) { return []; } }
    const t = (G.TEMAS || {})[tema]; return ((t && t.papeis && t.papeis[papel]) || []).concat((t && t.evita || []).includes(papel) ? [] : (G.PAPEIS || {})[papel] || []);
  };

  // ==================== estado de trabalho ====================
  class Estado {
    constructor(plano, spec, op, livre) {
      this.p = plano; this.spec = spec || {}; this.op = op || {}; this.livre = !!livre;   // livre = cópia pronta, sem salas
      this.W = plano.W || (plano.alt[0] || []).length; this.H = plano.H || plano.alt.length;
      this.alt = plano.alt; this.tema = plano.tema || this.spec.tema || 'moderno';
      this.cat = catalogo(this.op.catalogo); this.idx = papeisDe().m;
      const v = this.op.aVenda; this.venda = v ? (v instanceof Set ? v : new Set(v)) : null;
      this.med = new Map(); this.okCat = new Map();
      this.forcar = false; this.mud = 0; this.trocas = []; this.removidos = []; this.movidos = []; this.memo = new Map();
      this.salas = plano.salas || []; this.porId = new Map(this.salas.map((s) => [s.id, s]));
      this.salaCel = new Array(this.W * this.H).fill(null); this.fixo = new Uint8Array(this.W * this.H); // 1 ocupado, 2 reservado, 4 porta
      for (const s of this.salas) { const r = s.ret; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (this.dentro(x, y)) this.salaCel[y * this.W + x] = s; }
      const marca = (x, y, b) => { if (this.dentro(x, y)) this.fixo[y * this.W + x] |= b; };
      for (const k in (plano.ocupado || {})) if (plano.ocupado[k]) { const a = k.split(','); marca(+a[0], +a[1], 1); }
      for (const k in (plano.reservado || {})) if (plano.reservado[k]) { const a = k.split(','); marca(+a[0], +a[1], 2); }
      for (const s of this.salas) for (const c of (s.passagens || [])) marca(c[0], c[1], 2);
      if (plano.porta) marca(plano.porta.x, plano.porta.y, 4);
      this.sem = this.lerSem();
      this.pedidos = (this.spec.extras || []).map((e) => semAcento(e.texto || e.c || e)).filter((t) => t.length > 2);
      this.cel = Array.from({ length: this.W * this.H }, () => []);
      this.v = plano.itens.map((it, i) => this.embrulha(Object.assign({}, it), i));
      for (const P of this.v) this.poe(P);
    }
    dentro(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
    nivel(x, y) { return this.dentro(x, y) ? this.alt[y][x] : -1; }
    lerSem() {
      const papeis = new Set(), salas = new Set(), grupos = new Set();
      for (const t of (this.spec.sem || [])) {
        const n = semAcento(t), a = SEM[n] || SEM[n.replace(/s$/, '')] || t;
        a.split(' ').forEach((p) => papeis.add(p)); salas.add(t);
        if (/^tapete/.test(n)) grupos.add('tapete'); if (/^planta/.test(n)) grupos.add('planta'); if (/^luz/.test(n)) grupos.add('luz'); if (/^janela/.test(n)) grupos.add('janela'); if (/^enfeite|^decora/.test(n)) grupos.add('enfeite');
      }
      return { papeis, salas, grupos, tem: papeis.size > 0 };
    }
    // medidas: kit primeiro, depois o catálogo do hotel
    medida(c) {
      let m = this.med.get(c); if (m) return m;
      const k = (G.MOBIS || {})[c], h = this.cat && this.cat.get(c);
      const b = k || (h ? { id: h[0].id, n: h[0].name, w: h[0].xdim || 1, d: h[0].ydim || 1, z: 1, top: 1.5, pisa: h[0].canstandon, senta: h[0].cansiton, deita: h[0].canlayon } : null);
      const x = b || { w: 1, d: 1, z: 1, top: 1.5 }, topo = Math.max(0.05, (x.top == null ? 1.5 : x.top) - 0.5), z = x.z || 0;
      m = { existe: !!b, kit: !!k, id: x.id, n: x.n || c, w: x.w || 1, d: x.d || 1, z, topo, // topo = altura que se vê
        h: z < 0.15 ? (x.pisa ? z : topo) : Math.min(z, topo), pisa: !!x.pisa, senta: !!x.senta, deita: !!x.deita, dirs: x.dirs && x.dirs.length ? x.dirs : null, lab: lab(x.cor), nome: semAcento(c + ' ' + (x.n || '')) };
      m.brilha = BRILHO.test(c) || BRILHO.test(x.n || '');
      const i = this.idx.get(c); m.lista = i || VAZIO;
      m.papelNome = i ? null : ((PELO_NOME.find((p) => p[1].test(semAcento(c)) || p[1].test(semAcento(x.n))) || [null])[0]);
      m.epoca = EPOCA.find((e) => e[1].test(semAcento(c)) || e[1].test(semAcento(x.n))) || null;
      this.med.set(c, m); return m;
    }
    // problema de catálogo do classname (null = tudo certo)
    defeito(c) {
      if (this.okCat.has(c)) return this.okCat.get(c);
      const m = this.medida(c), h = this.cat && this.cat.get(c); let r = null;
      if (!m.existe || (this.cat && !h)) r = 'numeroInexistente';
      else if (TECNICO.test(c) || NOME_TECNICO.test(m.n || '')) r = 'mobiTecnico';
      else if (h && !h.some((i) => (i.xdim || 1) === m.w && (i.ydim || 1) === m.d)) r = 'medidaErrada';
      else if (!(this.numero(c) > 0)) r = 'mobiTecnico';
      else if (this.venda && !this.vende(this.numero(c))) r = 'foraDaVenda';
      this.okCat.set(c, r); return r;
    }
    numero(c) { const m = this.medida(c), h = this.cat && this.cat.get(c); return h ? (h.some((i) => i.id === m.id) ? m.id : h[0].id) : m.id; }
    vende(id) { return this.venda.has(id) || this.venda.has(String(id)) || this.venda.has('floor:' + id); }
    embrulha(it, ord) {
      const P = { it, ord, vivo: true, vezes: 0 }; P.g = it.grupo || 'movel'; P.est = !MOVEIS.has(P.g); this.refaz(P); return P;
    }
    refaz(P) {
      const it = P.it, m = P.m = this.medida(it.c), v = it.rot % 4 === 2;
      P.w = v ? m.d : m.w; P.d = v ? m.w : m.d;
      P.chato = CHATO.has(P.g) || (m.h < 0.15 && m.topo < 0.45);
      P.h = P.chato ? Math.min(m.z, 0.1) : Math.max(0.1, m.h);
      P.cels = [];
      if (Number.isInteger(it.x) && Number.isInteger(it.y)) for (let j = 0; j < P.d; j++) for (let i = 0; i < P.w; i++) if (this.dentro(it.x + i, it.y + j)) P.cels.push((it.y + j) * this.W + it.x + i);
      P.fora = P.cels.length !== P.w * P.d;
      const cx = Math.floor(it.x + (P.w - 1) / 2), cy = Math.floor(it.y + (P.d - 1) / 2);
      P.sala = (this.dentro(cx, cy) && this.salaCel[cy * this.W + cx]) || (P.cels.length && this.salaCel[P.cels[0]]) || this.porId.get(it.sala) || null;
      P.conj = it.conj || null; P.tronco = P.conj ? String(P.conj).split('#')[0] : null;
      P.papel = P.est ? null : this.papel(P);
      P.pedido = !!(it.extra || it.pedido) || (this.pedidos.length > 0 && !P.est && this.pedidos.some((t) => m.nome.includes(t)));
      P.prio = this.prioridade(P);
    }
    papel(P) {
      if (P.it.papel) return P.it.papel;
      const l = P.m.lista, op = l.porTema[this.tema] || l.papeis; if (!op.length) return P.m.papelNome;
      if (op.length === 1) return op[0];
      if (P.tronco && op.includes(P.tronco)) return P.tronco;
      const cab = P.sala && op.find((p) => PRINCIPAL[P.sala.tipo] && PRINCIPAL[P.sala.tipo].has(p)); if (cab) return cab;
      return op.find((p) => !SO_EM[p] || (P.sala && SO_EM[p].has(P.sala.tipo))) || op[0];
    }
    prioridade(P) {
      if (P.est) return 100;
      const pr = P.sala && PRINCIPAL[P.sala.tipo];
      if (pr && pr.has(P.papel)) return 50;
      if (P.pedido) return 45;
      if (P.conj && pr && pr.has(P.tronco)) return P.g === 'enfeite' ? 12 : 40;
      return { movel: 30, externo: 20, luz: 16, tapete: 14, planta: 10, enfeite: 5 }[P.g] || 25;
    }
    poe(P) { for (const c of P.cels) this.cel[c].push(P); }
    tira(P) { for (const c of P.cels) { const l = this.cel[c], i = l.indexOf(P); if (i >= 0) l.splice(i, 1); } }
    vivos() { return this.v.filter((P) => P.vivo); }
    chao(P) { let n = -1; for (const c of P.cels) n = Math.max(n, this.alt[(c / this.W) | 0][c % this.W]); return n; }
    // topo onde outra peça pode apoiar: altura do hotel ou a que se vê
    apoia(B, z) {
      const t = B.it.z;
      if (Math.abs(t + B.m.z - z) <= FOLGA && (B.est || B.chato || !NAO_APOIA.has(B.papel) || Math.abs(B.m.z - B.m.topo) < 0.5)) return true;
      if (B.est || B.chato) return (B.chato && Math.abs(t - z) <= FOLGA) || Math.abs(t + B.m.topo - z) <= FOLGA;
      return !NAO_APOIA.has(B.papel) && z > t + 0.3 && z <= t + Math.max(B.m.z, B.m.topo) + FOLGA && z >= t + Math.min(B.m.z, B.m.topo) - FOLGA;
    }
    // quem está apoiado em cima de P (e em cima desses)
    emCima(P) {
      const r = [], vis = new Set([P]), fila = [P];
      if (P.chato) return r;
      while (fila.length) {
        const A = fila.pop(), topo = A.it.z + A.h - 0.2;
        for (const c of A.cels) for (const B of this.cel[c]) if (!vis.has(B) && !B.est && !B.chato && B.it.z > A.it.z + 0.1 && B.it.z >= topo && this.apoia(A, B.it.z)) {
          let outro = false; for (const k of B.cels) for (const D of this.cel[k]) if (D !== B && !vis.has(D) && !D.chato && this.apoia(D, B.it.z) && D.it.z < B.it.z) outro = true;
          if (!outro) { vis.add(B); r.push(B); fila.push(B); }
        }
      }
      return r;
    }
    // ---- as três ferramentas de conserto ----
    remover(P, motivo, semCima) {
      if (!P.vivo) return;
      const cima = semCima ? [] : this.emCima(P);
      P.vivo = false; this.tira(P); this.mud++; this.removidos.push({ c: P.it.c, motivo: NOMES[motivo] || motivo, sala: P.sala ? P.sala.id : undefined });
      for (const B of cima) if (B.vivo) this.assenta(B, motivo);
    }
    // sem apoio: desce para o chão livre, senão sai
    assenta(B, motivo) {
      const z = this.superficie(B);
      if (z != null && Math.abs(z - B.it.z) > FOLGA && B.prio > 12 && !this.bate(B, B.cels, z)) this.leva(B, B.it.x, B.it.y, B.it.rot, z, motivo);
      else if (z == null || Math.abs(z - B.it.z) > FOLGA) this.remover(B, motivo);
    }
    // muda de lugar levando o que está em cima
    leva(P, x, y, rot, z, motivo, cima) {
      if (this.forcar && !P.est) return this.remover(P, motivo);
      const it = P.it, de = [it.x, it.y, it.z, it.rot]; cima = (cima || []).filter((B) => B.vivo);
      for (const B of cima) this.tira(B); this.tira(P);
      const dx = x - it.x, dy = y - it.y, dz = z - it.z; it.x = x; it.y = y; it.rot = rot; it.z = z; P.vezes++; this.refaz(P); if (P.sala && it.sala !== undefined) it.sala = P.sala.id; this.poe(P);
      for (const B of cima) { const b = B.it; b.x = Math.max(x, Math.min(x + P.w - Math.min(B.w, P.w), b.x + dx)); b.y = Math.max(y, Math.min(y + P.d - Math.min(B.d, P.d), b.y + dy)); b.z = Math.round((b.z + dz) * 100) / 100; this.refaz(B); if (B.sala && b.sala !== undefined) b.sala = B.sala.id; this.poe(B); }
      this.mud++; this.movidos.push({ c: it.c, de, para: [x, y, z, rot], motivo: NOMES[motivo] || motivo });
    }
    poeTroca(P, c, motivo) {
      if (this.forcar && !P.est) return this.remover(P, motivo);
      const de = P.it.c, cima = this.emCima(P), z0 = P.m.z; this.tira(P);
      P.it.c = c; if (P.it.id !== undefined) delete P.it.id; if (P.it.n !== undefined) delete P.it.n; if (P.it.st) P.it.st = 0;
      const m = this.medida(c); if (!P.est) P.it.rot = this.giro(m, P.it.rot);
      P.vezes++; this.refaz(P); this.poe(P); this.mud++; this.trocas.push({ de, para: c, motivo: NOMES[motivo] || motivo });
      for (const B of cima) if (B.vivo) { if (B.cels.some((k) => P.cels.includes(k))) { if (Math.abs(m.z - z0) > 0.01) B.it.z = Math.round((B.it.z + m.z - z0) * 100) / 100; } else this.assenta(B, motivo); }
    }
    giro(m, rot) { const d = m.dirs; if (!d || d.includes(rot)) return rot; const o = (rot + 4) % 8; return d.includes(o) ? o : d.find((k) => k % 4 === rot % 4) ?? d[0]; }
    // apoio mais alto que fica abaixo (ou na altura) da peça; senão o chão
    superficie(P) {
      if (!P.cels.length || P.fora) return null;
      const n = this.chao(P); if (n < 0) return null; let z = n;
      for (const B of this.cel[P.cels[0]]) { if (B === P || B.chato || NAO_APOIA.has(B.papel) || B.g === 'telhado' || B.g === 'janela') continue; const t = B.it.z + B.m.z; if (t <= P.it.z + FOLGA && t > z && B.m.z > 0.15 && P.cels.filter((c) => B.cels.includes(c)).length * 2 >= P.cels.length) z = t; }
      return Math.round(z * 100) / 100;
    }
    bate(P, cels, z, ign) {
      const a = z, b = z + P.h;
      for (const c of cels) for (const B of this.cel[c]) { if (B === P || B.chato || (ign && ign.has(B))) continue; if (a + 0.05 < B.it.z + B.h - FOLGA * 0.7 && B.it.z + 0.05 < b - FOLGA * 0.7) return B; }
      return null;
    }
    casas(x, y, w, d) { const o = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { if (!this.dentro(x + i, y + j)) return null; o.push((y + j) * this.W + x + i); } return o; }
    // pode ficar aqui no chão?
    cabe(P, x, y, rot, sala, ign) {
      const v = rot % 4 === 2, m = P.m, cs = this.casas(x, y, v ? m.d : m.w, v ? m.w : m.d); if (!cs) return null;
      const n = this.alt[y][x]; if (n < 0) return null;
      for (const c of cs) if (this.alt[(c / this.W) | 0][c % this.W] !== n || (!P.chato && this.fixo[c]) || (P.chato && this.fixo[c] & 1) || this.salaCel[c] !== sala) return null;
      if (!P.chato && this.bate(P, cs, n, ign)) return null;
      return { cs, n };
    }
    parede(x, y, n) { return !this.dentro(x, y) || this.alt[y][x] < 0 || this.alt[y][x] > n + 1 || (this.fixo[y * this.W + x] & 1) > 0 || this.cel[y * this.W + x].some((B) => (B.g === 'parede') && B.it.z < n + 1 && B.it.z + B.m.topo > n + 1); }
    livre1(x, y, ign) { if (!this.dentro(x, y) || this.alt[y][x] < 0) return false; const c = y * this.W + x; if (this.fixo[c] & 1) return false; return !this.cel[c].some((B) => !B.chato && !B.m.pisa && (!ign || !ign.has(B)) && B.it.z < this.alt[y][x] + VAO && B.g !== 'porta' && B.g !== 'janela'); }
    // a peça nesse lugar corta a circulação em dois pedaços?
    corta(x, y, w, d, ign) {
      const volta = []; for (let i = -1; i <= w; i++) volta.push([x + i, y - 1]); for (let j = 0; j <= d; j++) volta.push([x + w, y + j]); for (let i = w - 1; i >= -1; i--) volta.push([x + i, y + d]); for (let j = d - 1; j >= 0; j--) volta.push([x - 1, y + j]);
      const l = volta.map((c) => this.livre1(c[0], c[1], ign)); let t = 0; for (let i = 0; i < l.length; i++) if (l[i] && !l[(i + 1) % l.length]) t++;
      return t > 1;
    }
    acharLugar(P, op) {
      op = op || {}; const sala = op.sala || P.sala; if (!sala || P.w * P.d > sala.ret.w * sala.ret.h) return null;
      const it = P.it, r = sala.ret, cima = new Set(this.emCima(P)); cima.add(P);
      const n0 = this.dentro(it.x, it.y) ? this.alt[it.y][it.x] : 0, encostado = P.m.topo > 1.2 || this.parede(it.x, it.y - 1, n0) || this.parede(it.x - 1, it.y, n0);
      const dono = P.conj && P.papel !== P.tronco ? this.vivos().find((B) => B.conj === P.conj && B !== P && B.papel === P.tronco) : null;
      const rots = [it.rot]; for (const k of [4, 2, 0, 6]) if (!rots.includes(k) && (!P.m.dirs || P.m.dirs.includes(k))) rots.push(k);
      let melhor = null, nota = 1e9;
      for (let ri = 0; ri < rots.length; ri++) {
        const rot = rots[ri], v = rot % 4 === 2, w = v ? P.m.d : P.m.w, d = v ? P.m.w : P.m.d;
        for (let y = r.y; y + d <= r.y + r.h; y++) for (let x = r.x; x + w <= r.x + r.w; x++) {
          if (x === it.x && y === it.y && rot === it.rot && sala === P.sala) continue;
          let s = (Math.abs(x - it.x) + Math.abs(y - it.y)) * (op.sala ? 0.1 : 1) + ri * 1.5;
          if (dono) { const dx = Math.max(dono.it.x - (x + w - 1), x - (dono.it.x + dono.w - 1), 0), dy = Math.max(dono.it.y - (y + d - 1), y - (dono.it.y + dono.d - 1), 0); if (dx + dy > 2) continue; s += (dx + dy) * 4; }
          if (s >= nota + 0) continue;
          const q = this.cabe(P, x, y, rot, sala, cima); if (!q) continue;
          const N = this.parede(x, y - 1, q.n), O = this.parede(x - 1, y, q.n);
          if (encostado && !P.chato && !sala.externo) { if (rot === 4 ? !N : rot === 2 ? !O : !(N || O)) s += 6; }
          if (op.fundo && !(N || O)) continue;
          if (op.fundo && y > r.y && x > r.x) { /* longe das duas paredes nunca chega aqui */ }
          if ((P.m.senta || P.m.deita) && !P.m.deita && this.deCara(x, y, w, d, rot, q.n)) continue;
          if (s >= nota) continue;
          if (!P.chato && this.corta(x, y, w, d, cima)) continue;
          if (!P.chato && this.tampaAssento(q.cs, cima)) continue;
          nota = s; melhor = { x, y, rot, z: q.n, cima: [...cima].filter((B) => B !== P) };
        }
      }
      return melhor;
    }
    // ficaria colado na frente de um assento ou no pé da única saída dele?
    tampaAssento(cs, ign) {
      for (const c of cs) { const x = c % this.W, y = (c / this.W) | 0; for (const [a, b, rot] of [[x, y + 1, 0], [x - 1, y, 2], [x, y - 1, 4], [x + 1, y, 6]]) if (this.dentro(a, b)) for (const B of this.cel[b * this.W + a]) if (!B.est && B.m.senta && !ign.has(B) && B.it.rot === rot) return true; }
      return false;
    }
    deCara(x, y, w, d, rot, n) {
      const f = []; if (rot === 0) for (let i = 0; i < w; i++) f.push([x + i, y - 1]); else if (rot === 4) for (let i = 0; i < w; i++) f.push([x + i, y + d]); else if (rot === 2) for (let j = 0; j < d; j++) f.push([x + w, y + j]); else if (rot === 6) for (let j = 0; j < d; j++) f.push([x - 1, y + j]);
      return f.length > 0 && f.every((c) => this.parede(c[0], c[1], n));
    }
    mover(P, motivo, op) {
      if (P.vezes >= 3) { this.remover(P, motivo); return true; }
      // em cima de algo: procura outro canto livre do mesmo apoio
      const n = this.chao(P);
      if (!op && n >= 0 && P.it.z > n + FOLGA && P.cels.length) {
        for (const B of this.cel[P.cels[0]].slice()) if (B !== P && !B.chato && B.it.z < P.it.z && this.apoia(B, P.it.z)) for (const c of B.cels) {
          const x = c % this.W, y = (c / this.W) | 0, cs = this.casas(x, y, P.w, P.d); if (!cs || !cs.every((k) => B.cels.includes(k)) || this.bate(P, cs, P.it.z)) continue;
          this.leva(P, x, y, P.it.rot, P.it.z, motivo); return true;
        }
        if (P.prio < 14) return false;
      }
      // o principal leva o conjunto junto
      if (!op && P.conj && P.papel === P.tronco && P.sala) {
        const G1 = this.vivos().filter((B) => B.conj === P.conj && !B.est), ig = new Set(G1), r = P.sala.ret; let m = null, nota = 1e9;
        if (G1.length > 1 && G1.length < 40 && G1.every((B) => B.sala === P.sala && !B.fora)) {
          const chao = G1.filter((B) => B.it.z <= this.chao(B) + FOLGA);
          for (let dy = -r.h; dy <= r.h; dy++) for (let dx = -r.w; dx <= r.w; dx++) { const s = Math.abs(dx) + Math.abs(dy); if (!s || s >= nota) continue; if (chao.every((B) => this.cabe(B, B.it.x + dx, B.it.y + dy, B.it.rot, P.sala, ig))) { nota = s; m = [dx, dy]; } }
          if (m) { if (this.forcar) { this.remover(P, motivo); return true; } const z0 = this.chao(P), z1 = this.alt[P.it.y + m[1]][P.it.x + m[0]]; for (const B of G1) this.leva(B, B.it.x + m[0], B.it.y + m[1], B.it.rot, B.it.z + z1 - z0, motivo); return true; }
        }
      }
      const l = this.acharLugar(P, op); if (!l) return false;
      this.leva(P, l.x, l.y, l.rot, l.z, motivo, l.cima); return true;
    }
    negado(papel, g) { return this.sem.tem && ((papel && this.sem.papeis.has(papel)) || this.sem.grupos.has(g)); }
    temaOk(m, P) {
      if (P && P.pedido) return true;
      const l = m.lista, t = (P && P.sala && P.sala.tema) || this.tema;
      if (l.neutro || l.temas.has(t)) return true;
      const viz = set(VIZINHOS_TEMA[t] || '');
      if (l.temas.size) { for (const k of l.temas) if (viz.has(k)) return !(m.epoca && m.epoca[0] === 'natal' && t !== 'natal'); return false; }
      return !m.epoca || set(m.epoca[2]).has(t);
    }
    grande(m, P) {
      if (P.est || P.g === 'tapete' || !P.sala || P.papel === 'piscina' || P.g === 'externo') return false;
      const r = P.sala.ret, a = r.w * r.h, f = m.w * m.d; return f > 2 && f > a * (P.prio >= 50 ? 0.6 : 0.35);
    }
    paleta(s) {
      let q = this.pal && this.pal.get(s); if (q) return q; q = [];
      for (const P of this.v) if (P.vivo && P.sala === s && P.m.lab && P.g !== 'planta' && P.g !== 'externo') q.push([P, P.est ? 0.4 : P.w * P.d]);
      (this.pal = this.pal || new Map()).set(s, q); return q;
    }
    destoa(m, P) {
      if (!P.sala || P.sala.externo || P.pedido || !m.lab || !(P.g === 'movel' || P.g === 'tapete') || croma(m.lab) < 35 || m.lista.temas.has(this.tema)) return false;
      const q = this.paleta(P.sala); let tot = 0, perto = 0, n = 0; for (const [B, peso] of q) { if (B === P || !B.vivo || B.it.c === P.it.c) continue; n++; tot += peso; if (dLab(m.lab, B.m.lab) < 48) perto += peso; }
      return n >= 4 && perto < tot * 0.06;
    }
    // melhor substituto do mesmo papel: mesma medida, cor parecida, sem criar outro defeito
    substituto(P, op) {
      op = op || {}; const papel = op.papel || P.papel; let l;
      if (P.est) l = this.estruturais(P.g); else if (papel) l = opcoesPapel((P.sala && P.sala.tema) || this.tema, papel); else return null;
      const m = P.m, viv = op.usados; let melhor = null, nota = 1e9; const temCima = !P.est && this.emCima(P).length > 0;
      for (let i = 0; i < l.length; i++) {
        const c = l[i]; if (c === P.it.c || this.defeito(c)) continue; const k = this.medida(c);
        const rot = P.est ? P.it.rot : this.giro(k, P.it.rot); if (P.est ? (k.dirs && !k.dirs.includes(rot)) : rot !== P.it.rot && !op.papel) { if (P.est || k.senta || rot % 4 !== P.it.rot % 4) continue; }
        const v = rot % 4 === 2, w = v ? k.d : k.w, d = v ? k.w : k.d;
        if (op.pisa && !k.pisa) continue;
        if (P.est ? (w !== P.w || d !== P.d || (m.existe && Math.abs(k.z - m.z) > 0.3 && P.g !== 'piso')) : (w > P.w || d > P.d)) continue;
        if (!P.est) { if (!this.temaOk(k, P) || this.negado(papel, P.g) || this.grande(k, P) || this.destoa(k, P)) continue; if (viv && viv(c)) continue; if (op.baixo && k.topo > op.baixo) continue; if (temCima && (k.z < 0.2 || w * d < P.w * P.d)) continue; if (m.senta && !k.senta && m.existe) continue; }
        const s = i * 0.6 + (P.w * P.d - w * d) * 4 + (m.lab && k.lab && !op.papel ? dLab(m.lab, k.lab) * 0.12 : 0) + Math.abs(k.topo - m.topo) * 1.5 + (P.est ? 0 : k.lista.temas.has(this.tema) ? 0 : 3);
        if (s < nota) { nota = s; melhor = c; }
      }
      return melhor;
    }
    estruturais(g) {
      const t = (G.TEMAS || {})[this.tema] || {}, o = [], add = (x) => { if (!x) return; if (typeof x === 'string') o.push(x); else if (Array.isArray(x)) x.forEach(add); else if (x.c) o.push(x.c); };
      if (g === 'parede' || g === 'pilar') { add(t.parede); add(t.paredesAlt); add(t.divisoria); add(t.pilar); } else if (g === 'piso') for (const k in (t.piso || {})) add(t.piso[k]);
      else if (g === 'telhado') { add(t.telhado); add(t.torre); } else if (g === 'escada') add(t.degrau); else add(t[g]);
      for (const k in (G.TEMAS || {})) if (k !== this.tema) { const u = G.TEMAS[k]; if (g === 'escada') add(u.degrau); else if (g === 'telhado') add(u.telhado); else if (g === 'guarda' || g === 'janela' || g === 'porta') add(u[g]); else if (g === 'parede') { add(u.parede); add(u.paredesAlt); } else if (g === 'piso' && u.piso) add(u.piso.padrao); }
      return [...new Set(o)];
    }
  }

  // ==================== regras: cada uma acha (f) e conserta (c) ====================
  const REGRAS = [];
  const regra = (f, c) => REGRAS.push({ f, c });
  const trocaOuTira = (E, P, tipo, op) => { const c = E.substituto(P, op); if (c) E.poeTroca(P, c, tipo); else E.remover(P, tipo); };

  // 8. negações de verdade
  regra((E, o) => { if (E.sem.tem) for (const P of E.v) if (P.vivo && (!P.est || P.g === 'janela') && (E.negado(P.papel, P.g) || (P.m.lista.papeis.length && P.m.lista.papeis.every((p) => E.sem.papeis.has(p))))) o('negado', P); },
    (E, p) => E.remover(p.P, 'negado'));

  // 1. catálogo
  regra((E, o) => {
    for (const P of E.v) if (P.vivo) { const d = E.defeito(P.it.c); if (d) o(d, P); else { const id = P.it.id, n = E.numero(P.it.c); if ((id != null && id !== n) || (id == null && P.m.kit && E.cat && n !== P.m.id)) o('numeroTrocado', P); } }
  }, (E, p) => {
    const P = p.P; if (p.t === 'numeroTrocado') { E.trocas.push({ de: P.it.c + ' nº ' + (P.it.id != null ? P.it.id : P.m.id), para: 'nº ' + E.numero(P.it.c), motivo: NOMES.numeroTrocado }); P.it.id = E.numero(P.it.c); E.mud++; return; }
    const k = P.it.c + '|' + P.g + '|' + P.w + 'x' + P.d + '|' + (P.est ? '' : (P.sala ? P.sala.id : '') + P.papel); let c = E.memo.get(k); if (c === undefined) E.memo.set(k, c = E.substituto(P)); // todas iguais trocam pela mesma
    if (c) E.poeTroca(P, c, p.t); else E.remover(P, p.t);
  });

  // giro que existe no desenho
  regra((E, o) => { for (const P of E.v) if (P.vivo && !P.est && P.m.dirs && (!P.m.dirs.includes(P.it.rot) || !Number.isInteger(P.it.rot)) && E.giro(P.m, P.it.rot) !== P.it.rot) o('giroErrado', P); },
    (E, p) => { const P = p.P, i = P.it; E.leva(P, i.x, i.y, E.giro(P.m, i.rot), i.z, 'giroErrado'); });

  // degrau precisa ser mobi de pisar, senão ninguém sobe
  regra((E, o) => { if (!E.livre) for (const P of E.v) if (P.vivo && P.g === 'escada' && !P.m.pisa && P.it.z + P.m.z <= E.chao(P) + 4.5) o('degrauSemPisar', P); },
    (E, p) => { const P = p.P, k = 'pisa|' + P.it.c; let c = E.memo.get(k); if (c === undefined) E.memo.set(k, c = E.substituto(P, { pisa: true })); if (c) E.poeTroca(P, c, p.t); });

  // 2. fora do quarto, casa vazia, altura e degrau do chão
  regra((E, o) => {
    for (const P of E.v) if (P.vivo) {
      const z = P.it.z; let mn = 99, mx = -2; for (const c of P.cels) { const n = E.alt[(c / E.W) | 0][c % E.W]; if (n < mn) mn = n; if (n > mx) mx = n; }
      if (P.fora || mn < 0) o('foraDoQuarto', P);
      else if (typeof z !== 'number' || !(z >= -25 && z <= 63)) o('alturaInvalida', P);
      else if (!E.livre && mn !== mx && !P.est) o('niveisDiferentes', P);
      else if (!E.livre && !P.est && P.g !== 'externo' && z < mn - FOLGA) o('enterrado', P);
    }
  }, (E, p) => {
    const P = p.P, it = P.it; if (!P.vivo) return;
    if (p.t === 'alturaInvalida' || p.t === 'enterrado') { const n = E.chao(P); if (p.t === 'alturaInvalida' && P.est && P.g !== 'piso') return E.remover(P, p.t); return E.leva(P, it.x, it.y, it.rot, n, p.t); }
    if (P.est) return E.remover(P, p.t);
    if (!Number.isInteger(it.x) || !Number.isInteger(it.y)) { it.x = Math.round(it.x) || 0; it.y = Math.round(it.y) || 0; E.tira(P); E.refaz(P); E.poe(P); E.mud++; }
    if (E.mover(P, p.t)) return; const c = E.substituto(P); if (c && E.medida(c).w * E.medida(c).d < P.m.w * P.m.d) { E.poeTroca(P, c, p.t); if (!P.vivo || (!P.fora && P.cels.every((k) => E.alt[(k / E.W) | 0][k % E.W] === E.alt[it.y][it.x] && E.alt[it.y][it.x] >= 0))) return; if (E.mover(P, p.t)) return; }
    E.remover(P, p.t);
  });

  // 4b. iguais no mesmo lugar e conjuntos iguais sobrepostos
  regra((E, o) => {
    const vis = new Map(), conj = new Map();
    for (const P of E.v) if (P.vivo) {
      const i = P.it, k = i.c + '|' + i.x + ',' + i.y + '|' + Math.round(i.z * 10) + (P.est ? '|' + i.rot : ''); if (vis.has(k)) o('duplicado', P); else vis.set(k, P);
      if (P.conj && !P.est) { const l = conj.get(P.sala ? P.sala.id + P.conj : P.conj); if (l) l.push(P); else conj.set(P.sala ? P.sala.id + P.conj : P.conj, [P]); }
    }
    const porCara = new Map();
    for (const l of conj.values()) { if (l.length < 2) continue; const k = l.map((P) => P.it.c).sort().join(); const g = porCara.get(k); if (g) g.push(l); else porCara.set(k, [l]); }
    for (const g of porCara.values()) for (let a = 1; a < g.length; a++) for (let b = 0; b < a; b++) {
      const cs = new Set(); for (const P of g[b]) if (!P.chato) for (const c of P.cels) cs.add(c); let t = 0, j = 0; for (const P of g[a]) if (!P.chato) for (const c of P.cels) { t++; if (cs.has(c)) j++; }
      if (t && j > t * 0.4) { for (const P of g[a]) o('duplicado', P); break; }
    }
  }, (E, p) => E.remover(p.P, 'duplicado', true));

  // 5. cômodo, tema, tamanho e cor
  regra((E, o) => {
    if (E.livre) return; E.pal = null;
    for (const P of E.v) if (P.vivo && !P.est) {
      const s = P.sala, ok = SO_EM[P.papel];
      if (ok && s && !P.pedido && !ok.has(s.tipo) && !(s.externo && ok.has('jardim')) && !(P.papel === 'arvore' && E.tema === 'natal' && !/banheiro|cozinha/.test(s.tipo)) && !(P.conj && P.tronco && P.tronco !== P.papel && !/vaso|fogao|cama|carro|arvore/.test(P.papel))) o('comodoErrado', P);
      else if (!E.temaOk(P.m, P)) o('temaErrado', P); else if (E.grande(P.m, P) && !P.pedido) o('tamanhoErrado', P); else if (E.destoa(P.m, P)) o('corDestoa', P);
    }
  }, (E, p) => {
    const P = p.P;
    if (p.t !== 'comodoErrado') { const c = E.substituto(P); if (c) return E.poeTroca(P, c, p.t); if (p.t !== 'corDestoa') E.remover(P, p.t); return; }
    // leva para o cômodo certo se lá ainda não tem um
    for (const s of E.salas) if (SO_EM[P.papel].has(s.tipo) && !E.v.some((B) => B.vivo && B.sala === s && B.papel === P.papel)) { if (E.mover(P, p.t, { sala: s })) return; }
    if (!P.it.papel) for (const q of [...(PRINCIPAL[P.sala.tipo] || []), 'estante', 'planta', 'estatua'].slice(-3)) { if (E.negado(q, P.g)) continue; const c = E.substituto(P, { papel: q, usados: (k) => E.v.some((B) => B.vivo && B.it.c === k) }); if (c && !E.medida(c).lista.papeis.some((x) => SO_EM[x])) return E.poeTroca(P, c, p.t); }
    E.remover(P, p.t);
  });

  // 2b. colisão: perde quem importa menos
  const preso = (E, P) => {
    if (P.g !== 'enfeite' && P.g !== 'luz' && !NA_PAREDE.has(P.papel)) return false;
    const i = P.it, n = E.chao(P); if (i.z > n + 5) return false;
    for (let a = 0; a < P.w; a++) if (E.parede(i.x + a, i.y - 1, n)) return true; for (let b = 0; b < P.d; b++) if (E.parede(i.x - 1, i.y + b, n)) return true; return false;
  };
  const dentroDaParede = (E, P) => {
    if (P.est || P.chato) return false;
    for (const c of P.cels) if (E.fixo[c] & 1) { let topo = -99; for (const B of E.cel[c]) if (B.est && !B.chato) topo = Math.max(topo, B.it.z + Math.min(B.m.z || 9, B.m.topo + 0.2)); if (topo === -99 || P.it.z < topo - FOLGA) return true; }
    return false;
  };
  regra((E, o) => {
    if (E.livre) return; const ruins = new Set();
    for (const P of E.v) if (P.vivo && dentroDaParede(E, P)) { ruins.add(P); o('colisao', P); }
    for (let c = 0; c < E.cel.length; c++) {
      const l = E.cel[c]; if (l.length < 2) continue;
      for (let i = 1; i < l.length; i++) for (let j = 0; j < i; j++) {
        const A = l[i], B = l[j]; if (A.chato || B.chato || (A.est && B.est) || ruins.has(A) || ruins.has(B)) continue;
        if (!(A.it.z + 0.05 < B.it.z + B.h - FOLGA * 0.7 && B.it.z + 0.05 < A.it.z + A.h - FOLGA * 0.7)) continue;
        // assento encaixado embaixo da mesa do próprio conjunto é de propósito
        if (A.conj && A.conj === B.conj && (A.m.senta !== B.m.senta) && (A.papel === 'cadeira' || B.papel === 'cadeira' || A.papel === 'banqueta' || B.papel === 'banqueta')) continue;
        const pior = A.prio !== B.prio ? (A.prio < B.prio ? A : B) : A.cels.length !== B.cels.length ? (A.cels.length < B.cels.length ? A : B) : (A.ord > B.ord ? A : B);
        if (pior.est) continue; ruins.add(pior); o('colisao', pior);
      }
    }
  }, (E, p) => {
    const P = p.P; if (!P.vivo || (!dentroDaParede(E, P) && !E.bate(P, P.cels, P.it.z))) return;
    if (E.mover(P, 'colisao')) return; const c = E.substituto(P); if (c && E.medida(c).w * E.medida(c).d < P.m.w * P.m.d) { E.poeTroca(P, c, 'colisao'); if (!P.vivo || (!dentroDaParede(E, P) && !E.bate(P, P.cels, P.it.z)) || E.mover(P, 'colisao')) return; }
    E.remover(P, 'colisao');
  });

  // 2c. flutuando
  const flutua = (E, P) => {
    if (P.est || P.fora) return false; const z = P.it.z; let ok = 0;
    for (const c of P.cels) { if (z <= E.alt[(c / E.W) | 0][c % E.W] + FOLGA) { ok++; continue; } for (const B of E.cel[c]) if (B !== P && (B.it.z < z - 0.01 || (B.chato && B.it.z <= z)) && !(B.g === 'tapete' && B.it.z > E.chao(P) + FOLGA && B.it.z >= z) && E.apoia(B, z)) { ok++; break; } }
    return ok * 2 < P.cels.length && !preso(E, P);
  };
  regra((E, o) => { if (!E.livre) for (const P of E.v) if (P.vivo && flutua(E, P)) o('flutuando', P); },
    (E, p) => {
      const P = p.P; if (!P.vivo || !flutua(E, P)) return; const z = E.superficie(P), i = P.it;
      if (z != null && z < i.z - 0.05 && !E.bate(P, P.cels, z) && !(E.chao(P) === z && !P.chato && P.cels.some((c) => E.fixo[c]))) { E.leva(P, i.x, i.y, i.rot, z, 'flutuando'); if (!P.vivo || !flutua(E, P)) return; }
      if (P.prio >= 10 && P.sala) { const l = E.acharLugar(P); if (l && P.vezes < 3) return E.leva(P, l.x, l.y, l.rot, l.z, 'flutuando', l.cima); }
      E.remover(P, 'flutuando');
    });

  // ---- mapa de andar a pé ----
  const atrapalha = (P) => !P.chato && !P.m.pisa && P.g !== 'porta';
  function andar(E) {
    const n = E.W * E.H, sup = new Float64Array(n), duro = new Uint8Array(n), quem = new Array(n).fill(null), custo = new Float64Array(n).fill(Infinity), pai = new Int32Array(n).fill(-1);
    for (let c = 0; c < n; c++) {
      const a = E.alt[(c / E.W) | 0][c % E.W]; let s = a, d = a < 0 ? 1 : 0, q = null; const l = E.cel[c];
      if (!d && l.length) {
        const o = l.length > 1 ? l.slice().sort((A, B) => A.it.z - B.it.z || A.ord - B.ord) : l; let teto = s;
        for (const P of o) {
          const z = P.it.z; if (z >= Math.max(s, teto) + VAO || P.g === 'porta') continue;
          if (P.chato) { if (z + P.h > s && z <= s + 1.1) s = Math.max(s, z); continue; }
          if (P.m.pisa || P.g === 'escada') { const t = z + P.m.z; if (t >= s) { s = t; if (z >= teto - FOLGA) { d = 0; q = null; } } continue; }
          if (P.g === 'janela' || (!P.est && z > s + 0.8 && preso(E, P))) continue;
          teto = Math.max(teto, z + P.h); if (P.est) d = 1; else (q = q || []).push(P);
        }
      }
      if (!l.length && E.fixo[c] & 1) d = 1;
      sup[c] = s; duro[c] = d; quem[c] = q;
    }
    const D = E.p.porta, ini = D && E.dentro(D.x, D.y) ? D.y * E.W + D.x : -1; if (ini < 0 || E.alt[D.y][D.x] < 0) return null;
    const peso = (c) => { let t = 0; if (quem[c]) for (const P of quem[c]) t += P.prio * 100; return t; }, anda = (c) => !duro[c] && !quem[c];
    // Dijkstra: o custo é o que precisaria sair da frente
    const heap = [[0, ini]]; custo[ini] = 0;
    const sobe = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] < v[0] || (heap[p][0] === v[0] && heap[p][1] <= v[1])) break; heap[i] = heap[p]; i = p; } heap[i] = v; };
    const menor = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    const desce = () => { const r = heap[0], v = heap.pop(); if (heap.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= heap.length) break; if (f + 1 < heap.length && menor(heap[f + 1], heap[f])) f++; if (!menor(heap[f], v)) break; heap[i] = heap[f]; i = f; } heap[i] = v; } return r; };
    while (heap.length) {
      const [k, c] = desce(); if (k > custo[c]) continue; const x = c % E.W, y = (c / E.W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || !E.dentro(x + dx, y + dy)) continue; const t = c + dy * E.W + dx; if (duro[t] || sup[t] - sup[c] > SUBIDA) continue;
        if (dx && dy && !anda(c + dx) && !anda(c + dy * E.W)) continue;
        const v = k + 1e-3 + peso(t); if (v < custo[t] - 1e-9) { custo[t] = v; pai[t] = c; sobe([v, t]); }
      }
    }
    return { sup, duro, quem, custo, pai, ini };
  }
  const culpados = (M, c) => { const o = []; while (c >= 0) { if (M.quem[c]) for (const P of M.quem[c]) if (!o.includes(P)) o.push(P); c = M.pai[c]; } return o; };

  // 3. porta, passagens, salas e assentos
  regra((E, o) => {
    const D = E.p.porta; if (D && E.dentro(D.x, D.y)) for (const P of E.cel[D.y * E.W + D.x]) if (!P.est && atrapalha(P)) o('portaBloqueada', P);
    if (E.livre) return;
    for (const P of E.v) if (P.vivo && !P.est && atrapalha(P) && P.cels.some((c) => E.fixo[c] & 2)) o('passagemBloqueada', P);
  }, (E, p) => { const P = p.P; if (!P.vivo) return; if (E.mover(P, p.t)) return; E.remover(P, p.t); });

  regra((E, o) => {
    if (E.livre) return; const M = andar(E); if (!M) return; const ja = new Set(), bota = (t, P) => { if (!ja.has(P)) { ja.add(P); o(t, P); } };
    for (const s of E.salas) {
      let m = -1; const r = s.ret; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (E.dentro(x, y)) { const c = y * E.W + x; if (m < 0 || M.custo[c] < M.custo[m]) m = c; }
      if (m < 0 || M.custo[m] === Infinity) o('salaSemCaminho', null, s); else if (M.custo[m] >= 100) for (const P of culpados(M, m)) bota('salaBloqueada', P);
    }
    for (const P of E.v) {
      if (!P.vivo || P.est || ja.has(P) || !(P.m.senta || P.m.deita) || P.g === 'enfeite' || P.fora || (P.sala && M.semCaminho)) continue;
      if (P.it.z > E.chao(P) + 1.5) continue;
      let m = -1, mesmo = false; const i = P.it;
      const ve = (x, y) => { if (!E.dentro(x, y)) return; const c = y * E.W + x; if (M.duro[c] || i.z - M.sup[c] > SUBIDA) return; if (M.custo[c] < 100) mesmo = true; if (m < 0 || M.custo[c] < M.custo[m]) m = c; };
      for (let a = 0; a < P.w; a++) { ve(i.x + a, i.y - 1); ve(i.x + a, i.y + P.d); } for (let b = 0; b < P.d; b++) { ve(i.x - 1, i.y + b); ve(i.x + P.w, i.y + b); }
      if (mesmo) continue;
      // sala sem caminho por causa da arquitetura: não é culpa do assento
      if (m < 0 || M.custo[m] === Infinity) { const s = P.sala; let chega = !s; if (s) { const r = s.ret; for (let y = r.y; y < r.y + r.h && !chega; y++) for (let x = r.x; x < r.x + r.w; x++) if (E.dentro(x, y) && M.custo[y * E.W + x] < 100) { chega = true; break; } } if (chega) bota('assentoPreso', P); continue; }
      const l = culpados(M, m).filter((B) => B !== P); if (!l.length) { bota('assentoPreso', P); continue; }
      if (l.reduce((t, B) => t + B.prio, 0) >= P.prio + 5 || l.every((B) => B.conj && B.conj === P.conj)) bota('assentoPreso', P); else for (const B of l) bota('assentoPreso', B);
    }
  }, (E, p) => { const P = p.P; if (!P || !P.vivo) return; if (E.mover(P, p.t)) return; E.remover(P, p.t); });

  // 6a. assento virado para a parede colada
  const contraParede = (E, P) => !P.est && P.m.senta && !P.m.deita && P.g !== 'enfeite' && !P.fora && P.papel !== 'piscina' && P.papel !== 'carro' && P.it.z <= E.chao(P) + 1 && E.deCara(P.it.x, P.it.y, P.w, P.d, P.it.rot, E.chao(P));
  regra((E, o) => { if (!E.livre) for (const P of E.v) if (P.vivo && contraParede(E, P)) o('assentoParaParede', P); },
    (E, p) => {
      const P = p.P, i = P.it; if (!P.vivo || !contraParede(E, P)) return; const n = E.chao(P);
      for (const r of [(i.rot + 4) % 8, (i.rot + 2) % 8, (i.rot + 6) % 8]) if ((!P.m.dirs || P.m.dirs.includes(r)) && (r % 4 === i.rot % 4 || P.m.w === P.m.d) && !E.deCara(i.x, i.y, P.w, P.d, r, n)) return E.leva(P, i.x, i.y, r, i.z, 'assentoParaParede');
      E.mover(P, 'assentoParaParede');
    });

  // 6b. o que aparece na tela: faixas por coluna da projeção
  const colunas = (P, E, f) => { for (const c of P.cels) { const x = c % E.W, y = (c / E.W) | 0, s = (x + y) / 2; f(x - y - 1 + E.H, s); f(x - y + E.H, s); } };
  function coberto(faixas, s, a, b) { // quanto de [a,b] está tapado por quem está na frente
    let t = 0, y = a; for (const f of faixas) { if (f[0] <= s || f[2] <= y) continue; if (f[1] >= b) break; const i = Math.max(y, f[1]), j = Math.min(b, f[2]); if (j > i) { t += j - i; y = j; } } return t / (b - a);
  }
  regra((E, o) => {
    if (E.livre || E.spec.modo === 'fechada') return; const col = Array.from({ length: E.W + E.H + 2 }, () => []);
    const tapa = (P) => P.g === 'parede' || P.g === 'telhado' || (!P.est && !P.chato && P.m.topo >= 1.9 && (VOLUMOSO.has(P.papel)));
    for (const P of E.v) if (P.vivo && !P.fora && tapa(P)) { const z = P.it.z, h = P.g === 'parede' ? Math.max(P.m.z, P.m.topo) : P.m.topo; colunas(P, E, (k, s) => col[k].push([s, z - s - 0.25, z + h - s + 0.25, P])); }
    for (const l of col) l.sort((a, b) => a[1] - b[1] || b[2] - a[2]);
    const alto = E.v.filter((P) => P.vivo && !P.est && tapa(P) && !P.fora);
    for (const P of E.v) {
      if (!P.vivo || P.est || P.chato || P.fora || P.pedido) continue; const z = P.it.z; let tot = 0, cob = 0;
      colunas(P, E, (k, s) => { tot++; cob += coberto(col[k], s, z - s - 0.25, z + P.m.topo - s + 0.25); });
      if (tot && cob >= tot * 0.995) { o('escondido', P); continue; }
      // móvel alto do mesmo cômodo tapando um móvel importante
      if (alto.length && P.prio >= 30 && cob > tot * 0.5) for (const A of alto) if (A !== P && A.sala === P.sala && A.prio <= P.prio + 10 && !(A.conj && A.conj === P.conj)) {
        let t = 0; colunas(P, E, (k, s) => { t += coberto(col[k].filter((f) => f[3] === A), s, z - s - 0.25, z + P.m.topo - s + 0.25); }); if (t > tot * 0.7) { o('tapaVista', A); break; }
      }
    }
  }, (E, p) => {
    const P = p.P; if (!P.vivo) return; if (p.t === 'escondido') { if (P.prio >= 45 && E.mover(P, p.t)) return; return E.remover(P, p.t); }
    if (E.mover(P, p.t, { fundo: true })) return; const c = E.substituto(P, { baixo: 1.6 }); if (c) return E.poeTroca(P, c, p.t); if (P.prio <= 16) E.remover(P, p.t);
  });

  // 4. repetição: conta conjuntos e fileiras como um só
  function contagem(E) {
    const R = { sala: new Map(), tudo: new Map(), lim: new Map() }, mesa = (B) => /^mesa|^balcao|^escrivaninha|^altar/.test(B.papel || '') || (B.m.z > 0.6 && B.m.w * B.m.d > 1 && !B.m.senta && B.g === 'movel');
    const grupos = new Map();
    for (const P of E.v) if (P.vivo && !P.est && !P.fora && !P.pedido && !(P.g === 'externo' && (P.m.pisa || !P.papel)) && P.papel !== 'piscina') { const k = (P.sala ? P.sala.id : '-') + '|' + P.it.c; const l = grupos.get(k); if (l) l.push(P); else grupos.set(k, [P]); }
    const viz = (P, f) => { const i = P.it, t = []; for (let a = 0; a < P.w; a++) t.push([i.x + a, i.y - 1], [i.x + a, i.y + P.d]); for (let b = 0; b < P.d; b++) t.push([i.x - 1, i.y + b], [i.x + P.w, i.y + b]); for (const [x, y] of t) if (E.dentro(x, y)) for (const B of E.cel[y * E.W + x]) if (f(B)) return B; return null; };
    for (const [k, l] of grupos) {
      const vis = new Map(), un = []; // unidades que contam
      for (const P of l) {
        let chave = P.conj ? 'c' + P.conj : null;
        if (!chave && P.m.senta) { const M = viz(P, (B) => !B.est && mesa(B)); if (M) chave = 'm' + M.ord; }
        if (!chave && FILEIRA.has(P.papel)) { const B = viz(P, (B) => B.it.c === P.it.c && B.it.rot === P.it.rot && vis.has(B)); if (B) chave = vis.get(B); }
        if (!chave) chave = 'u' + P.ord; if (![...vis.values()].includes(chave)) un.push(P); vis.set(P, chave);
      }
      R.sala.set(k, un); const c = l[0].it.c, t = R.tudo.get(c); if (t) t.push(...un); else R.tudo.set(c, un.slice());
    }
    R.viz = viz; return R;
  }
  const limSala = (P) => { const a = P.sala ? P.sala.ret.w * P.sala.ret.h : 60, b = LIM[P.papel] || (P.g === 'enfeite' || P.g === 'planta' ? 2 : 3); return Math.max(b, Math.floor(b * a / 60)); };
  const limTudo = (E, P) => (P.g === 'planta' || P.g === 'enfeite' ? Math.max(5, E.salas.length * 2) : Math.max(8, E.salas.length * 3)) + (P.sala && P.sala.externo ? limSala(P) : 0);
  const naOrdemDeSair = (a, b) => a.prio - b.prio || b.ord - a.ord;
  regra((E, o) => {
    if (E.livre) return; const R = E.R = contagem(E), ja = new Set();
    const corta = (l, lim) => { if (l.length > lim) for (const P of l.slice().sort(naOrdemDeSair).slice(0, l.length - lim)) if (!ja.has(P)) { ja.add(P); o('repetido', P); } };
    for (const l of R.sala.values()) if (l.length) corta(l, limSala(l[0]));
    for (const l of R.tudo.values()) { const s = l.filter((P) => !ja.has(P)); if (s.length) corta(s, limTudo(E, s[0])); }
    for (const P of E.v) if (P.vivo && !ja.has(P) && !P.conj && !P.pedido && !P.chato && (P.g === 'planta' || P.g === 'enfeite' || (P.g === 'movel' && P.papel && !FILEIRA.has(P.papel) && !P.m.senta)) && !/^(arbusto|flor|arvore|barril|bau|livros|louca|bebida|comida|criado|mesa|piscina)/.test(P.papel || '') && P.it.z <= E.chao(P) + FOLGA) {
      if (R.viz(P, (B) => B !== P && B.it.c === P.it.c && !B.conj && B.ord < P.ord && Math.abs(B.it.z - P.it.z) < 0.3 && !ja.has(B))) { ja.add(P); o('vizinhosIguais', P); }
    }
  }, (E, p) => {
    const P = p.P; if (!P.vivo) return; const n = (c) => E.v.reduce((t, B) => t + (B.vivo && B.it.c === c ? (B.sala === P.sala ? 100 : 1) : 0), 0);
    const c = E.substituto(P, { usados: (k) => { const q = n(k); return Math.floor(q / 100) + 1 > Math.min(2, limSala(P)) || (q % 100) + Math.floor(q / 100) + 1 > limTudo(E, P); } });
    if (c && P.vezes < 2) return E.poeTroca(P, c, p.t); if (p.t === 'vizinhosIguais') { if (P.prio < 14) E.remover(P, p.t); return; }
    E.remover(P, p.t);
  });

  // 6c. luz demais
  regra((E, o) => {
    if (E.livre) return; const s = new Map(); for (const P of E.v) if (P.vivo && !P.est && !P.pedido && (P.g === 'luz' || P.m.brilha)) { const l = s.get(P.sala); if (l) l.push(P); else s.set(P.sala, [P]); }
    for (const [k, l] of s) { const a = k ? k.ret.w * k.ret.h : 60, lim = k && k.externo ? 6 + Math.floor(a / 14) : 4 + Math.floor(a / 14); if (l.length > lim) for (const P of l.slice().sort(naOrdemDeSair).slice(0, l.length - lim)) o('luzDemais', P); }
  }, (E, p) => E.remover(p.P, 'luzDemais'));

  // 7. limite de mobis
  regra((E, o) => {
    const lim = +E.spec.limite; if (!(lim > 0)) return; const v = E.vivos(); let ex = v.length - lim; if (ex <= 0) return;
    const ordem = { enfeite: 0, planta: 1, externo: 2, luz: 3, tapete: 4, movel: 5 }, l = v.filter((P) => !P.est && P.prio < 40), q = new Map();
    for (const P of l) q.set(P.sala, (q.get(P.sala) || 0) + 1); // tira primeiro dos cômodos mais cheios
    const pos = new Map(), cont = new Map(); for (const P of l) { const k = (P.sala ? P.sala.id : '') + P.g; cont.set(k, (cont.get(k) || 0) + 1); pos.set(P, cont.get(k)); }
    l.sort((a, b) => (ordem[a.g] ?? 5) - (ordem[b.g] ?? 5) || pos.get(b) - pos.get(a) || a.ord - b.ord);
    for (const P of l.slice(0, ex)) o('acimaDoLimite', P); ex -= l.length; if (ex > 0) o('acimaDoLimite', null, 'A casa tem ' + ex + ' mobis de estrutura e móveis principais acima do limite; para caber, peça uma casa menor.');
  }, (E, p) => { if (p.P) E.remover(p.P, 'acimaDoLimite'); });

  // só medir: salas vazias/entulhadas e cômodos que faltaram
  const NOME_SALA = { sala: 'sala', quarto: 'quarto', quartoInfantil: 'quarto infantil', cozinha: 'cozinha', jantar: 'sala de jantar', banheiro: 'banheiro', escritorio: 'escritório', salaTrono: 'sala do trono', salao: 'salão', laboratorio: 'laboratório', cafe: 'café', recepcao: 'recepção', deposito: 'depósito', jogos: 'sala de jogos' };
  const nomeSala = (t) => NOME_SALA[t] || t;
  function medirSalas(E, o) {
    const r = []; if (E.livre) return r;
    for (const s of E.salas) {
      const l = E.v.filter((P) => P.vivo && !P.est && P.sala === s), a = s.ret.w * s.ret.h; let f = 0; for (const P of l) if (!P.chato && P.it.z <= s.nivel + FOLGA) f += P.w * P.d;
      const falta = [...(PRINCIPAL[s.tipo] || [])].filter((p) => !E.negado(p) && !l.some((P) => P.papel === p));
      if (!E.op.semMobilia && !/corredor|entrada|varanda/.test(s.tipo) && f < a * (s.externo ? 0.02 : 0.06)) { o('salaVazia', null, s); r.push({ sala: s.id, tipo: s.tipo, pedir: 'mais', casas: Math.ceil(a * 0.15 - f), falta }); }
      else if (f > a * 0.72 && !s.externo && a > 8) { o('salaEntulhada', null, s); r.push({ sala: s.id, tipo: s.tipo, pedir: 'menos', casas: Math.ceil(f - a * 0.6), falta: [] }); }
    }
    for (const c of (E.spec.comodos || [])) { const tem = E.salas.filter((s) => s.tipo === c.tipo).length, q = c.qtd || 1; for (let i = tem; i < q; i++) o('faltaComodo', null, c); }
    const ex = E.spec.exterior || {}, tipo = { jardim: 'jardim', piscina: 'piscina', praia: 'praia', garagem: 'garagem', churrasqueira: 'churrasco', varanda: 'varanda' };
    for (const k in tipo) if (ex[k] && !E.salas.some((s) => s.tipo === tipo[k]) && !E.v.some((P) => P.vivo && P.papel === k)) o('faltaComodo', null, { tipo: k });
    for (const t of E.sem.salas) if (E.salas.some((s) => s.tipo === t)) o('faltaComodo', null, { sobra: t });
    return r;
  }

  function medir(E) {
    const q = {}, avisos = [], lista = []; const o = (t, P, x) => {
      q[t] = (q[t] || 0) + 1; if (P) { lista.push({ problema: t, c: P.it.c, x: P.it.x, y: P.it.y, z: P.it.z, sala: P.sala ? P.sala.id : null }); return; } if (typeof x === 'string') return avisos.push(x);
      const n = x && nomeSala(x.tipo); avisos.push({ salaVazia: 'O cômodo ' + n + ' está vazio demais.', salaEntulhada: 'O cômodo ' + n + ' está cheio demais.', salaSemCaminho: 'Não dá para chegar a pé em: ' + n + '.', faltaComodo: x && x.sobra ? 'Você pediu sem ' + nomeSala(x.sobra) + ', mas a planta tem.' : 'Faltou: ' + n + '.' }[t] || t);
    };
    for (const r of REGRAS) r.f(E, o); const complementos = medirSalas(E, o); return { q, avisos, lista, complementos };
  }
  function nota(q, total) { let t = 0; for (const k in q) t += q[k] * (GRAVES.has(k) ? 6 : MEDIOS.has(k) ? 3 : 1); return Math.max(0, Math.round(100 - t * Math.min(1, 150 / Math.max(150, total)))); }
  const semGrave = (q) => Object.keys(q).every((k) => !GRAVES.has(k));
  function rodada(E) { const m0 = E.mud; for (const r of REGRAS) { const l = []; r.f(E, (t, P, x) => { if (P) l.push({ t, P, x }); }); for (const p of l) if (p.P.vivo) r.c(E, p); } return E.mud - m0; }
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  function frase(E, n, dep, total) {
    const f = []; if (E.trocas.length) f.push('troquei ' + E.trocas.length); if (E.movidos.length) f.push('mudei ' + E.movidos.length + ' de lugar'); if (E.removidos.length) f.push('tirei ' + E.removidos.length);
    const a = 'Conferi ' + plural(total, 'mobi', 'mobis') + ': ' + (f.length ? f.join(', ').replace(/, ([^,]*)$/, ' e $1') : 'estava tudo certo') + '.';
    const s = Object.keys(dep); return a + (semGrave(dep) ? (s.length ? ' Pronto para colar, com ' + plural(s.reduce((t, k) => t + dep[k], 0), 'detalhe pequeno', 'detalhes pequenos') + '.' : ' Pronto para colar.') : ' Ainda sobrou: ' + s.filter((k) => GRAVES.has(k)).map((k) => NOMES[k]).join(', ') + '.');
  }

  G.corrigir = function (plano, spec, opcoes) {
    const E = new Estado(plano, spec, opcoes), a = medir(E), total = plano.itens.length; let n = 0, r = 0;
    for (; r < RODADAS - 1; r++) { n = rodada(E); if (!n) break; }
    if (n) { r++; E.forcar = true; for (let k = 0; k <= total && rodada(E); k++); E.forcar = false; } // última: o que insiste em mudar sai
    const itens = E.v.filter((P) => P.vivo).map((P) => P.it), d = medir(E), novo = Object.assign({}, plano, { itens });
    return { plano: novo, relatorio: { ok: semGrave(d.q), nota: nota(d.q, itens.length), antes: a.q, depois: d.q, trocas: E.trocas, removidos: E.removidos, movidos: E.movidos, avisos: [...new Set(d.avisos)], complementos: d.complementos, rodadas: r + (n ? 0 : 1), resumo: frase(E, r, d.q, total) } };
  };
  function soMede(E) {
    const m = medir(E), t = E.v.length; return { ok: semGrave(m.q), nota: nota(m.q, t), antes: m.q, depois: m.q, trocas: [], removidos: [], movidos: [], avisos: [...new Set(m.avisos)], complementos: m.complementos, problemas: m.lista, resumo: frase(E, 0, m.q, t) };
  }
  G.conferir = (plano, spec, opcoes) => soMede(new Estado(plano, spec, opcoes));
  // cópia pronta (sem salas): confere catálogo, limites do quarto, repetidos no mesmo lugar e porta
  G.conferirCopia = function (json, opcoes) {
    const j = typeof json === 'string' ? JSON.parse(json) : json, r = j.room || {}, linhas = String(r.heightmap || '').split(/\r\n|\r|\n/).filter((l) => l.length);
    const alt = linhas.map((l) => [...l].map((c) => (/[0-9a-z]/i.test(c) && c.toLowerCase() !== 'x' ? parseInt(c, 36) : -1))), W = Math.max(0, ...alt.map((l) => l.length)); for (const l of alt) while (l.length < W) l.push(-1);
    const p = { W, H: alt.length, alt, porta: r.door || null, tema: null, salas: [], ocupado: {}, reservado: {}, itens: (j.floor || []).map((f) => ({ c: f.classname, id: f.spriteId, x: f.x, y: f.y, z: +f.z, rot: f.rot || 0, st: f.state, grupo: 'movel' })) };
    const e = new Estado(p, { limite: (opcoes || {}).limite }, opcoes, true), q = soMede(e); q.total = p.itens.length; return q;
  };
  G.NOMES_PROBLEMAS = NOMES;
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
