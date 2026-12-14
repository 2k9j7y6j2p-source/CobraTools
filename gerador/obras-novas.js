/* Obras novas: templo maia, Taj Mahal, torre de Pisa, Big Ben, arranha-céu, escola, museu, cinema, celeiro, cemitério, navio, trem, foguete e vulcão.
   Tudo em blocos com as quatro faces fechadas; porta sempre no chão. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, lim = (v, a, b) => Math.max(a, Math.min(b, v)), PORTA = 'br_c25_portabrasileira', VIDRO = 'azul claro';
  const acha = (k, l) => l.find((c) => k.tem(c));
  // prédio de caixa: andares de 4 (rodapé, 2 de janela, cinta), porta na frente
  const corpo = (v, x, y, w, d, n, par, cinta, ritmo) => v.box(x, y, 0, w, d, n * 4, (i, j, a) => { const t = a % 4, face = j === d - 1 ? i : i === w - 1 ? j : -1, m = face < 0 ? 0 : j === d - 1 ? w : d; if (a === 0) return 'cinza'; if (t === 3) return cinta; return face > 0 && face < m - 1 && t > 0 && face % (ritmo || 3) !== 0 ? VIDRO : par; });
  const porta = (k, x, y) => k.poe(PORTA, x, y, 0, 4, 'porta');

  E.obra('maia', { nome: 'Templo maia', genero: 'o', palavras: /\b(maias?|astecas?|chichen itza|kukulcan|piramides? (?:maias?|astecas?|de degraus)|templos? (?:maias?|astecas?))\b/, tam: [23, 23], min: [17, 17], grupo: 'monumento', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), S = Math.min(k.W, k.D - 1), x0 = (k.W - S) >> 1, n = Math.floor((S - 7) / 4) + 1, cor = p.cor || 'creme', cx = x0 + (S >> 1), topo = n * 2;
    for (let a = 0; a < n; a++) { const s = S - 2 - a * 4 + 0; if (s < 5) break; v.box(x0 + 1 + a * 2 - 0, 1 + a * 2 - 1, a * 2, s, s, 2, (i, j, b) => (b === 1 ? cor : (i + j) % 4 === 0 ? 'cinza' : cor)); }
    const alto = Math.max(...Array.from({ length: n }, (_, a) => (S - 2 - a * 4 >= 5 ? (a + 1) * 2 : 0))), s = S - 2 - (alto / 2 - 1) * 4, tx = x0 + 1 + (alto / 2 - 1) * 2, ty = (alto / 2 - 1) * 2;
    v.box(tx + 1, ty, alto, s - 2, s - 1, 3, (i, j, b) => (b < 2 && j === s - 2 && i === (s - 2) >> 1 ? 'preto' : b === 2 ? 'vermelho' : cor)); v.box(tx, ty, alto + 3, s, s, 1, cor); v.box(tx + 1, ty + 1, alto + 4, s - 2, s - 2, 1, 'cinza');
    // escadaria central na frente e na lateral, encostada nos degraus
    const frente = S - 2; for (let z = 0; z < alto; z++) { const ate = frente - z; for (let i = -1; i <= 1; i++) { const m = Math.min(S >> 1, ate); v.box(cx + i, m, z, 1, ate + 1 - m, 1, 'branco'); v.box(x0 + 1 + m, (S >> 1) - 1 + i, z, ate + 1 - m, 1, 1, 'branco'); } }
    v.flush(); void topo; const t = acha(k, ['hween_c23_walltorch']); if (t) for (const x of [cx - 3, cx + 3]) k.poe(t, x, k.D - 1, 0, 0, 'luz');
  } });

  E.obra('tajmahal', { nome: 'Taj Mahal', genero: 'o', palavras: /\b(taj ?mahal|mausoleus?)\b/, tam: [27, 25], min: [23, 21], grupo: 'monumento', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cor = p.cor || 'branco', cx = W >> 1, b = D - 2, cy = b >> 1, r = 7, x = cx - r, y = cy - r, L = 2 * r + 1;
    v.box(0, 0, 0, W, b, 1, (i, j) => (i === W - 1 || j === b - 1 ? 'creme' : cor));
    v.box(x, y, 1, L, L, 8, (i, j, a) => { const f = j === L - 1 ? i - r : i === L - 1 ? j - r : 99, m = Math.abs(f); if (m === 99) return cor; if (a === 7) return 'creme'; if (m <= 2 && a < 6 && !(m === 2 && a === 5)) return m === 2 || a === 5 ? 'creme' : 'preto'; return (m === 4 || m === 5) && (a === 1 || a === 2 || a === 4 || a === 5) ? VIDRO : cor; });
    const domo = (dx, dy, z, rr, c) => { rr.forEach((q, a) => v.disc(dx, dy, z + a, q, c)); v.set(dx, dy, z + rr.length, 'amarelo'); };
    v.disc(cx, cy, 9, 17, cor); v.disc(cx, cy, 10, 17, cor); domo(cx, cy, 11, [20, 25, 25, 20, 13, 8, 4, 1], cor); v.set(cx, cy, 20, 'amarelo');
    for (const [a, c] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { v.disc(cx + a, cy + c, 9, 2, VIDRO); domo(cx + a, cy + c, 10, [2, 2, 1], cor); }
    for (const [a, c] of [[1, 1], [W - 2, 1], [1, b - 2], [W - 2, b - 2]]) { for (let z = 1; z < 14; z++) v.disc(a, c, z, z % 4 === 0 ? 2 : 1, z % 4 === 0 ? 'creme' : cor); v.disc(a, c, 14, 1, cor); v.set(a, c, 15, 'amarelo'); }
    v.flush();
  } });

  E.obra('pisa', { nome: 'Torre de Pisa', genero: 'a', palavras: /\b(torre (?:inclinada )?(?:de )?pisa|torre (?:torta|inclinada))\b/, tam: [13, 10], min: [12, 9], grupo: 'monumento', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), cy = (k.D - 1) >> 1, cor = p.cor || 'branco'; v.disc(4, cy, 0, 17, 'cinza'); for (let z = 1; z < 23; z++) { const cx = 4 + Math.floor(z / 7), t = (z - 1) % 3, fim = z > 19; v.disc(cx, cy, z, fim ? 5 : t === 2 ? 13 : 10, (a, b) => (t === 2 || fim && z === 22 ? 'creme' : (a + b + 20) % 2 ? cor : t === 1 ? 'cinza' : cor)); } v.flush(); porta(k, 4, cy + 4 < k.D ? Math.min(k.D - 1, cy + 5) : k.D - 1);
  } });

  E.obra('bigben', { nome: 'Big Ben', genero: 'o', palavras: /\b(big ?ben|torre do relogio|relogio de londres)\b/, tam: [9, 10], min: [7, 8], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const v = Vox(k), cor = p.cor || 'creme', x = (k.W - 5) >> 1, y = (k.D - 1 - 5) >> 1, H = lim(p.altura || 16, 12, 22); v.box(x - 1, y - 1, 0, 7, 7, 1, 'cinza');
    v.box(x, y, 1, 5, 5, H, (i, j, a) => { const f = j === 4 ? i : i === 4 ? j : 0; return a % 5 === 4 ? 'marrom' : (f === 1 || f === 3) && a > 3 ? 'preto' : cor; });
    v.box(x - 1, y - 1, H + 1, 7, 7, 1, 'marrom'); v.box(x - 1, y - 1, H + 2, 7, 7, 5, (i, j, a) => { const f = j === 6 ? i : i === 6 ? j : -1, d = Math.abs(f - 3); if (f < 0 || d > 2 || (d === 2 && (a === 0 || a === 4))) return cor; return d === 0 && a >= 2 ? 'preto' : d === 1 && a === 2 ? 'preto' : 'branco'; });
    v.box(x - 1, y - 1, H + 7, 7, 7, 1, 'amarelo'); v.box(x, y, H + 8, 5, 5, 2, 'cinza'); v.box(x + 1, y + 1, H + 10, 3, 3, 3, (i, j, a) => (a === 0 ? 'amarelo' : 'cinza')); v.box(x + 2, y + 2, H + 13, 1, 1, 3, (i, j, a) => (a === 2 ? 'amarelo' : 'cinza')); v.flush(); porta(k, x + 2, Math.min(k.D - 1, y + 6));
  } });

  E.obra('arranhaceu', { nome: 'Arranha-céu', genero: 'o', palavras: /\b(arranha[- ]?ceus?|edificio comercial|predio comercial|predio espelhado|torre comercial|empire state)\b/, tam: [12, 13], min: [9, 10], grupo: 'comercio', opcoes: 'andares, cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D - 1, n = lim(p.andares || 9, 4, 14), cor = p.cor || 'azul', H = n * 2 + 2; let z = 3; v.box(0, 0, 0, W, D, 3, (i, j, a) => (a === 2 ? 'branco' : (j === D - 1 ? i : j) % 3 ? VIDRO : 'cinza'));
    for (const [r, f] of [[1, 0.5], [2, 0.8], [3, 1]]) { const ate = 3 + Math.round(H * f), w = W - 2 * r, d = D - 2 * r; if (w < 3 || d < 3) break; v.box(r, r, z, w, d, ate - z, (i, j, a) => { const b = (j === d - 1 ? i : j) % 3 === 0; return a === ate - z - 1 ? 'branco' : b ? cor : (z + a) % 2 ? VIDRO : cor; }); z = ate; }
    const cx = W >> 1, cy = D >> 1; v.box(cx - 1, cy - 1, z, 2, 2, 2, 'cinza'); v.box(cx, cy, z + 2, 1, 1, 4, (i, j, a) => (a === 3 ? 'vermelho' : 'branco')); v.flush(); porta(k, cx, D);
  } });

  const telha = (k, l) => acha(k, l);
  E.obra('escola', { nome: 'Escola', genero: 'a', palavras: /\b(escolas?|colegios?|faculdades?|universidades?)\b/, tam: [22, 15], min: [14, 12], grupo: 'comercio', opcoes: 'cor, andares', faz(k, p) {
    const v = Vox(k), W = k.W, d = k.D - 4, n = lim(p.andares || 2, 1, 4), H = n * 4, cor = p.cor || 'amarelo', cx = W >> 1; corpo(v, 1, 1, W - 2, d - 1, n, cor, 'branco', 4);
    v.box(cx - 2, 1, 0, 5, d + 1, H + 2, (i, j, a) => { const m = j === d ? Math.abs(i - 2) : 9; return a === H + 1 ? 'branco' : m === 0 && a >= H - 1 ? 'preto' : m === 1 && a >= H - 1 ? 'branco' : m < 2 && a > 3 && a < H - 2 ? VIDRO : 'vermelho'; });
    v.flush(); porta(k, cx, d + 2); const c = telha(k, ['br_c25_telhabaixa', 'nify_toit_marron_chalet']); if (c) for (const [a, b] of [[0, cx - 3], [cx + 3, W - 1]]) { const y1 = d; for (let y = 0; y <= y1; y++) for (let x = a; x <= b; x++) k.poe(c, x, y, H + Math.min(y, y1 - y) * 0.5, 4, 'telhado'); for (let y = 2; y < y1; y++) { const q = Math.floor(Math.min(y, y1 - y) * 0.5); for (let z = 0; z < q; z++) k.poe(k.cor(cor), W - 2, y, H + z, 0, 'bloco'); } }
    for (const x of [2, 6, W - 4, W - 8]) if (x > 0 && Math.abs(x - cx) > 3) k.poe('es_bench', x, k.D - 1, 0, 4, 'rua'); k.poe('br_c25_lamppost', 0, k.D - 1, 0, 4, 'luz'); k.poe('br_c25_lamppost', W - 1, k.D - 1, 0, 4, 'luz');
  } });

  E.obra('museu', { nome: 'Museu', genero: 'o', palavras: /\b(museus?|bolsa de valores|prefeituras?|tribuna(?:l|is)|forum|congresso)\b/, tam: [19, 15], min: [15, 12], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, cor = p.cor || 'branco', d = k.D - 5, cx = W >> 1; v.box(0, 0, 0, W, d + 3, 1, 'cinza'); v.box(1, 1, 1, W - 2, d - 1, 7, (i, j, a) => { const f = j === d - 2 ? Math.abs(i - ((W - 2) >> 1)) : i === W - 3 ? j : 0; if (a === 6) return 'creme'; if (j === d - 2 && f < 2 && a < 4) return 'marrom'; return f % 3 === 2 && a > 0 && a < 5 ? VIDRO : cor; });
    for (let x = 1; x < W - 1; x += 3) v.box(x, d + 1, 1, 1, 1, 7, (i, j, a) => (a === 0 || a === 6 ? 'creme' : cor)); if ((W - 2 - 1) % 3) v.box(W - 2, d + 1, 1, 1, 1, 7, cor);
    v.box(0, 0, 8, W, d + 3, 1, 'creme'); const passos = Math.floor((W - 3) / 6); for (let a = 0; a <= passos; a++) v.box(a * 3, 0, 9 + a, W - 6 * a, d + 2, 1, a === 1 ? 'creme' : cor); for (let i = -2; i <= 2; i++) v.set(cx + i, d + 3, 0, 'branco'); v.flush();
    k.poe('br_c25_lamppost', 0, k.D - 1, 0, 4, 'luz'); k.poe('br_c25_lamppost', W - 1, k.D - 1, 0, 4, 'luz');
  } });

  E.obra('cinema', { nome: 'Cinema', genero: 'o', palavras: /\b(cinemas?|teatros?)\b/, tam: [16, 15], min: [12, 12], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, d = k.D - 3, cor = p.cor || 'vermelho', cx = W >> 1; v.box(0, 0, 0, W, d, 9, (i, j, a) => { const f = j === d - 1 ? Math.abs(i - cx) : 99; if (a === 0) return 'preto'; if (f <= 3 && a < 4) return f === 2 ? 'amarelo' : VIDRO; if (j === d - 1 && a > 0 && a < 4 && (i === 2 || i === W - 3)) return VIDRO; if (a === 8) return j === d - 1 || i === W - 1 ? 'amarelo' : 'cinza'; return (j === d - 1 ? i : j) % 4 === 0 ? 'marrom' : cor; });
    v.box(cx - 4, d, 4, 9, 2, 2, (i, j, a) => (j === 1 && a === 1 ? 'branco' : (i + a) % 2 ? 'amarelo' : 'branco')); v.box(cx - 1, d - 1, 9, 3, 1, 7, (i, j, a) => (i === 1 ? 'amarelo' : a % 2 ? cor : 'branco')); v.box(cx - 2, d - 1, 9, 5, 1, 1, 'amarelo'); v.flush();
    porta(k, cx, d); for (const x of [cx - 6, cx + 6]) k.poe('hblooza_hotdog', x, k.D - 1, 0, 4, 'rua'); k.poe('br_c25_lamppost', 0, k.D - 1, 0, 4, 'luz'); k.poe('br_c25_lamppost', W - 1, k.D - 1, 0, 4, 'luz');
  } });

  E.obra('celeiro', { nome: 'Fazenda com celeiro', genero: 'a', palavras: /\b(fazendas?|celeiros?|sitios?|ranchos?|chacaras?|estabulos?)\b/, tam: [22, 18], min: [16, 14], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, w = 11, d = 9, cor = p.cor || 'vermelho', c = telha(k, ['nify_toit_marron_chalet', 'br_c25_telhabaixa']), cx = 5; v.box(1, 1, 0, w - 2, d - 2, 5, (i, j, a) => { const f = j === d - 3 ? Math.abs(i - 4) : 9; return a === 0 ? 'cinza' : f <= 2 && a < 4 ? (f === 2 || a === 3 ? 'branco' : 'marrom') : a === 4 ? 'branco' : (i === w - 3 && (j === 2 || j === 4) && (a === 2 || a === 3)) ? VIDRO : cor; });
    if (c) { for (let x = 1; x <= w - 2; x++) { const n = Math.floor((Math.min(x, w - 1 - x) + 0) * 0.5); for (let a = 0; a < n; a++) v.set(x, d - 2, 5 + a, cor); } for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) k.poe(c, x, y, 5 + Math.min(x, w - 1 - x) * 0.5, 2, 'telhado'); }
    // silo
    const sx = w + 3, sy = 4; for (let z = 0; z < 9; z++) v.disc(sx, sy, z, 5, z % 3 === 2 ? 'branco' : 'cinza'); v.disc(sx, sy, 9, 4, cor); v.disc(sx, sy, 10, 1, cor); v.flush(); void cx;
    // horta, feno e bichos na frente
    const h0 = d + 2, feno = acha(k, ['Habblet_fenoh', 'kasja_a_haybale']), bicho = ['easter_c17_chickens', 'cstm_j21_chicken'].filter((q) => k.tem(q)), pl = acha(k, ['kasja_sghibli_shrub', 'br_c25_arbusto']);
    for (let y = h0; y < D - 1; y += 2) for (let x = 1; x < Math.min(10, W - 8); x++) if (pl) k.poe(pl, x, y, 0, 0, 'planta'); for (const [x, y] of [[W - 2, d], [W - 3, d], [W - 2, d + 1]]) if (feno) k.poe(feno, x, y, 0, 4, 'movel'); if (bicho.length) for (const [i, [x, y]] of [[W - 4, h0 + 1], [W - 2, h0 + 2], [W - 5, D - 2]].entries()) k.poe(bicho[i % bicho.length], x, y, 0, 4, 'movel');
  } });

  E.obra('cemiterio', { nome: 'Cemitério', genero: 'o', palavras: /\b(cemiterios?|tumulos?|lapides?|criptas?)\b/, tam: [20, 16], min: [14, 12], grupo: 'lazer', faz(k) {
    const v = Vox(k), W = k.W, D = k.D, m = W >> 1; for (let x = 0; x < W; x++) { v.set(x, 0, 0, 'cinza'); if (Math.abs(x - m) > 1) v.box(x, D - 1, 0, 1, 1, x % 4 === 0 || Math.abs(x - m) === 2 ? 2 : 1, 'cinza'); } for (let y = 1; y < D - 1; y++) { v.box(0, y, 0, 1, 1, y % 4 === 0 ? 2 : 1, 'cinza'); v.box(W - 1, y, 0, 1, 1, y % 4 === 0 ? 2 : 1, 'cinza'); }
    v.box(m - 2, 1, 0, 5, 4, 5, (i, j, a) => (j === 3 && i === 2 && a < 3 ? 'preto' : a === 4 ? 'preto' : a === 0 ? 'preto' : 'cinza')); v.box(m - 1, 1, 5, 3, 4, 1, 'cinza'); v.box(m, 3, 6, 1, 1, 3, 'branco'); v.set(m - 1, 3, 7, 'branco'); v.set(m + 1, 3, 7, 'branco'); v.flush();
    const L = ['hal_grave', 'hween_c21_gravestone', 'habbox_finley_hween_tombe2'].filter((c) => k.tem(c)); let i = 0; if (L.length) for (let y = 7; y < D - 2; y += 3) for (let x = 2; x < W - 2; x += 2) if (Math.abs(x - m) > 1) k.poe(L[i++ % L.length], x, y, 0, 4, 'movel'); const a = acha(k, ['Arvore_Pantanosa', 'Chase_ArvoreNatalina_arvoreN']); if (a) for (const x of [2, W - 4]) k.poe(a, x, 2, 0, 0, 'arvore');
  } });

  E.obra('navio', { nome: 'Navio', genero: 'o', palavras: /\b(navios?|caravelas?|galeao|galeoes|barcos? piratas?|transatlanticos?|iates?)\b/, tam: [28, 9], min: [20, 7], grupo: 'veiculo', opcoes: 'cor, pirata:true', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cy = (D - 1) / 2, cor = p.cor || 'marrom', meia = (x) => { const t = x / (W - 1); return Math.min(cy, t < 0.12 ? cy - 1 : t > 0.72 ? cy * (1 - ((t - 0.72) / 0.28) ** 1.6) : cy); };
    for (let x = 0; x < W; x++) { const m = meia(x), alto = x < 6 ? 5 : x > W - 6 ? 4 : 3; for (let y = 0; y < D; y++) { const q = Math.abs(y - cy); if (q > m + 0.01) continue; for (let z = 0; z <= alto; z++) { const casco = q > m - 1 || x === 0; if (z === 0 && q > m - 0.5 && m > 1) continue; if (z === alto && !casco) continue; v.set(x, y, z, z === alto ? 'amarelo' : z === alto - 1 && !casco ? 'creme' : z === 2 && x % 4 === 2 ? 'preto' : cor); } } }
    v.box(1, 2, 5, 4, D - 4, 2, (i, j, a) => (a === 1 ? 'amarelo' : (i === 3 ? j : i) % 2 ? VIDRO : cor)); v.flush();
    const M = Math.round(cy); for (const [x, h, l] of [[Math.round(W * 0.32), 13, 3], [Math.round(W * 0.6), 11, 2]]) { const w = Vox(k); w.box(x, M, 3, 1, 1, h, 'marrom'); for (const [z0, a] of [[6, l], [9, l - 1]]) if (z0 + 3 < h + 3) for (let z = 0; z < 3; z++) for (let y = -a; y <= a; y++) w.set(x + 1, M + y, z0 + z, 'branco'); w.box(x, M, h + 3, 1, 1, 1, 'preto'); w.flush(); }
  } });

  E.obra('trem', { nome: 'Trem', genero: 'o', palavras: /\b(tren[sz]?|trem|locomotivas?|metros?|ferrovias?|trilhos?|estacao de trem|estacoes de trem)\b/, tam: [32, 8], min: [18, 5], grupo: 'veiculo', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, cor = p.cor || 'vermelho', y = k.D - 5; for (let x = 0; x < W; x++) for (let j = 0; j < 5; j++) if (j === 1 || j === 3 || x % 2 === 0) v.set(x, y + j, 0, j === 1 || j === 3 ? 'cinza' : 'marrom');
    const x0 = W - 10; v.box(x0, y + 1, 1, 9, 3, 1, 'preto'); v.box(x0, y + 1, 2, 3, 3, 3, (i, j, a) => (a === 1 && (j === 2 || i === 2) ? VIDRO : cor)); v.box(x0 - 0, y + 1, 5, 3, 3, 1, 'preto'); v.box(x0 + 3, y + 1, 2, 5, 3, 2, (i) => (i === 2 ? 'amarelo' : cor)); v.box(x0 + 8, y + 1, 2, 1, 3, 1, 'amarelo'); v.box(x0 + 6, y + 2, 4, 1, 1, 2, 'preto'); v.box(x0 + 4, y + 2, 4, 1, 1, 1, 'amarelo');
    for (let x = x0 - 8, n = 0; x >= 0; x -= 8, n++) { v.box(x, y + 1, 1, 7, 3, 1, 'preto'); v.box(x, y + 1, 2, 7, 3, 3, (i, j, a) => (a === 1 && (j === 2 ? i % 2 : j === 1) ? VIDRO : a === 2 ? 'amarelo' : n % 2 ? 'verde' : 'azul')); v.box(x, y + 1, 5, 7, 3, 1, 'cinza'); v.set(x + 7, y + 2, 1, 'preto'); } if (y >= 2) v.box(0, 0, 0, W, y, 1, (i, j) => (j === y - 1 ? 'amarelo' : 'creme')); v.flush();
    if (y >= 2) for (let x = 1; x < W - 2; x += 6) { k.poe('br_c25_lamppost', x, 0, 1, 4, 'luz'); k.poe('es_bench', x + 2, 0, 1, 4, 'rua'); }
  } });

  E.obra('foguete', { nome: 'Foguete', genero: 'o', palavras: /\b(foguetes?|naves? espacia(?:l|is)|onibus espacial|lancamento espacial)\b/, tam: [12, 11], min: [9, 9], grupo: 'veiculo', opcoes: 'cor, altura', faz(k, p) {
    const v = Vox(k), H = lim(p.altura || 18, 12, 26), cx = 4, cy = (k.D - 1) >> 1, cor = p.cor || 'vermelho'; v.box(0, 0, 0, k.W, k.D, 1, (i, j) => ((i === k.W - 1 || j === k.D - 1) && (i + j) % 2 ? 'amarelo' : 'cinza'));
    v.disc(cx, cy, 1, 2, 'preto'); for (let z = 2; z < H; z++) v.disc(cx, cy, z, 5, (a, b) => (z === H - 4 && ((a === 0 && b === 2) || (a === 2 && b === 0)) ? VIDRO : z === 2 || z === H - 7 || z === H - 1 ? cor : 'branco')); [4, 2, 1, 0].forEach((r, i) => v.disc(cx, cy, H + i, r, cor)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 3; i <= 4; i++) v.box(cx + a * i, cy + b * i, 1, 1, 1, i === 3 ? 5 : 3, cor);
    const tx = k.W - 2; for (let z = 1; z < H - 2; z++) { v.set(tx, cy, z, z % 2 ? 'preto' : 'laranja'); if (z % 6 === 5) for (let x = cx + 3; x < tx; x++) v.set(x, cy, z, 'cinza'); } v.flush();
  } });

  E.obra('vulcao', { nome: 'Vulcão', genero: 'o', palavras: /\b(?<!montanhas? (?:de |com |em |do )?)(vulcao(?: com lava| ativo| em erupcao)?|vulcoes)\b/, tam: [21, 21], min: [15, 15], grupo: 'monumento', opcoes: 'altura', faz(k, p) {
    const v = Vox(k), R0 = (Math.min(k.W, k.D) - 1) >> 1, H = lim(p.altura || R0, 6, 14), rd = E.ruido(p.semente || p.id), cx = k.W >> 1, cy = k.D >> 1; for (let z = 0; z < H; z++) { const r = 2.6 + (R0 - 2.6) * (1 - z / (H - 1)) ** 1.35; v.disc(cx, cy, z, r * r, (a, b) => { const l = (Math.abs(a - Math.round(Math.sin(z) * 1)) < 1 && b > 0) || (Math.abs(b + 1 - Math.round(Math.cos(z))) < 1 && a > 0); return l ? (z % 3 ? 'laranja' : 'vermelho') : rd(a + 20, b + z + 20) > 0.55 ? 'preto' : 'marrom'; }); } v.disc(cx, cy, H, 7, 'preto'); v.disc(cx, cy, H, 2, 'laranja'); v.set(cx, cy, H + 1, 'amarelo'); v.set(cx, cy, H + 2, 'laranja'); v.flush();
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
