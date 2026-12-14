/* Prévia isométrica (casa 64x32, altura 1 = 32 px) em canvas, sem baixar desenhos: cada mobi vira um volume com a cor média dele.
   G.previa(canvas, copia | plano | resultado, {escala, esconder:['telhado','parede','andar1'…], dx, dy, largura, altura, margem}) → {escala, limites, ms}
   Ordem: tudo é cortado em casas; desenha por (x+y), depois pela altura. Assim nunca erra quem está na frente. */
(function (G) {
  'use strict';
  const E = 1e-6, CLARO = 1.16, ESQ = 0.9, DIR = 0.68;

  // ---------- cores
  const hex = (h) => { h = String(h || '').replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(h)) return null; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const lim = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
  const rgb = (c, k) => 'rgb(' + lim(c[0] * k) + ',' + lim(c[1] * k) + ',' + lim(c[2] * k) + ')';
  const mistura = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const BRANCO = [244, 244, 238], ESCURO = [38, 40, 46], MADEIRA = [128, 88, 56], FERRO = [92, 98, 106], AGUA = [64, 164, 214], VIDRO = [176, 222, 240], LUZ = [255, 224, 130], FOGO = [255, 146, 48], FOLHA = [78, 146, 66];
  function corDe(c, m) {
    const k = m && hex(m.cor);
    if (k) return mistura(k, [255, 255, 255], 0.06);          // a média inclui o contorno preto: clareia um pouco
    const s = G.semente ? G.semente(c) : 7;                   // sem cor medida: um tom calmo, sempre o mesmo
    return [110 + (s & 63), 110 + ((s >> 6) & 63), 110 + ((s >> 12) & 63)];
  }

  // ---------- que forma tem cada mobi
  const PAPEL_FORMA = {
    cama: 'cama', camaSolteiro: 'cama', criado: 'armario', abajur: 'luz', luzMesa: 'luz', guardaRoupa: 'armario', tapeteG: 'tapete', tapeteP: 'tapete', sofa: 'sofa', poltrona: 'sofa',
    mesaCentro: 'mesa', tv: 'tela', rack: 'armario', estante: 'estante', lareira: 'lareira', mesaJantar: 'mesa', cadeira: 'cadeira', balcao: 'balcao', pia: 'pia', fogao: 'fogao', geladeira: 'armario',
    armarioCozinha: 'armario', banqueta: 'banqueta', vasoSanitario: 'vaso', piaBanheiro: 'pia', banheira: 'banheira', chuveiro: 'chuveiro', escrivaninha: 'mesa', computador: 'tela', cadeiraEscritorio: 'cadeira',
    trono: 'cadeira', tocha: 'luz', estandarte: 'painel', estatua: 'estatua', armadura: 'estatua', bau: 'bau', barril: 'cilindro', planta: 'planta', plantaG: 'planta', arvore: 'arvore', arbusto: 'arbusto', flor: 'flor',
    poste: 'luz', bancoExterno: 'sofa', fonte: 'fonte', piscina: 'agua', espreguicadeira: 'espreguicadeira', guardaSol: 'guardasol', churrasqueira: 'fogao', carro: 'carro', mesaCafe: 'mesa', vitrine: 'vitrine',
    livros: 'estante', bebida: 'miudo', louca: 'miudo', comida: 'miudo', altar: 'balcao', caldeirao: 'cilindro',
  };
  const PISTAS = [
    [/roof|telhad|telha\b|telhas|toit/, 'telhado'], [/tapete|carpet|\brug|_rug|tapis/, 'tapete'], [/piso|floor|lajota|gram(a|ado)\b|grass|areia|deck/, 'piso'],
    [/bc_block|bc_bloc|\bbloco|\bblock/, 'bloco'],
    [/agua|água|water|piscina|pool\b|\blago/, 'agua'], [/fonte|fountain/, 'fonte'], [/guarda-?sol|parasol|umbrella/, 'guardasol'],
    [/janela|window/, 'janela'], [/porta\b|_door|door_|portao|portão/, 'porta'], [/parede|_wall|wall_|muro|divis/, 'parede'], [/cerca|fence|grade\b|corrimao|corrimão|guarda-corpo/, 'guarda'],
    [/arvore|árvore|_tree|tree_|palmeira|coqueiro|pinheiro|palm/, 'arvore'], [/arbusto|bush|hedge|cerca viva/, 'arbusto'], [/planta|plant|vaso de|samambaia|cacto/, 'planta'], [/flor\b|flores|flower|rosas?\b/, 'flor'],
    [/cama\b|_bed\b|bed_|beliche/, 'cama'], [/sofa|sofá|couch|poltrona|banco\b|bench/, 'sofa'], [/cadeira|chair|trono|throne/, 'cadeira'], [/banqueta|stool|puff|pufe/, 'banqueta'],
    [/estante|livro|shelf|shelves|book/, 'estante'], [/armario|armário|guarda-roupa|geladeira|fridge|wardrobe|cabinet|comoda|cômoda/, 'armario'], [/mesa|table|desk|escrivaninha/, 'mesa'],
    [/abajur|lamp|luz|luminaria|luminária|poste|lustre|tocha|torch|vela\b|candle|candelabro/, 'luz'], [/lareira|fireplace|fogueira/, 'lareira'], [/\btv\b|televis|monitor|tela\b|computador/, 'tela'],
    [/barril|barrel|caldeir|balde/, 'cilindro'], [/pilar|coluna|pillar|column/, 'pilar'], [/estatua|estátua|statue|armadura/, 'estatua'], [/carro\b|_car\b|sportcar|retrocar/, 'carro'],
  ];
  const GRUPO_FORMA = { parede: 'parede', telhado: 'telhado', piso: 'piso', guarda: 'guarda', janela: 'janela', porta: 'porta', tapete: 'tapete', luz: 'luz', escada: 'degrau' };
  const FORMA_GRUPO = { parede: 'parede', telhado: 'telhado', piso: 'piso', guarda: 'guarda', janela: 'janela', porta: 'porta', tapete: 'tapete', luz: 'luz', planta: 'planta', arvore: 'planta', arbusto: 'planta', flor: 'planta', agua: 'externo', miudo: 'enfeite' };
  let papeis = null, papeisDe = null;
  function papelDe(c) {                                        // classname → papel, lido uma vez dos temas
    if (papeisDe !== G.TEMAS || !papeis) {
      papeis = new Map(); papeisDe = G.TEMAS;
      const junta = (t) => { for (const p in (t || {})) for (const x of (t[p] || [])) { const k = typeof x === 'string' ? x : x && x.c; if (k && !papeis.has(k)) papeis.set(k, p); } };
      junta(G.PAPEIS); for (const t in (G.TEMAS || {})) junta(G.TEMAS[t].papeis);
    }
    return papeis.get(c) || null;
  }
  const formas = new Map();
  function formaDe(c, m) {
    const k = c; let f = formas.get(k); if (f && papeisDe === G.TEMAS) return f;
    const p = papelDe(c) || (m && m.p && m.p[0]); f = p && PAPEL_FORMA[p];
    if (!f) { const t = (c + ' ' + ((m && m.n) || '')).toLowerCase(); for (const [r, q] of PISTAS) if (r.test(t)) { f = q; break; } }
    if (!f) f = m && m.deita ? 'cama' : m && m.senta ? 'cadeira' : m && m.pisa && altura(m) < 0.3 ? 'piso' : 'caixa';
    formas.set(k, f); return f;
  }
  // 'top' conta meia casa a mais (o desenho começa no canto de trás da casa)
  function altura(m) { if (!m) return 1; const t = Number(m.top); const h = Number.isFinite(t) && t > 0 ? t - 0.5 : Number(m.z) || 1; return Math.max(0.04, Math.min(h, 16)); }

  // ---------- peças: caixas (com topo inclinado se precisar), cilindros e bolas, em coordenadas do mobi virado para a frente
  function pecas(forma, w, d, h, cor, m) {
    const P = [], cx = (x0, y0, z0, x1, y1, z1, c, o) => P.push(Object.assign({ t: 'cx', x0, y0, z0, x1, y1, z1, c }, o));
    const cil = (x, y, z0, z1, r, c, o) => P.push(Object.assign({ t: 'cil', x, y, z0, z1, r, c }, o));
    const bola = (x, y, z, r, c, o) => P.push(Object.assign({ t: 'bola', x, y, z, r, c }, o));
    const claro = mistura(cor, BRANCO, 0.35), fundo = mistura(cor, ESCURO, 0.45), mx = w / 2, my = d / 2, menor = Math.min(w, d);
    const portas = (z0, z1, n) => { for (let i = 0; i < n; i++) cx(0.06 + (i * (w - 0.12)) / n + 0.04, d - 0.05, z0, 0.06 + ((i + 1) * (w - 0.12)) / n - 0.04, d - 0.03, z1, claro); };
    switch (forma) {
      case 'piso': cx(0, 0, 0, w, d, Math.min(h, 0.06), cor, { liso: true }); break;
      case 'tapete': cx(0.04, 0.04, 0, w - 0.04, d - 0.04, 0.03, mistura(cor, ESCURO, 0.15), { liso: true }); if (menor > 0.9) cx(0.2, 0.2, 0.03, w - 0.2, d - 0.2, 0.04, claro, { liso: true }); break;
      case 'agua': cx(0, 0, 0, w, d, Math.min(h, 0.3), mistura(AGUA, cor, 0.25), { liso: true }); cx(w * 0.2, d * 0.3, Math.min(h, 0.3), w * 0.62, d * 0.4, Math.min(h, 0.3) + 0.005, [186, 232, 246], { liso: true }); break;
      case 'parede': case 'bloco': cx(0, 0, 0, w, d, h, cor); break;
      case 'degrau': cx(0, 0, 0, w, d, Math.min(h, Math.max(0.2, (m && m.z) || 1)), cor); break;
      case 'telhado': { // alto atrás, baixo na frente: o giro decide para onde cai
        const alto = Math.max(0.35, Math.min(h, 1.6 * Math.max(1, d))), baixo = Math.max(0.06, alto - 0.5 * d);
        P.push({ t: 'cx', x0: 0, y0: 0, z0: 0, x1: w, y1: d, z1: alto, c: cor, zf: baixo, fiadas: true }); break; }
      case 'janela': if (h >= 2.4) { const b = Math.min(1, h * 0.28), a = Math.min(h - 0.35, b + 1.7); cx(0, 0, 0, w, d, h, cor); cx(0.14, d, b - 0.08, w - 0.14, d + 0.02, a + 0.08, claro); cx(0.22, d + 0.02, b, w - 0.22, d + 0.03, a, VIDRO); break; }
        cx(0, 0.02, 0, w, 0.3, h, claro); cx(0.12, 0.3, Math.min(0.2, h * 0.15), w - 0.12, 0.33, h - Math.min(0.2, h * 0.12), VIDRO); if (w < 3) cx(mx - 0.03, 0.33, 0.1, mx + 0.03, 0.35, h - 0.1, claro); break;
      case 'porta': cx(0, 0.02, 0, w, 0.3, h, fundo); cx(0.1, 0.3, 0.02, w - 0.1, 0.34, h * 0.9, mistura(cor, MADEIRA, 0.35)); cx(w - 0.26, 0.34, h * 0.42, w - 0.18, 0.37, h * 0.42 + 0.09, LUZ); break;
      case 'guarda': { const n = Math.max(2, Math.round(w * 2) + 1), H = Math.min(h, 1.3); for (let i = 0; i < n; i++) { const x = (i * (w - 0.1)) / (n - 1); cx(x, 0.4, 0, x + 0.1, 0.5, H - 0.1, cor); } cx(0, 0.36, H - 0.1, w, 0.54, H, claro); break; }
      case 'pilar': cx(mx - 0.4, my - 0.4, 0, mx + 0.4, my + 0.4, 0.2, claro); cil(mx, my, 0.2, Math.max(0.4, h - 0.2), 0.28, cor); cx(mx - 0.4, my - 0.4, Math.max(0.4, h - 0.2), mx + 0.4, my + 0.4, Math.max(0.6, h), claro); break;
      case 'cama': { const c0 = Math.max(0.7, Math.min(h, 1.7)); cx(0.04, 0, 0, w - 0.04, 0.14, c0, fundo); cx(0.06, 0.14, 0, w - 0.06, d - 0.04, 0.3, mistura(cor, MADEIRA, 0.4)); cx(0.08, 0.14, 0.3, w - 0.08, d - 0.06, 0.52, BRANCO);
        cx(0.06, Math.min(0.95, d * 0.4), 0.52, w - 0.06, d - 0.05, 0.6, cor); const n = w > 1.5 ? 2 : 1, l = (w - 0.3) / n; for (let i = 0; i < n; i++) cx(0.15 + i * l + 0.04, 0.2, 0.52, 0.15 + (i + 1) * l - 0.04, 0.58, 0.68, [255, 255, 255]); break; }
      case 'sofa': { const e = Math.max(0.75, Math.min(h, 1.4)); cx(0.02, 0.02, 0, w - 0.02, 0.28, e, cor); cx(0.18, 0.28, 0.06, w - 0.18, d - 0.06, 0.48, claro); cx(0.02, 0.28, 0, 0.18, d - 0.06, 0.66, cor); cx(w - 0.18, 0.28, 0, w - 0.02, d - 0.06, 0.66, cor); break; }
      case 'cadeira': { const e = Math.max(0.9, Math.min(h, 3)); for (const [x, y] of [[0.18, 0.18], [w - 0.28, 0.18], [0.18, d - 0.28], [w - 0.28, d - 0.28]]) cx(x, y, 0, x + 0.1, y + 0.1, 0.42, fundo); cx(0.14, 0.14, 0.42, w - 0.14, d - 0.14, 0.54, claro); cx(0.14, 0.14, 0.54, w - 0.14, 0.26, e, cor); break; }
      case 'banqueta': cil(mx, my, 0, Math.max(0.3, Math.min(h, 0.9) - 0.1), 0.1, fundo); cil(mx, my, Math.max(0.3, Math.min(h, 0.9) - 0.1), Math.max(0.4, Math.min(h, 0.9)), 0.3, claro); break;
      case 'espreguicadeira': cx(0.12, 0.05, 0.22, w - 0.12, d - 0.05, 0.36, cor); cx(0.12, 0.05, 0.36, w - 0.12, 0.2, Math.max(0.7, Math.min(h, 1)), claro); cx(0.16, 0.3, 0, 0.26, 0.4, 0.22, fundo); cx(w - 0.26, d - 0.4, 0, w - 0.16, d - 0.3, 0.22, fundo); break;
      case 'mesa': { const t = Math.max(0.45, Math.min(h, (m && m.z > 0.4 && m.z < 1.6 ? m.z : 1), 1.2)), a = 0.1; for (const [x, y] of [[a, a], [w - a - 0.12, a], [a, d - a - 0.12], [w - a - 0.12, d - a - 0.12]]) cx(x, y, 0, x + 0.12, y + 0.12, t - 0.12, fundo); cx(0.04, 0.04, t - 0.12, w - 0.04, d - 0.04, t, claro); break; }
      case 'balcao': case 'pia': case 'fogao': { const t = Math.max(0.6, Math.min(h, 1.25)); cx(0.03, 0.03, 0, w - 0.03, d - 0.05, t - 0.1, cor); cx(0, 0, t - 0.1, w, d, t, claro); portas(0.1, t - 0.18, Math.max(1, Math.round(w)));
        if (forma === 'pia') { cx(mx - 0.28, my - 0.2, t, mx + 0.28, my + 0.24, t + 0.01, AGUA); cx(mx - 0.04, my - 0.34, t, mx + 0.04, my - 0.24, t + 0.28, FERRO); }
        if (forma === 'fogao') for (const x of [0.28, 0.72]) cil(x * w, my, t, t + 0.04, 0.16, ESCURO); break; }
      case 'armario': cx(0.03, 0.03, 0, w - 0.03, d - 0.05, h, cor); portas(0.12, Math.max(0.2, h - 0.12), Math.max(1, Math.round(w * 2) > 3 ? Math.round(w) : 2)); break;
      case 'bau': cx(0.1, 0.16, 0, w - 0.1, d - 0.14, Math.min(h, 0.45), cor); cx(0.08, 0.14, Math.min(h, 0.45), w - 0.08, d - 0.12, Math.max(0.6, Math.min(h, 0.9)), fundo); cx(mx - 0.08, d - 0.12, 0.32, mx + 0.08, d - 0.09, 0.56, LUZ); break;
      case 'vitrine': cx(0.04, 0.04, 0, w - 0.04, d - 0.04, Math.min(0.5, h * 0.5), cor); cx(0.08, 0.08, Math.min(0.5, h * 0.5), w - 0.08, d - 0.08, Math.max(0.8, h), VIDRO, { alfa: 0.6 }); break;
      case 'estante': { cx(0.02, 0.06, 0, w - 0.02, 0.62, h, fundo); const n = Math.max(1, Math.min(6, Math.round(h / 0.65))), p = h / n, tons = [[188, 74, 62], [72, 124, 176], [214, 172, 78], [96, 150, 92], cor];
        for (let i = 0; i < n; i++) { const k = Math.max(2, Math.round(w * 3)); for (let j = 0; j < k; j++) cx(0.1 + (j * (w - 0.2)) / k, 0.62, i * p + 0.08, 0.1 + ((j + 0.86) * (w - 0.2)) / k, 0.64, i * p + p * (0.66 + 0.16 * ((i + j * 2) % 3) / 2), tons[(i * 3 + j * 2) % 5]); } break; }
      case 'tela': { const b = Math.min(0.35, h * 0.3); cx(mx - 0.2, 0.3, 0, mx + 0.2, 0.6, b, ESCURO); cx(0.06, 0.36, b, w - 0.06, 0.5, Math.max(b + 0.4, h), ESCURO); cx(0.13, 0.5, b + 0.07, w - 0.13, 0.52, Math.max(b + 0.33, h - 0.07), [104, 190, 226]); break; }
      case 'lareira': { cx(0, 0.02, 0, w, d - 0.1, h, cor); const t = Math.min(1, h * 0.55), a = Math.min(0.3, w * 0.25); cx(a, d - 0.1, 0.06, w - a, d - 0.07, t, ESCURO); cx(a + 0.08, d - 0.07, 0.06, w - a - 0.08, d - 0.05, t * 0.6, FOGO); cx(a + 0.18, d - 0.05, 0.06, w - a - 0.18, d - 0.03, t * 0.36, LUZ); break; }
      case 'painel': cx(0.1, 0.1, 0, w - 0.1, 0.2, h, cor); cx(0.22, 0.2, h * 0.3, w - 0.22, 0.22, h * 0.85, claro); break;
      case 'vaso': cx(mx - 0.26, 0.08, 0.3, mx + 0.26, 0.3, 1, BRANCO); cil(mx, my + 0.08, 0, 0.46, 0.25, BRANCO); cil(mx, my + 0.08, 0.46, 0.5, 0.17, AGUA); break;
      case 'banheira': { const t = Math.max(0.5, Math.min(h, 0.8)); cx(0.05, 0.08, 0, w - 0.05, d - 0.08, t, claro); cx(0.18, 0.22, t, w - 0.18, d - 0.22, t + 0.01, AGUA, { liso: true }); break; }
      case 'chuveiro': cx(0.04, 0.04, 0, w - 0.04, d - 0.04, 0.12, claro); cx(0.06, 0.06, 0.12, w - 0.06, 0.12, Math.max(1.6, h), VIDRO); cx(mx - 0.04, 0.14, 1, mx + 0.04, 0.2, Math.max(1.5, h - 0.1), FERRO); break;
      case 'luz': if (h < 1.1) { cil(mx, my, 0, Math.max(0.1, h * 0.45), 0.1, fundo); bola(mx, my, h * 0.7, Math.max(0.12, Math.min(0.26, h * 0.35)), LUZ, { brilho: true }); }
        else { cil(mx, my, 0, 0.08, 0.2, fundo); cil(mx, my, 0.08, h - 0.4, 0.05, fundo); bola(mx, my, h - 0.28, 0.24, LUZ, { brilho: true }); } break;
      case 'arvore': { const H = Math.max(1.4, h), r = Math.min(1.5, Math.max(0.5, Math.min(H * 0.26, menor * 0.8))), v = mistura(FOLHA, cor, 0.5); cil(mx, my, 0, Math.max(0.3, H - r * 1.7), 0.07 + 0.03 * H * 0.5, MADEIRA);
        const z = H - r; bola(mx - r * 0.45, my + r * 0.1, z - r * 0.35, r * 0.72, v); bola(mx + r * 0.45, my - r * 0.1, z - r * 0.3, r * 0.7, mistura(v, ESCURO, 0.12)); bola(mx, my, z + r * 0.15, r * 0.8, mistura(v, BRANCO, 0.12)); break; }
      case 'arbusto': { const t = Math.max(0.35, Math.min(h, 1.1)), v = mistura(FOLHA, cor, 0.5); for (let i = 0; i < Math.ceil(w); i++) for (let j = 0; j < Math.ceil(d); j++) bola(Math.min(w, i + 1) - 0.5, Math.min(d, j + 1) - 0.5, t * 0.5, Math.max(0.3, t * 0.52), v); break; }
      case 'planta': { const t = Math.max(0.5, h), v = mistura(FOLHA, cor, 0.35), r = Math.min(0.42, t * 0.32); cil(mx, my, 0, Math.min(0.4, t * 0.4), 0.2, mistura(MADEIRA, cor, 0.4)); bola(mx - 0.1, my + 0.05, Math.min(0.4, t * 0.4) + r * 0.7, r * 0.85, mistura(v, ESCURO, 0.12)); bola(mx + 0.06, my, t - r, r, v); break; }
      case 'flor': { const t = Math.max(0.3, Math.min(h, 0.9)); for (const [x, y, k] of [[0.3, 0.4, 0.8], [0.62, 0.3, 1], [0.5, 0.68, 0.9]]) { cil(x * w, y * d, 0, t * k, 0.025, FOLHA); bola(x * w, y * d, t * k, 0.12, mistura(cor, [255, 150, 190], 0.35)); } break; }
      case 'fonte': cil(mx, my, 0, 0.4, menor * 0.47, claro); cil(mx, my, 0.4, 0.42, menor * 0.39, AGUA); cil(mx, my, 0.42, Math.max(0.8, h - 0.2), 0.12, cor); bola(mx, my, Math.max(0.9, h - 0.15), 0.2, [190, 232, 246]); break;
      case 'cilindro': cil(mx, my, 0, Math.max(0.3, h), menor * 0.38, cor); cil(mx, my, Math.max(0.3, h), Math.max(0.3, h) + 0.02, menor * 0.3, fundo); break;
      case 'estatua': { cx(mx - 0.32, my - 0.32, 0, mx + 0.32, my + 0.32, Math.min(0.4, h * 0.3), claro); const b = Math.min(0.4, h * 0.3), r = Math.min(0.2, h * 0.16); cil(mx, my, b, Math.max(b + 0.2, h - r * 2), 0.2, cor); bola(mx, my, Math.max(b + 0.3, h - r), r, claro); break; }
      case 'guardasol': cil(mx, my, 0, Math.max(1, h - 0.4), 0.04, BRANCO); bola(mx, my, Math.max(1, h - 0.35), Math.max(0.7, menor * 0.6), cor, { achata: 0.42 }); break;
      case 'carro': { const t = Math.max(0.6, Math.min(h, 1.6)), a = Math.min(d, w) * 0.08; if (d >= w) { for (const y of [d * 0.2, d * 0.78]) { cx(w - a - 0.02, y - 0.24, 0, w - a + 0.04, y + 0.24, 0.42, ESCURO); cx(a, y - 0.24, 0, a + 0.1, y + 0.24, 0.3, ESCURO); } cx(a, 0.1, 0.16, w - a - 0.02, d - 0.1, t * 0.58, cor); cx(a + 0.14, d * 0.28, t * 0.58, w - a - 0.16, d * 0.72, t, VIDRO); cx(a + 0.22, d - 0.1, 0.3, w - a - 0.24, d - 0.07, 0.5, LUZ); }
        else { for (const x of [w * 0.2, w * 0.78]) cx(x - 0.24, d - a - 0.02, 0, x + 0.24, d - a + 0.04, 0.42, ESCURO); cx(0.1, a, 0.16, w - 0.1, d - a - 0.02, t * 0.58, cor); cx(w * 0.28, a + 0.14, t * 0.58, w * 0.72, d - a - 0.16, t, VIDRO); cx(w - 0.1, a + 0.22, 0.3, w - 0.07, d - a - 0.24, 0.5, LUZ); } break; }
      case 'miudo': cil(mx, my, 0, Math.max(0.08, Math.min(h, 0.7)), 0.16, cor); break;
      default: { const i = menor <= 1 ? 0.1 : 0.06; if (h > 0.5) { cx(i, i, 0, w - i, d - i, h - 0.08, cor); cx(i, i, h - 0.08, w - i, d - i, h, claro); } else cx(i, i, 0, w - i, d - i, h, cor); }
    }
    return P;
  }

  // ---------- giro: (u,v) do mobi → casas do quarto
  function gira(P, rot, w, d) {
    if (rot === 4) return P;
    const pt = rot === 0 ? (u, v) => [w - u, d - v] : rot === 2 ? (u, v) => [v, w - u] : (u, v) => [d - v, u];
    return P.map((p) => {
      const q = Object.assign({}, p);
      if (p.t === 'cx') { const a = pt(p.x0, p.y0), b = pt(p.x1, p.y1); q.x0 = Math.min(a[0], b[0]); q.x1 = Math.max(a[0], b[0]); q.y0 = Math.min(a[1], b[1]); q.y1 = Math.max(a[1], b[1]); } else { const a = pt(p.x, p.y); q.x = a[0]; q.y = a[1]; }
      return q;
    });
  }
  const caixaDe = (p) => (p.t === 'cx' ? p : p.t === 'cil' ? { x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r, z0: p.z0, z1: p.z1 } : { x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r, z0: p.z - p.r, z1: p.z + p.r });
  const atras = (a, b) => a.x1 <= b.x0 + E || a.y1 <= b.y0 + E || a.z1 <= b.z0 + E;
  function ordena(P) {                                         // poucas peças: escolhe sempre uma que não tape as que faltam
    if (P.length < 2) return P;
    const r = P.map((p) => ({ p, b: caixaDe(p) })), o = [];
    while (r.length) {
      let k = 0; for (let i = 0; i < r.length; i++) { let ok = true; for (let j = 0; j < r.length && ok; j++) if (j !== i && atras(r[j].b, r[i].b) && !atras(r[i].b, r[j].b)) ok = false; if (ok) { k = i; break; } }
      o.push(r[k].p); r.splice(k, 1);
    }
    return o;
  }

  // ---------- peças → polígonos já projetados, separados por casa (guardado por mobi+giro)
  const X = (x, y) => (x - y) * 32, Y = (x, y, z) => (x + y) * 16 - z * 32;
  const prontos = new Map();
  function desenhoDe(c, rot, grupo) {
    const chave = c + '|' + rot + '|' + (grupo || '');
    let r = prontos.get(chave); if (r) return r;
    const m = G.mobi ? G.mobi(c) : null, dirs = (m && m.dirs) || [0, 2, 4, 6];
    let v = ((rot % 8) + 8) % 8; if (v % 2) v -= 1;
    if (v === 0 && !dirs.includes(4)) v = 4; else if (v === 6 && !dirs.includes(2)) v = 2;   // só 2 desenhos: 0 aparece de frente
    const w = Math.max(1, (m && m.w) || 1), d = Math.max(1, (m && m.d) || 1), h = altura(m);
    let forma = GRUPO_FORMA[grupo] || formaDe(c, m);
    if (forma === 'porta' && h < 0.8) forma = 'piso';
    if (grupo === 'parede' && formaDe(c, m) === 'pilar') forma = 'pilar';
    const P = ordena(gira(pecas(forma, w, d, h, corDe(c, m), m), v, w, d)), W = v % 4 === 2 ? d : w, H = v % 4 === 2 ? w : d, casas = new Map();
    const poe = (i, j, q) => { const k = i + ',' + j; let l = casas.get(k); if (!l) casas.set(k, l = { i, j, l: [] }); l.l.push(q); };
    for (const p of P) {
      if (p.t !== 'cx') {
        const i = Math.max(0, Math.min(W - 1, Math.floor(p.x + E))), j = Math.max(0, Math.min(H - 1, Math.floor(p.y + E)));
        if (p.t === 'cil') poe(i, j, { t: 1, x: X(p.x, p.y), a: Y(p.x, p.y, p.z1), b: Y(p.x, p.y, p.z0), r: p.r * 45.25, f: rgb(p.c, ESQ), s: rgb(p.c, DIR), g: rgb(p.c, CLARO) });
        else poe(i, j, { t: 2, x: X(p.x, p.y), y: Y(p.x, p.y, p.z), r: p.r * 36, k: p.achata || 1, f: rgb(p.c, 0.74), g: rgb(p.c, 0.98), s: rgb(p.c, 1.2), brilho: !!p.brilho });
        continue;
      }
      // topo inclinado (telhado): v=0 é a parte alta
      const zt = p.zf === undefined ? null : (x, y) => { const t = v === 4 ? y / H : v === 0 ? 1 - y / H : v === 2 ? x / W : 1 - x / W; return p.z1 + (p.zf - p.z1) * t; };
      const ct = rgb(p.c, p.liso ? 1.06 : CLARO), ce = rgb(p.c, ESQ), cd = rgb(p.c, DIR);
      const i0 = Math.max(0, Math.floor(p.x0 + E)), i1 = Math.min(W, Math.ceil(p.x1 - E)), j0 = Math.max(0, Math.floor(p.y0 + E)), j1 = Math.min(H, Math.ceil(p.y1 - E));
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
        const fx = i === i1 - 1, fy = j === j1 - 1;            // só a borda de fora ganha lado; dentro, estica um fio para não abrir fresta
        const a = Math.max(p.x0, i), b = fx ? p.x1 : i + 1 + 0.02, e = Math.max(p.y0, j), f = fy ? p.y1 : j + 1 + 0.02;
        const A = zt ? zt(a, e) : p.z1, B = zt ? zt(b, e) : p.z1, C = zt ? zt(b, f) : p.z1, D = zt ? zt(a, f) : p.z1, al = p.alfa || 0;
        if (fy && (D > p.z0 + 0.02 || C > p.z0 + 0.02)) poe(i, j, { t: 0, f: ce, al, p: [X(a, f), Y(a, f, D), X(b, f), Y(b, f, C), X(b, f), Y(b, f, p.z0), X(a, f), Y(a, f, p.z0)] });
        if (fx && (B > p.z0 + 0.02 || C > p.z0 + 0.02)) poe(i, j, { t: 0, f: cd, al, p: [X(b, f), Y(b, f, C), X(b, e), Y(b, e, B), X(b, e), Y(b, e, p.z0), X(b, f), Y(b, f, p.z0)] });
        const topo = [X(a, e), Y(a, e, A), X(b, e), Y(b, e, B), X(b, f), Y(b, f, C), X(a, f), Y(a, f, D)];
        let tom = ct; if (zt) tom = rgb(p.c, v === 4 ? 1.1 : v === 2 ? 0.92 : v === 0 ? 0.8 : 1.18);
        poe(i, j, { t: 0, f: tom, al, p: topo });
        if (p.fiadas) { const s = rgb(p.c, 0.7), n = v % 4 === 0; for (const k of [0.5, 0.96]) { const g = n ? [a, e + (f - e) * k, b, e + (f - e) * k] : [a + (b - a) * k, e, a + (b - a) * k, f]; poe(i, j, { t: 3, f: s, p: [X(g[0], g[1]), Y(g[0], g[1], zt(g[0], g[1])), X(g[2], g[3]), Y(g[2], g[3], zt(g[2], g[3]))] }); } }
      }
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of casas.values()) for (const g of q.l) {
      if (g.t === 0 || g.t === 3) for (let k = 0; k < g.p.length; k += 2) { x0 = Math.min(x0, g.p[k]); x1 = Math.max(x1, g.p[k]); y0 = Math.min(y0, g.p[k + 1]); y1 = Math.max(y1, g.p[k + 1]); } else { x0 = Math.min(x0, g.x - g.r); x1 = Math.max(x1, g.x + g.r); y0 = Math.min(y0, (g.t === 1 ? g.a : g.y) - g.r); y1 = Math.max(y1, (g.t === 1 ? g.b : g.y) + g.r); }
    }
    r = { casas: [...casas.values()], W, H, x0, x1, y0, y1, raso: forma === 'piso' || forma === 'tapete' || forma === 'agua' };
    if (prontos.size > 6000) prontos.clear();
    prontos.set(chave, r); return r;
  }

  // ---------- entrada: plano, cópia ou resultado do motor
  function ler(alvo) {
    if (!alvo) return { alt: [], itens: [], porta: null };
    if (alvo.itens && alvo.alt) return { alt: alvo.alt, itens: alvo.itens, porta: alvo.porta };
    const copia = alvo.copia || alvo, g = alvo.grupos || null, room = copia.room || {};
    const alt = String(room.heightmap || '').split(/[\r\n]+/).filter(Boolean).map((l) => [...l].map((ch) => { const v = parseInt(ch, 36); return /x/i.test(ch) || !Number.isFinite(v) ? -1 : v; }));
    const itens = (copia.floor || []).map((f, i) => ({ c: f.classname, x: f.x, y: f.y, z: f.z, rot: f.rot, st: f.state, grupo: g ? g[i] : undefined }));
    return { alt, itens, porta: room.door || null };
  }
  // Rotação apenas da cena, preservando a cópia e o pivô das peças retangulares.
  G.girarVista = function(alvo){
    const {alt,itens,porta}=ler(alvo), h=alt.length;
    return {
      alt:alt[0].map((_,x)=>alt.map(l=>l[x]).reverse()),
      porta:porta?{...porta,x:h-1-porta.y,y:porta.x,dir:((porta.dir||0)+2)%8}:null,
      itens:itens.map(i=>({...i,x:h-i.y-G.pegada(i.c,i.rot)[1],y:i.x,rot:(i.rot+2)%8}))
    };
  };
  const grupoDe = (it) => it.grupo || FORMA_GRUPO[formaDe(it.c, G.mobi ? G.mobi(it.c) : null)] || 'movel';
  const ALTO = () => G.ALT_ANDAR || 4;
  const andarDe = (it, alt) => { const l = alt[it.y], chao = l && l[it.x] > 0 ? l[it.x] : 0; return Math.max(0, Math.floor((Math.max(chao, it.z || 0) + 0.05) / ALTO())); };

  const PISO = [[126, 138, 120], [118, 130, 113]], TERRA = [84, 94, 82];
  function cena(alvo, esconder) {
    const { alt, itens, porta } = ler(alvo), some = new Set(esconder || []), H = alt.length, L = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const cabe = (a, b, c, d) => { if (a < x0) x0 = a; if (b > x1) x1 = b; if (c < y0) y0 = c; if (d > y1) y1 = d; };
    const at = (x, y) => (alt[y] && alt[y][x] !== undefined ? alt[y][x] : -1);
    const escondeAndar = (z) => z >= ALTO() && some.has('andar' + Math.floor((z + 0.05) / ALTO()));
    const nivel = (x, y) => { const h = at(x, y); return h < 0 ? -1 : escondeAndar(h) ? 0 : h; };
    if (!some.has('chao')) for (let y = 0; y < H; y++) for (let x = 0; x < alt[y].length; x++) {
      const h = nivel(x, y); if (h < 0) continue;
      const c = porta && porta.x === x && porta.y === y ? [196, 206, 176] : PISO[(x + y) & 1], g = [];
      const s = nivel(x, y + 1), l = nivel(x + 1, y), bs = s < 0 ? -0.25 : s, bl = l < 0 ? -0.25 : l;
      if (bs < h) g.push({ t: 0, f: rgb(TERRA, 1.05), p: [X(0, 1), Y(0, 1, 0), X(1.02, 1), Y(1.02, 1, 0), X(1.02, 1), Y(1.02, 1, bs - h), X(0, 1), Y(0, 1, bs - h)] });
      if (bl < h) g.push({ t: 0, f: rgb(TERRA, 0.78), p: [X(1, 1), Y(1, 1, 0), X(1, 0), Y(1, 0, 0), X(1, 0), Y(1, 0, bl - h), X(1, 1), Y(1, 1, bl - h)] });
      g.push({ t: 0, f: rgb(c, 1), p: [X(0, 0), 0, X(1.01, 0), Y(1.01, 0, 0), X(1.01, 1.01), Y(1.01, 1.01, 0), X(0, 1.01), Y(0, 1.01, 0)] });
      const ox = X(x, y), oy = Y(x, y, h);
      L.push({ k: x + y, z: -1, o: 0, ox, oy, l: g, a: ox - 32, b: ox + 32, c: oy, d: oy + 32 + (h + 1) * 32 }); cabe(ox - 32, ox + 32, oy, oy + 40);
    }
    let n = 0;
    for (const it of itens) {
      if (!it || !it.c || !Number.isFinite(it.x) || !Number.isFinite(it.y)) continue;
      if (some.size) { if (some.has(grupoDe(it))) continue; const a = andarDe(it, alt); if (a > 0 && some.has('andar' + a) && !(it.grupo === 'telhado' && !some.has('telhado') && at(it.x, it.y) < ALTO())) continue; }
      const q = desenhoDe(it.c, it.rot || 0, it.grupo), z = it.z || 0, ox = X(it.x, it.y), oy = Y(it.x, it.y, z); n++;
      cabe(ox + q.x0, ox + q.x1, oy + q.y0, oy + q.y1); let fim = q.casas[0]; for (const cs of q.casas) if (cs.i + cs.j >= fim.i + fim.j) fim = cs;
      for (const cs of q.casas) L.push({ it, q, cs, fim: cs === fim, k: it.x + it.y + cs.i + cs.j, z: z - (q.raso ? 0.02 : 0), o: n, ox, oy, l: cs.l, a: ox + q.x0, b: ox + q.x1, c: oy + q.y0, d: oy + q.y1 });
    }
    L.sort((p, q) => p.k - q.k || p.z - q.z || p.o - q.o);
    if (x0 > x1) { x0 = y0 = 0; x1 = y1 = 1; }
    return { L, x0, x1, y0, y1, total: n };
  }

  // imagem real do mobi (op.arte = {paint}): quem desenha é o jogo; aqui só se guarda o que ele mandou desenhar
  function retrato(arte, e, s, tx, ty, deId) {
    const it = e.it, id = deId ? deId(it.c) : (G.mobi(it.c) || {}).id; if (!id) return null; let r = null; const W = e.q.W, H = e.q.H, c = (x, y) => [(e.ox + X(x, y)) * s + tx, (e.oy + Y(x, y, 0)) * s + ty];
    const papel = { save() {}, restore() {}, drawImage(img, x, y, w, h) { r = { img, x, y, w, h }; } }; arte.paint(papel, id, it.rot || 0, it.st === undefined ? '0' : it.st, [c(0, 0), c(W, 0), c(W, H), c(0, H)], 32 * s, false); return r;
  }
  function pinta(ctx, C, s, tx, ty, larg, alt, op) {
    const arte = op && op.arte, fotos = arte ? new Map() : null;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(0.6, s);
    const brilhos = []; let cor = '', aberto = false;
    const fecha = () => { if (aberto) { ctx.fill(); aberto = false; } };
    for (const e of C.L) {
      if (e.b * s + tx < 0 || e.a * s + tx > larg || e.d * s + ty < 0 || e.c * s + ty > alt) continue;
      const bx = e.ox * s + tx, by = e.oy * s + ty;
      if (arte && e.it) {
        let f = fotos.get(e.it); if (f === undefined) fotos.set(e.it, f = retrato(arte, e, s, tx, ty, op.id));
        if (f) {
          const plano = e.q.raso && e.q.casas.length > 1; if (!plano && !e.fim) continue; fecha(); ctx.imageSmoothingEnabled = s < 1; ctx.save();
          if (plano) { const i = e.cs.i, j = e.cs.j, b = e.q.W - 1 === i, d = e.q.H - 1 === j, g = 10 * s; ctx.beginPath(); ctx.moveTo(X(i, j) * s + bx, Y(i, j, 0) * s + by - g); ctx.lineTo(X(i + 1, j) * s + bx + 1, Y(i + 1, j, 0) * s + by - g); ctx.lineTo(X(i + 1, j) * s + bx + 1, Y(i + 1, j, 0) * s + by + (b ? g : 1)); ctx.lineTo(X(i + 1, j + 1) * s + bx, Y(i + 1, j + 1, 0) * s + by + (b || d ? g : 1)); ctx.lineTo(X(i, j + 1) * s + bx - 1, Y(i, j + 1, 0) * s + by + (d ? g : 1)); ctx.lineTo(X(i, j + 1) * s + bx - 1, Y(i, j + 1, 0) * s + by - g); ctx.closePath(); ctx.clip(); }
          ctx.drawImage(f.img, f.x, f.y, f.w, f.h); ctx.restore(); continue;
        }
      }
      for (const g of e.l) {
        if (g.t === 0) {
          const p = g.p;
          if (g.al) { fecha(); ctx.globalAlpha = g.al; }
          if (!aberto || g.f !== cor || g.al) { fecha(); cor = g.f; ctx.fillStyle = cor; ctx.beginPath(); aberto = true; }
          ctx.moveTo(p[0] * s + bx, p[1] * s + by); ctx.lineTo(p[2] * s + bx, p[3] * s + by); ctx.lineTo(p[4] * s + bx, p[5] * s + by); ctx.lineTo(p[6] * s + bx, p[7] * s + by); ctx.closePath();
          if (g.al) { fecha(); ctx.globalAlpha = 1; }
          continue;
        }
        fecha();
        if (g.t === 3) { if (s < 0.3) continue; ctx.strokeStyle = g.f; ctx.beginPath(); ctx.moveTo(g.p[0] * s + bx, g.p[1] * s + by); ctx.lineTo(g.p[2] * s + bx, g.p[3] * s + by); ctx.stroke(); continue; }
        const x = g.x * s + bx, r = g.r * s;
        if (g.t === 1) {
          const a = g.a * s + by, b = g.b * s + by, v = r / 2;
          ctx.fillStyle = g.f; ctx.beginPath(); ctx.ellipse(x, b, r, v, 0, 0, Math.PI); ctx.lineTo(x - r, a); ctx.lineTo(x + r, a); ctx.closePath(); ctx.fill();
          if (r > 2) { ctx.fillStyle = g.s; ctx.beginPath(); ctx.ellipse(x, b, r, v, 0, 0, Math.PI * 0.42); ctx.lineTo(x + r * 0.25, a); ctx.lineTo(x + r, a); ctx.closePath(); ctx.fill(); }
          ctx.fillStyle = g.g; ctx.beginPath(); ctx.ellipse(x, a, r, v, 0, 0, 7); ctx.fill();
        } else {
          const y = g.y * s + by, k = g.k;
          ctx.fillStyle = g.f; ctx.beginPath(); ctx.ellipse(x, y, r, r * k, 0, 0, 7); ctx.fill();
          ctx.fillStyle = g.g; ctx.beginPath(); ctx.ellipse(x - r * 0.1, y - r * 0.14 * k, r * 0.84, r * 0.8 * k, 0, 0, 7); ctx.fill();
          if (r > 3) { ctx.fillStyle = g.s; ctx.beginPath(); ctx.ellipse(x - r * 0.24, y - r * 0.34 * k, r * 0.46, r * 0.38 * k, 0, 0, 7); ctx.fill(); }
          if (g.brilho) brilhos.push(x, y, r);
        }
      }
    }
    fecha();
    if (brilhos.length && ctx.createRadialGradient) {          // poucas luzes, halo fraquinho por cima de tudo
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < Math.min(brilhos.length, 180); i += 3) { const [x, y, r] = [brilhos[i], brilhos[i + 1], brilhos[i + 2] * 3.2], g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,214,120,.28)'); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  const guardadas = typeof WeakMap === 'function' ? new WeakMap() : null;   // cena montada por alvo: arrastar e dar zoom só redesenha
  function cenaDe(alvo, esconder) {
    const k = (esconder || []).slice().sort().join();
    const m = guardadas && guardadas.get(alvo); if (m && m.k === k && m.t === G.TEMAS) return m.c;
    const c = cena(alvo, esconder); if (guardadas && alvo) guardadas.set(alvo, { k, c, t: G.TEMAS }); return c;
  }

  G.previa = function (canvas, alvo, op) {
    op = op || {};
    const t0 = Date.now(), dpr = op.dpr || Math.min(3, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    const larg = Math.max(1, op.largura || canvas.clientWidth || canvas.width || 300), alt = Math.max(1, op.altura || canvas.clientHeight || canvas.height || 200);
    const pw = Math.round(larg * dpr), ph = Math.round(alt * dpr);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    const ctx = canvas.getContext('2d'), C = cenaDe(alvo, op.esconder), mg = op.margem === undefined ? 12 : op.margem, lw = C.x1 - C.x0, lh = C.y1 - C.y0;
    const cabe = Math.min((larg - 2 * mg) / lw, (alt - 2 * mg) / lh), escala = op.escala || Math.min(cabe, 2);
    const s = escala * dpr, tx = (larg / 2 + (op.dx || 0)) * dpr - ((C.x0 + C.x1) / 2) * s, ty = (alt / 2 + (op.dy || 0)) * dpr - ((C.y0 + C.y1) / 2) * s;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, pw, ph);
    if (op.fundo) { ctx.fillStyle = op.fundo; ctx.fillRect(0, 0, pw, ph); }
    pinta(ctx, C, s, tx, ty, pw, ph, op);
    return { s, tx, ty, dpr, escala, cabe: Math.min(cabe, 2), limites: { x0: C.x0, x1: C.x1, y0: C.y0, y1: C.y1 }, mobis: C.total, ms: Date.now() - t0 };
  };
  // qual mobi está sob o ponto (em px da tela)? usa a última vista devolvida por G.previa
  G.previa.pega = function (alvo, vista, px, py, esconder) {
    const C = cenaDe(alvo, esconder), x = (px * vista.dpr - vista.tx) / vista.s, y = (py * vista.dpr - vista.ty) / vista.s;
    for (let n = C.L.length; n--;) { const e = C.L[n]; if (x < e.a || x > e.b || y < e.c || y > e.d) continue; const u = x - e.ox, v = y - e.oy;
      for (const g of e.l) { if (g.t === 3) continue; if (g.t) { const cy = g.t === 1 ? (g.a + g.b) / 2 : g.y, ry = g.t === 1 ? Math.abs(g.b - g.a) / 2 + g.r / 2 : g.r; if (Math.abs(u - g.x) <= g.r && Math.abs(v - cy) <= ry) return e.it || { chao: true }; continue; } let d = false; for (let i = 0, j = 6; i < 8; j = i, i += 2) if ((g.p[i + 1] > v) !== (g.p[j + 1] > v) && u < ((g.p[j] - g.p[i]) * (v - g.p[i + 1])) / (g.p[j + 1] - g.p[i + 1]) + g.p[i]) d = !d; if (d) return e.it || { chao: true }; } }
    return null;
  };
  G.previa.ler = ler; G.previa.grupoDe = grupoDe; G.previa.formaDe = (c) => formaDe(c, G.mobi ? G.mobi(c) : null); G.previa.cena = cena;
  G.previa.andares = (alvo) => { const { alt } = ler(alvo); let a = 0; for (const l of alt) for (const h of l) if (h > 0) a = Math.max(a, Math.floor(h / ALTO())); return a + 1; };
  G.previa.grupos = (alvo) => { const s = new Set(); for (const it of ler(alvo).itens) s.add(grupoDe(it)); return [...s]; };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
