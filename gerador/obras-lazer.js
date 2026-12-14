/* Obras de praça e lazer: praça, fonte, parquinho, quadra, feira, coreto, pista de skate, circo, palco de show, piquenique. */
(function (G) {
  'use strict';
  const E = G.Estudio;
  const ARV = ['olympus_c25_olivetree', 'br_c25_cocoatree', 'olympus_c25_olivetree', 'W08_Palmeira_Jurassica', 'olympus_c25_olivetree'];
  const ARB = ['br_c25_arbusto', 'kasja_sghibli_shrub', 'Atlanta_Japandi_Plant_8', 'pink_plants'];
  const BANCO = { f: 4, d: 2, t: 0, e: 6 }; // direção para onde o assento olha: f=+y, d=+x, t=-y, e=-x
  const um = (k, ...l) => l.find((c) => k.tem(c));
  const rim = (p, d) => p.cor || d;

  // cobre o retângulo com blocos 2x2 alternando duas peças; a sobra ímpar vai com peça 1x1
  function manta(k, a, b, um1, x, y, w, d, rot) {
    const w2 = w & ~1, d2 = d & ~1;
    for (let j = 0; j < d2; j += 2) for (let i = 0; i < w2; i += 2) { const c = ((i + j) / 2) % 2 ? b || a : a; if (c) k.poe(c, x + i, y + j, 0, rot == null ? G.mobi(c).dirs[0] : rot, 'piso'); }
    if (um1) { for (let j = 0; j < d; j++) for (let i = (j < d2 ? w2 : 0); i < w; i++) k.poe(um1, x + i, y + j, 0, G.mobi(um1).dirs[0], 'piso'); }
  }
  const pedra = (k) => um(k, 'gravier_blanc', 'br_c25_stonefloor', 'br_c25_ptfloor', 'urban_sidewalk');
  const pedra1 = (k) => um(k, 'ithalo_medieval_piso4', 'tile_neat_01');
  const grama = (k, x, y, w, d, listra) => manta(k, um(k, 'Habblet_green25_24', 'kasja_g2_grass'), listra ? um(k, 'kasja_g2_grass', 'Habblet_pascoa24_71') : null, um(k, 'kasja_sghibli_s_grass'), x, y, w, d);
  const pavimento = (k, x, y, w, d) => manta(k, pedra(k), null, pedra1(k), x, y, w, d);
  const arvore = (k, x, y, z, i) => k.poe(ARV[i % ARV.length], x, y, z, G.mobi(ARV[i % ARV.length]).dirs[0], 'arvore');
  const banco = (k, x, y, lado, z) => { const r = BANCO[lado]; const g = G.pegada('es_bench', G.giro('es_bench', r)); return k.poe('es_bench', x, y, z || 0, r, 'banco') || g; };
  const poste = (k, x, y, z) => k.poe('br_c25_lamppost', x, y, z || 0, 0, 'poste');

  // canteiro rebaixado: borda de bloco (2 de altura) e grama (1), com árvore/arbustos dentro
  function canteiro(k, x, y, w, d, rimc, i, arv) {
    for (let j = 0; j < d; j++) for (let a = 0; a < w; a++) {
      const borda = a === 0 || j === 0 || a === w - 1 || j === d - 1;
      k.poe(k.cor(borda ? rimc : 'verde'), x + a, y + j, 0, 0, 'canteiro'); if (borda) k.poe(k.cor(rimc), x + a, y + j, 1, 0, 'canteiro');
    }
    if (w < 3 || d < 3) return;
    let n = 0;
    for (let j = 1; j < d - 1; j++) for (let a = 1; a < w - 1; a++) {
      if (arv && a === ((w - 1) >> 1) && j === ((d - 1) >> 1)) arvore(k, x + a, y + j, 1, i);
      else { const c = ARB[(n++ + i + a * 3 + j) % ARB.length]; if (k.sorte() < 0.8) k.poe(c, x + a, y + j, 1, G.mobi(c).dirs[0], 'planta'); }
    }
  }
  // moldura de blocos 1 de altura (rim) no perímetro de um retângulo
  function aro(k, c, x, y, w, d, z) { for (let j = 0; j < d; j++) for (let a = 0; a < w; a++) if (a === 0 || j === 0 || a === w - 1 || j === d - 1) k.poe(c, x + a, y + j, z || 0, 0, 'bloco'); }
  // cerca baixa ao longo de x (eixo 'x') ou y, do ponto (x,y) com n casas; usa blocos de moita baixos para não depender da direção do mobi
  function cerca(k, x, y, n, eixo, cor) {
    for (let a = 0; a < n; a++) { const px = eixo === 'x' ? x + a : x, py = eixo === 'x' ? y : y + a; const c = k.cor(cor); if (k.poe('bc_halfcylinder*' + (cor === 'verde' ? 7 : 5), px, py, 0, 0, 'cerca') == null) k.poe(c, px, py, 0, 0, 'cerca'); }
  }

  // ---------- PRAÇA
  E.obra('praca', { nome: 'Praça', genero: 'a', palavras: /\b(pracas?|pracinhas?|largos?|chafariz central)\b/, tam: [24, 18], min: [12, 10], grupo: 'praca',
    opcoes: 'estatua:' + Object.keys(E.ESTATUAS || {}).join('|') + ', cor, fonte:true|false', faz(k, p) {
      const W = k.W, D = k.D; pavimento(k, 0, 0, W, D);
      const bw = Math.max(3, Math.min(6, (W - 8) >> 1)), bd = Math.max(3, Math.min(5, (D - 7) >> 1)), rc = rim(p, 'creme');
      [[0, 0], [W - bw, 0], [0, D - bd], [W - bw, D - bd]].forEach(([x, y], i) => canteiro(k, x, y, bw, bd, rc, i, true));
      const cx = (W - 1) >> 1, cy = (D - 1) >> 1, grande = W >= 16 && D >= 12;
      if (p.estatua && E.ESTATUAS[p.estatua] || p.mobi) {
        const s = grande ? 5 : 3, o = (s - 1) >> 1; let z = 0;
        if (grande) { k.caixa(rc, cx - o, cy - o, 0, s, s, 1); z = 1; }
        k.caixa('cinza', cx - 1, cy - 1, z, 3, 3, 1); k.caixa('cinza', cx, cy, z + 1, 1, 1, 1);
        const c = [E.ESTATUAS[p.estatua], p.mobi && E.resolver && E.resolver(p.mobi), 'hp_angel'].find((c) => c && k.tem(c)); k.poe(c, cx, cy, z + 2, 4, 'estatua');
      } else {
        const bx = cx - 2, by = cy - 2; aro(k, k.cor(rc), bx, by, 5, 5, 0); aro(k, k.cor(rc), bx, by, 5, 5, 1);
        for (let j = 1; j < 4; j++) for (let a = 1; a < 4; a++) k.poe(k.cor('azul claro'), bx + a, by + j, 0, 0, 'agua');
        k.poe('ads_twi_fountn', cx - 1, cy - 1, 1, 0, 'fonte');
      }
      const bz = 0, r = grande ? 4 : 3;
      if (W >= 14) { banco(k, cx - 1, cy - r - 1, 'f', bz); banco(k, cx - 1, cy + r, 't', bz); }
      if (D >= 11) { banco(k, cx - r - 2, cy - 1, 'd', bz); banco(k, cx + r + 1, cy - 1, 'e', bz); }
      for (const [x, y] of [[cx - r - 1, cy - r], [cx + r + 1, cy - r], [cx - r - 1, cy + r + 1], [cx + r + 1, cy + r + 1]]) if (x > bw - 1 || y > bd - 1 && y < D - bd) poste(k, x, y);
      for (let x = bw + 1; x < W - bw - 1; x += 5) if (Math.abs(x - cx) > 3) { poste(k, x, 0); poste(k, x, D - 1); }
    } });

  // ---------- FONTE / CHAFARIZ
  E.obra('fonte', { nome: 'Fonte', genero: 'a', palavras: /\b(fontes?|chafariz(?:es)?|espelhos? d'?agua)\b/, tam: [12, 12], min: [6, 6], grupo: 'praca', opcoes: 'agua:azul|verde, cor', faz(k, p) {
    const W = k.W, D = k.D; pavimento(k, 0, 0, W, D);
    const agua = p.agua === 'verde' && k.tem('Atlanta_Japandi_Water') ? 'Atlanta_Japandi_Water' : um(k, 'Yvess5_Piscine_1', 'Atlanta_Japandi_Water');
    const rc = rim(p, 'branco'), pass = W >= 10 && D >= 10 ? 2 : 1;
    let bw = (W - 2 * pass) & ~1, bd = (D - 2 * pass) & ~1; bw = Math.max(bw, 4); bd = Math.max(bd, 4);
    const bx = (W - bw) >> 1, by = (D - bd) >> 1;
    aro(k, k.cor(rc), bx, by, bw, bd, 0);
    const ix = bx + 1, iy = by + 1, iw = (bw - 2) & ~1, id = (bd - 2) & ~1, mx = ix + ((iw >> 1) & ~1), my = iy + ((id >> 1) & ~1), cen = iw >= 4 && id >= 4;
    for (let j = 0; j < id; j += 2) for (let i = 0; i < iw; i += 2) { if (cen && ix + i === mx && iy + j === my) continue; k.poe(agua, ix + i, iy + j, 0.4, G.mobi(agua).dirs[0], 'agua'); }
    if (cen) { k.caixa('cinza', mx, my, 0, 2, 2, 1); k.poe('ads_twi_fountn', mx, my, 1, 0, 'fonte'); } else k.poe('ads_twi_fountn', ix, iy, 0, 0, 'fonte');
    if (pass >= 2) { for (const [x, y] of [[0, 0], [W - 1, 0], [0, D - 1], [W - 1, D - 1]]) poste(k, x, y); banco(k, (W >> 1) - 1, D - 1, 't'); banco(k, W - 1 - 0, (D >> 1) - 1, 'e'); }
    else for (const [x, y] of [[0, 0], [W - 1, D - 1]]) poste(k, x, y);
  } });

  // ---------- PARQUINHO
  E.obra('parquinho', { nome: 'Parquinho', genero: 'o', palavras: /\b(parquinhos?|playgrounds?|parques? infantis?|parques? de diversoes?|gira-?giras?|escorregadores?)\b/, tam: [16, 12], min: [8, 7], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const W = k.W, D = k.D, S = um(k, 'seaside_c26_sand'), vivo = ['vermelho', 'amarelo', 'azul', 'laranja', 'rosa', 'verde'], cc = (i) => (p.cor && i === 0 ? p.cor : vivo[(i + ((k.sorte() * 3) | 0)) % vivo.length]);
    const x0 = 1, y0 = 1, w = W - 2, d = D - 2; manta(k, S, null, null, x0, y0, w, d, 0);
    // cerca baixa em volta, com entrada na frente
    const ent = (W >> 1) - 1; cerca(k, 0, 0, W, 'x', 'verde'); cerca(k, 0, 1, D - 1, 'y', 'verde'); cerca(k, W - 1, 1, D - 1, 'y', 'verde');
    for (let a = 0; a < W; a++) if (a < ent - 1 || a > ent + 2) cerca(k, a, D - 1, 1, 'x', 'verde');
    // escorregador: torre 2x2 (altura 2), escada de degraus e rampa
    const ex = 2, ey = 2; k.caixa(cc(0), ex, ey, 0, 2, 2, 2);
    k.poe('bc_stairs*' + 11, ex + 2, ey, 0, 2, 'escada'); k.poe('bc_stairs*' + 11, ex + 2, ey + 1, 0, 2, 'escada'); k.poe('bc_stairs*' + 11, ex + 2, ey, 0.5, 2, 'escada');
    k.poe('bc_ramp*' + 5, ex, ey + 2, 1, 4, 'escorrega'); k.poe('bc_ramp*' + 5, ex, ey + 3, 0, 4, 'escorrega'); k.poe('bc_ramp*' + 5, ex + 1, ey + 2, 1, 4, 'escorrega'); k.poe('bc_ramp*' + 5, ex + 1, ey + 3, 0, 4, 'escorrega');
    if (W >= 14 && D >= 10) { // gira-gira
      const gx = W - 6, gy = 2; k.caixa('cinza', gx, gy, 0, 3, 3, 1); const hs = ['hblooza14_horsecarob', 'hblooza14_horsecaroy', 'hblooza14_horsecarop'];
      let n = 0; for (let j = 0; j < 3; j++) for (let a = 0; a < 3; a++) if (a !== 1 || j !== 1) k.poe(hs[n % 3], gx + a, gy + j, 1, n++ % 2 ? 2 : 4, 'cavalinho');
      k.poe('bc_cylinder*14', gx + 1, gy + 1, 1, 0, 'mastro'); k.poe('bc_cylinder*14', gx + 1, gy + 1, 2, 0, 'mastro'); k.caixa('vermelho', gx, gy, 3, 3, 3, 1); k.poe('bc_cone*3', gx + 1, gy + 1, 4, 0, 'topo');
    }
    const ty = D - 5; k.poe('olympics_c16_trampoline', 2, ty, 0, 0, 'trampolim'); if (W >= 12) k.poe('olympics_c16_trampoline', 4, ty + 1, 0, 0, 'trampolim');
    k.caixa('cinza', Math.min(W - 3, 7), ty, 0, 1, 1, 1); k.poe('Habblet_miniferriswheel', Math.min(W - 3, 7), ty, 1, 4, 'brinquedo');
    if (W >= 12 && D >= 9) k.poe('bala_neige', W >= 14 ? 8 : W - 4, 2, 0, 4, 'balanco');
    banco(k, W - 4, D - 3, 'f'); k.poe('Habblet_haaziq_145', 0, 0, 0, 2, 'arvore'); if (W >= 12) arvore(k, W - 1, 0, 0, 0);
  } });

  // ---------- QUADRA (campo de futebol)
  E.obra('quadra', { nome: 'Quadra', genero: 'a', palavras: /\b(quadras?|campos? de futebol|campinhos?|estadios?)\b/, tam: [26, 16], min: [14, 9], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const W = k.W, D = k.D, B = W >= 20 && D >= 13 ? 3 : 0; // arquibancada atrás
    const fx = 1, fy = 1 + (B ? 2 : 0), fw = W - 2, fd = D - 2 - (B ? 2 : 0);
    grama(k, fx, fy, fw, fd, true);
    const br = um(k, 'gracie_24_tile_01', 'tile_neat_01'), li = (x, y) => br && k.poe(br, x, y, 0, G.mobi(br).dirs[0], 'linha');
    for (let a = 0; a < fw; a++) { li(fx + a, fy); li(fx + a, fy + fd - 1); } for (let j = 0; j < fd; j++) { li(fx, fy + j); li(fx + fw - 1, fy + j); }
    const mx = fx + (fw >> 1); for (let j = 0; j < fd; j++) li(mx, fy + j);
    const my = fy + (fd >> 1);
    for (let a = -2; a <= 2; a++) { li(mx + a, my - 2); li(mx + a, my + 2); } for (let j = -1; j <= 1; j++) { li(mx - 2, my + j); li(mx + 2, my + j); }
    // traves nos dois lados (fundo à esquerda e à direita)
    const gcy = fy + (fd >> 1) - 1; k.poe('fball_goal_b', fx - 0, gcy, 0, 2, 'trave'); k.poe('fball_goal_b', fx + fw - 1, gcy, 0, 6, 'trave');
    if (B) { for (let a = 0; a + 4 <= fw - 2; a += 4) k.poe('fball_audbench', 2 + a, 1, 0, 4, 'arquibancada'); }
    else { banco(k, 2, 0, 'f'); banco(k, W - 4, 0, 'f'); }
    for (const x of [0, W - 1]) { poste(k, x, B ? 3 : 0); poste(k, x, D - 1); }
    arvore(k, 0, D - 1, 0, 0); arvore(k, W - 1, D - 1, 0, 1);
  } });

  // ---------- FEIRA
  const BARRACAS = ['br_c25_fruitstore', 'br_c25_quiosque', 'hblooza_popcorn', 'hblooza_icecream', 'sheji_stall', 'xmas_c17_chestnutstall', 'br_c25_quiosque', 'hblooza_icecream'];
  E.obra('feira', { nome: 'Feira', genero: 'a', palavras: /\b(feiras?|feirinhas?|mercados? de rua|barracas?(?! de praia))\b/, tam: [24, 10], min: [10, 7], grupo: 'rua', opcoes: 'semente', faz(k, p) {
    const W = k.W, D = k.D; pavimento(k, 0, 0, W, D);
    let a = 1, i = (k.sorte() * BARRACAS.length) | 0; const fila = [];
    while (a < W - 1) { const c = BARRACAS[i++ % BARRACAS.length]; if (!k.tem(c)) continue; const r = G.giro(c, 4), g = G.pegada(c, r); if (a + g[0] > W - 1) break; k.poe(c, a, 1, 0, r, 'barraca'); fila.push([a, g[0]]); a += g[0] + 1 + (g[0] === 1 ? 1 : 0); }
    if (D >= 8) { const b = BARRACAS[(i + 2) % BARRACAS.length]; for (let y = 4; y + 2 <= D - 3; y += 3) { const r = G.giro(b, 2); k.poe(b, W - 3, y, 0, r, 'barraca'); } }
    if (W >= 14) for (let x = 2; x + 2 <= W - 5; x += 4) k.poe('Habblet_circus_115', x, 3, 0, 4, 'luzes');
    for (let x = 3; x < W - 3; x += 6) { poste(k, x, D - 1); } banco(k, 2, D - 1, 't'); banco(k, W - 6, D - 1, 't');
    for (const c of ['ranch_c26_basket_tomatoes', 'mushroom_basket']) if (k.tem(c)) k.poe(c, 1 + ((k.sorte() * (W - 4)) | 0), 3, 0, 0, 'cesto');
    arvore(k, 0, D - 1, 0, 0); arvore(k, W - 1, D - 1, 0, 1);
  } });

  // ---------- CORETO
  E.obra('coreto', { nome: 'Coreto', genero: 'o', palavras: /\b(coretos?|gazebos?|pergolas? de praca)\b/, tam: [9, 9], min: [7, 7], grupo: 'praca', opcoes: 'forma:redondo|quadrado, cor', faz(k, p) {
    const W = k.W, D = k.D, redondo = p.forma !== 'quadrado' && !/quadr/.test(p.forma || ''), CO = um(k, 'olympus_c25_pillar', 'Habblet_haaziq_146', 'Habblet_natal26_05'), TE = um(k, 'br_c25_telhabaixa', 'nify_toit_noir_chalet');
    pavimento(k, 0, 0, W, D); const px = 1, py = 1, w = W - 2, d = D - 3, rc = rim(p, 'branco'); // sobra a frente para circular
    const dentro = (x, y) => { if (!redondo) return true; const dx = x - (w - 1) / 2, dy = y - (d - 1) / 2; return dx * dx / ((w / 2) ** 2) + dy * dy / ((d / 2) ** 2) <= 1.05; };
    for (let j = 0; j < d; j++) for (let a = 0; a < w; a++) if (dentro(a, j)) k.poe(k.cor(a === 0 || j === 0 || a === w - 1 || j === d - 1 || !dentro(a - 1, j) || !dentro(a + 1, j) || !dentro(a, j - 1) || !dentro(a, j + 1) ? rc : 'creme'), px + a, py + j, 0, 0, 'palco');
    const cx = px + ((w - 1) >> 1);
    k.poe('bc_stairs*' + 14, cx, py + d, 0, 4, 'escada'); k.poe('bc_stairs*' + 14, cx - 1, py + d, 0, 4, 'escada');
    // colunas no contorno da plataforma, em cima do bloco (z=1)
    const pts = [], H = 3; for (let j = 0; j < d; j += d - 1) for (let a = 0; a < w; a += (w - 1) / 2) pts.push([Math.round(a), j]); pts.push([0, (d - 1) >> 1], [w - 1, (d - 1) >> 1]);
    const seen = new Set(); for (const [a, j] of pts) { let aa = a, jj = j; if (!dentro(aa, jj)) { aa = a === 0 ? 1 : a === w - 1 ? a - 1 : a; jj = j === 0 ? 1 : j === d - 1 ? j - 1 : j; } const key = aa + ',' + jj; if (seen.has(key)) continue; seen.add(key); k.coluna(CO, px + aa, py + jj, 1, H); }
    // telhado de telha em degraus, do beiral para o centro, saindo 1 casa além da plataforma quando couber
    // telhado de duas águas com beirada reta, uma casa maior que a plataforma, e a empena da direita fechada
    const rz = 1 + H; k.telhado(TE, 0, 0, rz, W, d + 2, 'duas', 0.5); for (let j = 1; j <= d; j++) for (let q = 0; q + 0.4 < Math.min(j, d + 1 - j) * 0.5; q++) k.poe(k.cor(rc), px + w - 1, j, rz + Math.min(q, Math.min(j, d + 1 - j) * 0.5 - 1), 0, 'palco');
    for (const [x, y] of [[0, D - 1], [W - 1, D - 1]]) poste(k, x, y);
  } });

  // ---------- PISTA DE SKATE
  E.obra('skate', { nome: 'Pista de skate', genero: 'a', palavras: /\b(pistas? de skate|skate ?parks?|skates?|half ?pipes?)\b/, tam: [20, 12], min: [12, 8], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const W = k.W, D = k.D, concreto = um(k, 'suelo_concreto', 'Habblet_RO_21'); manta(k, concreto, null, um(k, 'ithalo_medieval_piso4'), 0, 0, W, D);
    const c1 = p.cor || 'azul', c2 = 'amarelo';
    // quarter pipes (rampa curva) no fundo, curva virada para a frente
    const qp = Math.max(2, (W - 4) / 3 | 0); for (let a = 0; a < Math.min(W - 2, qp * 3); a++) if (a % (qp + 1) < qp) k.poe('bc_curvedramp*' + 11, 1 + a, 0, 0, 4, 'rampa');
    // funbox central: caixa baixa de blocos com rampas de cunha nos quatro lados
    const bw = Math.min(5, W - 8), bd = Math.min(3, D - 6), bx = (W - bw) >> 1, by = (D - bd) >> 1 + 0;
    if (bw >= 3 && bd >= 2) {
      k.caixa('cinza', bx, by, 0, bw, bd, 1); for (let j = 0; j < bd; j++) { k.poe('bc_wedge*' + 11, bx - 1, by + j, 0, 6, 'rampa'); k.poe('bc_wedge*' + 11, bx + bw, by + j, 0, 2, 'rampa'); }
      for (let a = 0; a < bw; a++) k.poe('bc_wedge*' + 3, bx + a, by + bd, 0, 4, 'rampa');
      k.caixa(c2, bx + 1, by, 1, Math.max(1, bw - 2), 1, 1);
    }
    // degrau/escada e corrimão de bloco fino
    k.poe('bc_stairs*' + 5, 1, D - 4, 0, 2, 'degrau'); k.poe('bc_stairs*' + 5, 2, D - 4, 0, 2, 'degrau'); for (let a = 0; a < 3; a++) k.poe('bc_cylinder*14', W - 6 + a, D - 4, 0, 0, 'corrimao');
    for (let a = 0; a < Math.min(5, W - 4); a++) k.poe('bc_halfcylinder*' + 14, 3 + a, D - 2, 0, 0, 'borda');
    banco(k, W - 4, D - 2, 'f'); for (const [x, y] of [[0, 3], [W - 1, 3]]) poste(k, x, y); k.poe('bc_block_1*' + 13, W - 1, D - 1, 0, 0, 'bloco');
  } });

  // ---------- CIRCO (tenda fechada)
  E.obra('circo', { nome: 'Circo', genero: 'o', palavras: /\b(circos?|tendas? de circo|lonas? de circo|picadeiros?)\b/, tam: [14, 14], min: [10, 10], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const W = k.W, D = k.D, fr = 3, w = W - 2 + ((W - 2) % 2 ? 0 : 0), d = D - fr - 1, x0 = 1, y0 = 1, A = p.cor || 'vermelho', B = 'branco', H = 3;
    const listra = (a, j) => ((j === 0 || j === d - 1 ? a : j) % 2 ? B : A);
    const ec = (w >> 1) - 1;
    // paredes: contorno completo, com a porta tapada por cortina
    for (let k2 = 0; k2 < H; k2++) for (let j = 0; j < d; j++) for (let a = 0; a < w; a++) { if (!(a === 0 || j === 0 || a === w - 1 || j === d - 1)) continue; const porta = j === d - 1 && (a === ec || a === ec + 1) && k2 < 2; k.poe(k.cor(porta ? 'roxo' : listra(a, j)), x0 + a, y0 + j, k2, 0, 'lona'); }
    // lona cônica em anéis estreitando; só os anéis visíveis, o último fecha o centro
    let s = 0, z = H; const cxm = (w - 1) / 2, cym = (d - 1) / 2;
    while (s * 2 < Math.min(w, d)) {
      const ww = w - 2 * s, dd = d - 2 * s;
      for (let j = 0; j < dd; j++) for (let a = 0; a < ww; a++) { if (!(a === 0 || j === 0 || a === ww - 1 || j === dd - 1 || ww <= 2 || dd <= 2)) continue; const gx = a + s, gy = j + s; k.poe(k.cor(s % 2 ? B : A), x0 + gx, y0 + gy, z, 0, 'lona'); }
      s++; z++; if (Math.min(ww, dd) <= 2) break;
    }
    k.poe('bc_cone*' + 3, x0 + (w >> 1), y0 + (d >> 1), z, 0, 'topo');
    // frente: arco de balões, bilheteria, luzes, postes
    k.poe('Habblet_circus_13', x0 + ec, y0 + d, 0, 4, 'arco'); k.poe('br_c25_quiosque', 1, y0 + d + 1, 0, 4, 'bilheteria'); k.poe('hblooza_popcorn', W - 3, y0 + d + 1, 0, 4, 'barraca');
    poste(k, 0, D - 1); poste(k, W - 1, D - 1); k.poe('Habblet_circus_115', x0 + ec + 2, y0 + d, 0, 4, 'luzes');
  } });

  // ---------- PALCO DE SHOW
  E.obra('show', { nome: 'Palco de show', genero: 'o', palavras: /\b(palcos?|shows?|festivais?|concertos?|arena de show)\b/, tam: [24, 16], min: [14, 10], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const W = k.W, D = k.D, pd = Math.max(4, Math.min(6, D >> 1)), pw = W - 2, cor = p.cor || 'preto', TV = um(k, 'Habblet_HN_14');
    manta(k, um(k, 'suelo_concreto', 'Habblet_RO_21'), null, um(k, 'ithalo_medieval_piso4'), 0, 0, W, D);
    k.caixa(cor, 1, 0, 0, pw, pd, 1); // palco elevado
    for (let a = 0; a < pw; a += 2) k.poe('bc_block_1*' + 13, 1 + a, pd - 0, 0, 0, 'degrau'); // frente baixa
    if (TV && pw >= 9) k.poe(TV, (W - 7) >> 1, 0, 1, 4, 'telao');
    const tx = [1, W - 2]; for (const x of tx) { for (let z = 1; z < 7; z++) k.poe('bc_block_1*' + 14, x, 0, z, 0, 'torre'); k.poe('circus_c24_spotlight', x, 1, 1, 0, 'foco'); k.caixa('cinza', x, 0, 7, 1, 1, 1); }
    for (let a = 1; a < W - 1; a++) if (a % 2) k.poe('bc_block_1*14', a, 0, 7, 0, 'trelica');
    for (const [x, z] of [[3, 1], [W - 4, 1]]) { k.poe('TeAmoRockDoido_Caixa', x, 1, z, 4, 'caixa-som'); k.poe('TeAmoRockDoido_Caixa', x, 1, z + 1, 4, 'caixa-som'); }
    for (let a = 5; a < W - 5; a += 3) k.poe('circus_c24_spotlight', a, pd - 1, 1, 0, 'foco'); k.poe('Habblet_HN_04', 3, pd - 1, 1, 4, 'led'); k.poe('Habblet_HN_04', W - 4, pd - 1, 1, 4, 'led');
    // plateia: corredor e postes nos lados da pista
    for (const x of [0, W - 1]) for (let y = pd + 3; y < D; y += 5) poste(k, x, y);
    for (let x = 2; x < W - 2; x += 5) banco(k, x, D - 1, 't');
  } });

  // ---------- PIQUENIQUE
  E.obra('piquenique', { nome: 'Piquenique', genero: 'o', palavras: /\b(piqueniques?|pic-?nics?|gramados? de lazer|areas? de descanso)\b/, tam: [14, 10], min: [8, 6], grupo: 'lazer', opcoes: 'semente', faz(k, p) {
    const W = k.W, D = k.D; grama(k, 0, 0, W, D, true);
    arvore(k, 1, 1, 0, 0); arvore(k, W - 2, 1, 0, 2); if (W >= 12) arvore(k, (W >> 1), 0, 0, 4);
    const toalhas = ['babyboo_23_rug_01', 'falque_ete9', 'belmondfolasade_rug1']; let x = 2;
    for (let i = 0; i < 3 && x < W - 3; i++) { const c = toalhas[(i + ((k.sorte() * 3) | 0)) % 3]; if (!k.tem(c)) continue; const g = G.pegada(c, G.mobi(c).dirs[0]); if (x + g[0] > W - 1) break; const y = 3 + (i % 2); if (y + g[1] > D) continue; k.poe(c, x, y, 0, G.mobi(c).dirs[0], 'toalha'); const cs = ['mushroom_basket', 'ranch_c26_basket_tomatoes', 'Habblet_natal26_03']; k.poe(cs[i % 3], x + (g[0] >> 1), y + (g[1] >> 1), 0.1, 4, 'cesta'); x += g[0] + 1; }
    k.poe('hbt_summerbuoy', W - 3, D - 2, 0, 4, 'bola'); k.poe('Hellsinore_Esportes_05', 1, D - 2, 0, 4, 'bola'); banco(k, W - 6, D - 1, 't'); poste(k, W - 1, D - 1);
  } });

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
