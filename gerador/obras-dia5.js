/* Lugares da cidade: prefeitura com torre de relógio, clube com toboágua e prédio em obras com grua.
   Prefeitura e sede do clube são fechadas e com telhado; a obra fica aberta nos andares de cima, atrás do tapume. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, lim = (v, a, b) => Math.max(a, Math.min(b, v)), PORTA = 'br_c25_portabrasileira', JANELA = 'Habblet_MR_06', VIDRO = 'azul claro', TELHA = 'br_c25_telhabaixa', CAL = 'gracie_24_tile_01';
  const outra = (c, a, b) => (c === a ? b : a);
  const acha = (k, l) => l.find((c) => k.tem(c));
  const bloco = (k) => (c, x, y, z) => k.poe(k.cor(c), x, y, z, 0, 'bloco');
  const piso = (k, c, x, y, w, d) => { if (k.tem(c)) for (let j = y; j < y + d; j += 2) for (let i = x; i < x + w; i += 2) k.chao(c, Math.min(i, x + w - 2), Math.min(j, y + d - 2), 2, 2); };
  // caixa só com as paredes que a câmera vê (o telhado cobre o resto)
  const casca = (v, x, y, z, w, d, h, f) => { for (let a = 0; a < h; a++) { for (let i = 0; i < w; i++) v.set(x + i, y + d - 1, z + a, f(i, d - 1, a)); for (let j = 0; j < d - 1; j++) v.set(x + w - 1, y + j, z + a, f(w - 1, j, a)); } };
  // telhado de quatro águas; pula(x,y) deixa um vão (torre atravessando)
  const quatro = (k, x, y, z, w, d, pula) => { for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { if (pula && pula(x + i, y + j)) continue; const l = [[d - 1 - j, 4], [w - 1 - i, 2], [i, 6], [j, 0]], m = Math.min(...l.map((q) => q[0])), vis = Math.min(l[0][0], l[1][0]); if (vis > m + 1) continue; /* água de trás: a câmera não vê */ if (l[0][0] === l[1][0] && m) k.poe(k.cor('marrom'), x + i, y + j, z + m * 0.5 - 0.9, 0, 'telhado'); k.poe(TELHA, x + i, y + j, z + m * 0.5, l.find((q) => q[0] === m)[1], 'telhado'); } };

  // ---------------- prefeitura: dois andares, pórtico com frontão, torre central com relógio e bandeiras
  const RELOGIO = ['CCCCCCC', 'CCAAACC', 'CAWPWAC', 'AWWPWWA', 'AWWPPWA', 'AWWWWWA', 'CAWWWAC', 'CCAAACC'];
  E.obra('prefeitura', { nome: 'Prefeitura', genero: 'a', palavras: /\b(prefeituras?|camaras? municipa(?:l|is)|forum|foruns)\b/, tam: [24, 15], min: [21, 14], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), B = bloco(k), w = Math.min(k.W % 2 ? k.W : k.W - 1, 27), cx = w >> 1, d = lim(k.D - 7, 7, 9), b = 2, H = 8, T = b + H, f = d + 2, cor = p.cor || 'branco', cl = outra(cor, 'creme', 'branco');
    // base, corpo com pilastras e cinta entre os andares
    const pil = (m) => m % 4 === 0;
    casca(v, 0, 0, 0, w, d, T, (i, j, a) => { const m = j === d - 1 ? Math.min(i, w - 1 - i) : d - 1 - j; return a < b ? 'cinza' : a === T - 1 || a === b + 4 || pil(m) ? cl : cor; });
    // varanda do pórtico e escadaria
    const r = 5; v.box(cx - r, d, 0, 2 * r + 1, 3, b, (i, j, a) => (a === b - 1 ? cor : 'cinza')); for (let a = 0; a < b; a++) v.box(cx - r + 1, f + 1, a, 2 * r - 1, b - a, 1, 'branco');
    v.box(cx - r, f, T - 1, 2 * r + 1, 1, 1, cl); v.box(cx + r, d, T - 1, 1, 2, 1, cl);
    // torre: fuste, caixa do relógio com as duas faces à vista e cornija
    const q = 3, ty = d - 1 - 2 * q, z1 = T + 3, z2 = z1 + 8;
    casca(v, cx - q, ty, T, 7, 7, z2 - T, (i, j, a) => { const z = a + T, m = j === 6 ? i : 6 - j; if (z < z1) return z === z1 - 1 || m === 0 || m === 6 ? cl : cor; const c = RELOGIO[z2 - 1 - z][m]; return c === 'A' ? 'amarelo' : c === 'W' ? 'branco' : c === 'C' ? (cor === 'branco' ? cl : cor) : 'preto'; });
    casca(v, cx - q - 1, Math.max(0, ty - 1), z2, 9, d - Math.max(0, ty - 1) + 1, 1, () => cl);
    v.flush();
    // telhas: corpo, frontão do pórtico e chapéu da torre
    const naTorre = (x, y) => x >= cx - q && x <= cx + q && y >= ty && y < d; for (let y = 0; y <= d; y++) { const e = Math.min(y, d - y) * 0.5; for (let x = 0; x < w; x++) if (!naTorre(x, y) && !(y >= d - 1 && Math.abs(x - cx) < r)) k.poe(TELHA, x, y, T + e, 4, 'telhado'); for (let z = T + e - 1; z > T - 1; z--) B(cl, w - 1, y, z); }
    for (let i = -r; i <= r; i++) { const e = (r - Math.abs(i)) * 0.5; for (let y = d; y <= f; y++) k.poe(TELHA, cx + i, y, T + e, i < 0 ? 6 : 2, 'telhado'); for (let z = T + e - 1; z > T - 1; z--) B(cl, cx + i, f, z); }
    const y0 = Math.max(0, ty - 1); quatro(k, cx - q - 1, y0, z2 + 1, 9, d - y0 + 1);
    const py = y0 + ((d - y0) >> 1), zt = z2 + 3.2; for (let a = 0; a < 6; a++) k.poe('bc_cylinder*' + (a ? 14 : 2), cx, py, zt + a, 0, 'mastro');
    const BR = ['VVVVV', 'VAZAV', 'VVVVV'], pano = (x, y, z, des, c) => des.forEach((l, n) => [...l].forEach((o, i) => B(c[o], x + i, y, z + des.length - 1 - n)));
    pano(cx + 1, py, zt + 3, BR, { V: 'verde', A: 'amarelo', Z: 'azul' });
    // colunas redondas, portas e janelas
    const N = { creme: 1, branco: 14 }[cl]; for (const i of [-r, -2, 2, r]) for (let a = 0; a < H - 1; a++) if (a === 0 || a === H - 2) B(cl, cx + i, f, b + a); else k.poe('bc_cylinder*' + N, cx + i, f, b + a, 0, 'coluna');
    for (const i of [-1, 1]) k.poe(PORTA, cx + i, d, b, 4, 'porta');
    for (const z of [b + 1, b + 5]) { for (let m = 1; m + 1 < cx - r + 1; m += 4) { k.poe(JANELA, m, d, z, 4, 'janela'); k.poe(JANELA, w - 3 - m, d, z, 4, 'janela'); } for (let m = 2; m < d; m += 4) if (w < k.W && d - 1 - m >= 0) k.poe(JANELA, w, d - 1 - m, z, 2, 'janela'); }
    // calçada, mastros com bandeiras, bancos e arbustos
    piso(k, 'suelo_concreto', 0, d, w, k.D - d);
    const my = Math.min(k.D - 2, f + 1); [[0, BR], [w - 5, ['ZZZZ', 'BAAB', 'ZZZZ']]].forEach(([x, des]) => { for (let a = 0; a < 10; a++) k.poe('bc_cylinder*' + (a === 9 ? 2 : 14), x, my, a, 0, 'mastro'); pano(x + 1, my, 6, des, { V: 'verde', A: 'amarelo', Z: 'azul', B: 'branco' }); });
    for (const x of [2, 4, w - 3, w - 1]) k.poe('br_c25_arbusto', x, d, 0.1, 4, 'planta'); for (const x of [2, w - 4]) k.poe('es_bench', x, k.D - 1, 0.1, 4, 'rua');
  } });

  // ---------------- clube: toboágua em S saindo da torre e caindo na piscina, sede de telha e área de sol
  E.obra('clube', { nome: 'Clube com toboágua', genero: 'o', palavras: /\b(clubes?|parques? aquaticos?|toboag(?:ua|uas)s?|aquaparks?)\b/, tam: [26, 20], min: [24, 19], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), B = bloco(k), W = k.W, D = k.D, cor = p.cor || 'amarelo', c2 = outra(cor, 'vermelho', 'azul'), Z = 11;
    // sede
    const w = Math.min(9, W - 17), d = 6; casca(v, 0, 0, 0, w, d, 5, (i, j, a) => (a === 0 ? 'cinza' : a === 4 ? c2 : 'branco'));
    // torre do toboágua: fuste listrado com porta, mirante coberto
    const tx = W - 5; casca(v, tx, 0, 0, 4, 4, Z, (i, j, a) => (a % 4 === 3 ? c2 : 'branco')); v.box(tx, 0, Z - 1, 4, 4, 1, c2); for (const [a, b] of [[0, 0], [3, 0], [0, 3], [3, 3]]) v.box(tx + a, b, Z, 1, 1, 4, 'branco'); for (let i = 1; i < 3; i++) { v.set(tx + i, 3, Z, cor); v.set(tx + 3, i, Z, cor); }
    v.flush(); k.telhado(TELHA, tx - 1, 0, Z + 4, 6, 5, 'duas', 0.5); k.poe(PORTA, tx + 1, 4, 0, 4, 'porta');
    k.telhado(TELHA, 0, 0, 5, w, d + 1, 'duas', 0.5); for (let y = 1; y < d; y++) { const e = Math.min(y, d - y) * 0.5; for (let z = 4 + e; z > 4; z--) B('branco', w - 1, y, z); }
    k.poe(PORTA, w >> 1, d, 0, 4, 'porta'); for (const x of [1, w - 3]) k.poe(JANELA, x, d, 1, 4, 'janela'); k.poe(JANELA, w, 2, 1, 2, 'janela');
    // piscina com borda branca
    const px = 2, pw = W - 10 - px + 1, py = 10, pd = D - 14; piso(k, 'suelo_concreto', 0, 0, W, py - 1); piso(k, 'suelo_concreto', px + pw + 1, py - 1, W - px - pw - 1, pd + 2); for (let j = py - 1; j < py + pd + 1; j++) k.poe(CAL, 0, j, 0.05, 2, 'linha'); piso(k, 'seaside_c26_sand', 0, D - 3, W, 3); for (let j = -1; j <= pd; j++) for (let i = -1; i <= pw; i++) if (i < 0 || j < 0 || i === pw || j === pd) k.poe(CAL, px + i, py + j, 0.2, 2, 'linha'); for (let j = 0; j < pd; j += 2) for (let i = 0; i < pw; i += 2) k.poe('hp_bluewater', px + Math.min(i, pw - 2), py + Math.min(j, pd - 2), 0.1, 2, 'agua');
    // calha: caminho em S amostrado; cada casa pega o ponto mais perto
    const xa = w + 1, xb = W - 4, fim = W - 11, P = [], cel = new Map();
    const vai = (x, y) => { const u = P[P.length - 1]; let [a, b] = u; while (a !== x || b !== y) { a += Math.sign(x - a); b += Math.sign(y - b); P.push([a, b]); } };
    P.push([tx - 1, 1]); vai(xa + 1, 1); vai(xa, 2); vai(xa, 6); vai(xa + 1, 7); vai(xb - 1, 7); vai(xb, 8); vai(xb, 12); vai(xb - 1, 13); vai(fim, 13);
    // calha de duas casas de água com parede de uma casa; desce de meio em meio bloco
    const alt = (n) => Math.round((Z - 0.5 - (Z - 1.5) * (n / (P.length - 1))) * 2) / 2, CORES = [cor, c2, outra(cor, 'verde', 'laranja')];
    for (let y = 0; y < 17; y++) for (let x = w; x < W; x++) { let m = 9, n = 0; P.forEach((o, i) => { const e = Math.max(o[0] - x, x - o[0] - 1, o[1] - y, y - o[1] - 1, 0) + 0.01 * Math.hypot(o[0] + 0.5 - x, o[1] + 0.5 - y); if (e < m) { m = e; n = i; } }); if (m < 1.5 && (P[n][1] < 10 || x >= fim) && !(x >= tx && y < 4)) cel.set(x + ',' + y, [x, y, m < 0.5, alt(n), P[n][1] < 5 ? 0 : P[n][1] < 10 ? 1 : 2]); }
    for (const [x, y, agua, h, n] of cel.values()) { if (agua) B('azul', x, y, Math.max(0.2, h - 1)); else { B(CORES[n], x, y, h); if (h >= 1) B(CORES[n], x, y, h - 1); } }
    for (const [a, b] of [[xa, 5], [xa + 5, 8], [xb - 2, 8], [xb + 1, 11]]) { const c = cel.get(a + ',' + b); if (c) for (let z = 0; z < c[3] - 1; z++) k.poe('bc_cylinder*14', a, b, Math.min(z, c[3] - 2), 0, 'coluna'); }
    // área de sol, salva-vidas e boias
    for (let x = 1, n = 0; x + 3 < W - 1; x += 6, n++) { k.poe('Transat_Recep', x, D - 3, 0.1, 4, 'rua'); k.poe('Transat_Recep', x + 2, D - 3, 0.1, 4, 'rua'); k.poe('hbt_summerparasol', x + 1, D - 3, 0.1, 4, 'rua'); }
    for (const [x, y] of [[w + 5, 4], [W - 1, D - 1], [0, 8]]) k.poe('Habblet_haaziq_145', x, y, 0.1, 4, 'planta'); k.poe('wibbocustom_3360', 0, py + 2, 0.1, 4, 'rua'); k.poe('cstm_j21_ladder', px + 3, py + pd - 1, 0.2, 4, 'rua'); for (const [x, y] of [[5, 11], [9, 13]]) k.poe('seasidehabblet_37', x, y, 0.2, 4, 'rua');
  } });

  // ---------------- prédio em obras: lajes e colunas, tijolo subindo, andaime, grua e tapume
  const TIJOLO = 'FT_city_oosoo_celine_mbrique';
  E.obra('construcao', { nome: 'Prédio em obras', genero: 'o', palavras: /\b(canteiros? de obras?|(?:predios?|edificios?) em (?:obras?|construcao)|(?<!\bem )obras?(?! de arte|[- ]primas?)|guindastes?|gruas?)\b/, tam: [20, 18], min: [18, 17], grupo: 'servico', opcoes: 'cor, andares', faz(k, p) {
    const v = Vox(k), B = bloco(k), W = k.W, D = k.D, n = lim(p.andares || 4, 2, 7), nx = Math.min(4, Math.floor((W - 10) / 3)), ny = Math.min(3, Math.floor((D - 11) / 3)), w = 3 * nx + 1, d = 3 * ny + 1, x0 = 2, y0 = 2, cor = p.cor || 'amarelo', A = 5, T = n * A;
    piso(k, 'nature18_spar_terre', 0, y0 + d - 1, W, D - y0 - d + 1); piso(k, 'nature18_spar_terre', x0 + w - 1, 0, W - x0 - w + 1, y0 + d - 1);
    // lajes e colunas
    for (let f = 0; f < n; f++) { const z = f * A; const fechado = f < n - 2; for (let i = 0; i < w; i += 3) for (let j = 0; j < d; j += 3) if (!fechado || i === w - 1 || j === d - 1) v.box(x0 + i, y0 + j, z, 1, 1, 4, 'branco'); if (f < n - 3) casca(v, x0, y0, z + 4, w, d, 1, () => 'cinza'); else v.box(x0, y0, z + 4, w, d, 1, 'cinza'); }
    for (let i = 0; i < w; i += 3) for (let j = 0; j < d; j += 3) v.box(x0 + i, y0 + j, T, 1, 1, j ? 1 : 3, 'branco');
    // tijolo: andares de baixo prontos com janela, o penúltimo pela metade, o último aberto
    const fy = y0 + d - 1, fx = x0 + w - 1; for (let f = 0; f < n - 1; f++) { const z = f * A; for (let i = 0; i < nx; i++) if (f < n - 2 || i === 0) { k.poe(TIJOLO, x0 + 1 + 3 * i, fy, z, 2, 'parede'); if (f < n - 2 && f) k.poe(JANELA, x0 + 3 * i, fy + 1, z + 1, 4, 'janela'); } for (let j = 0; j < ny; j++) if (f < n - 2 || j === 0) { k.poe(TIJOLO, fx, y0 + 1 + 3 * j, z, 4, 'parede'); if (f < n - 2 && f) k.poe(JANELA, fx + 1, y0 + 3 * j, z + 1, 2, 'janela'); } }
    // grua: torre treliçada, cabine, lança, contrapeso
    const gx = W - 5, gy = 2, Hg = T + 8; v.box(gx - 1, gy - 1, 0, 4, 4, 1, 'cinza');
    v.box(gx, gy, 1, 2, 2, 1, cor); const M = (a, b, z, c) => v.set(gx - 1 + a, gy - 1 + b, z, c); for (let z = 1; z < Hg; z++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if (a === 1 && b === 1) continue; if ((a !== 1 && b !== 1) || z % 4 === 0) M(a, b, z, cor); }
    v.box(gx - 1, gy - 1, Hg, 3, 3, 1, 'cinza'); v.box(gx - 1, gy - 1, Hg + 1, 3, 3, 3, (i, j, a) => (a === 1 && (i === 2 || j === 2) ? VIDRO : cor));
    const zj = Hg + 4; for (let x = 1; x < W - 1; x++) { v.set(x, gy, zj, cor); if (x < gx) { if (x > 2) v.set(x, gy, zj + 2, cor); if (x % 3 === 2) v.set(x, gy, zj + 1, cor); } } for (let a = 1; a < 5; a++) v.set(gx, gy, zj + a, a === 4 ? 'vermelho' : cor); v.box(W - 3, gy - 1, zj - 2, 2, 3, 3, 'cinza');
    // carga de tijolos pendurada na lança
    const lx = x0 + 3; for (let a = zj - 2.2; a > T + 6; a -= 2.2) k.poe('Hellsinore_RealLifeRPG_21', lx, gy, a, 4, 'grua'); k.poe('Hellsinore_RealLifeRPG_21', lx, gy, T + 6, 4, 'grua'); v.box(lx - 1, gy, T + 4, 3, 1, 2, (i, j, a) => (a ? 'laranja' : 'marrom'));
    // escritório da obra (contêiner) e montes
    const ey = D - 5; casca(v, 2, ey, 0, 6, 3, 3, (i, j, a) => (a === 2 ? 'branco' : 'azul')); v.box(2, ey, 3, 6, 3, 1, (i, j) => ((i % 2) ? 'azul' : 'branco'));
    const qx = W - 6, qy = D - 5; v.box(qx, qy, 0, 4, 2, 2, (i, j, a) => (a ? 'laranja' : 'marrom')); v.box(qx, qy, 2, 2, 2, 1, 'laranja');
    v.flush();
    k.poe(PORTA, 3, ey + 3, 0, 4, 'porta'); k.poe(JANELA, 5, ey + 3, 0.8, 4, 'janela');
    const sx = W - 5, sy = 8; [[8, 0, 5], [5, 0.6, 2], [2, 1.2, 1], [1, 1.8, -1]].forEach(([r2, z, cima]) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= r2 && !((a + 1) ** 2 + b * b <= cima && a * a + (b + 1) ** 2 <= cima && a * a + b * b <= cima)) B('creme', sx + a, sy + b, z); });
    k.poe('brouette_yvess', W - 8, D - 6, 0.2, 2, 'rua');
    // andaime na frente
    for (let z = 0; z < (n - 1) * A; z++) for (let x = x0; x < x0 + 4; x++) k.poe('matic_wirerig', x, fy + 2, z, 0, 'andaime');
    // tapume listrado em volta, com portão
    const u = Vox(k), lis = (t, a) => ((t % 4) < 2 ? 'laranja' : 'branco'); for (let a = 0; a < 2; a++) { for (let x = 0; x < W; x++) { u.set(x, D - 1, a, lis(x, a)); u.set(x, 0, a, lis(x, a)); } for (let y = 1; y < D - 1; y++) { u.set(W - 1, y, a, lis(W - 1 + D - 1 - y, a)); u.set(0, y, a, lis(y, a)); } } u.flush();
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
