/* Lojas de rua: cafeteria, boteco, academia e salão de beleza.
   Cada uma tem volume e símbolo próprios; todas fechadas, porta no chão, calçada na frente. */
(function (G) {
  'use strict';
  const E = G.Estudio, PORTA = 'br_c25_portabrasileira', JANELA = 'Habblet_MR_06', VIDRO = 'azul claro', CH = 0.3;
  const Vox = (k) => { const v = E.Vox(k), s = v.set; v.set = (x, y, z, c) => { if (c) s(x, y, z, c); }; return v; };
  const acha = (k, l) => l.find((c) => k.tem(c));
  // desenho em letras na parede da frente (+y): linha 0 em cima, z = altura da linha de baixo
  const frente = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x + i, y, z + des.length - 1 - r, cor[c]); }));
  const calcada = (k, d) => { const x0 = k.W % 2; for (const [y, r] of [[d, 0], [d + 2, 4]]) { if (x0) k.chao('urban_sidewalk', 0, y, 2, 2, r); k.chao('urban_sidewalk', x0, y, k.W - x0, 2, r); } };
  const toldos = (k, l, x0, x1, y, z) => { let n = 0; for (let x = x0; x + 1 <= x1; x += 2) k.poe(l[n++ % l.length], x, y, z, 4, 'toldo'); };
  const janelasLado = (k, x, y0, y1, z) => { for (let y = y0; y + 1 <= y1; y += 3) k.poe(JANELA, x, y, z, 2, 'janela'); };
  const sobre = (k, c, x, y, z, rot) => k.poe(c, x, y, z, rot == null ? 4 : rot, 'enfeite');
  // vão de vitrine: abre a parede da frente e deixa o fundo fechado uma casa atrás
  const vao = (v, x0, x1, y, z0, z1, fundo) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { v.del(x, y, z); v.set(x, y - 1, z, typeof fundo === 'function' ? fundo(x - x0, z - z0) : fundo); } };
  // mesa com uma cadeira de cada lado
  const mesinha = (k, mesa, cad, x, y, z) => { k.poe(mesa, x, y, z, 4, 'mesa'); k.poe(cad[0], x - 1, y, z, 2, 'mesa'); k.poe(cad[1 % cad.length], x + 1, y, z, 6, 'mesa'); };

  // ---------------- cafeteria: xícara gigante com pires e vapor no terraço, vitrines e mesinhas com guarda-sol
  E.obra('cafeteria', { nome: 'Cafeteria', genero: 'a', palavras: /\b(cafeterias?|cafes?(?! da manha)|cafezinhos?)\b/, tam: [13, 11], min: [12, 10], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W - 1, d = k.D - 4, H = 6, cor = p.cor || 'marrom', lou = cor === 'branco' ? 'vermelho' : 'branco', cx = (w - 1) >> 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'cinza' : a === H - 1 ? cor : i % 4 === 0 && j === d - 1 || i === w - 1 && (j === 0 || j === d - 1) ? cor : 'creme'));
    // terraço: piso de tábuas e beirada
    v.box(0, 0, H, w, d, 1, (i, j) => (i === 0 || j === 0 || i === w - 1 || j === d - 1 ? 'creme' : null));
    v.box(1, 1, H - 1, w - 2, d - 2, 1, (i, j) => (j % 2 ? 'marrom' : 'laranja'));
    // pires, xícara redonda, café e alça
    const x = (w >> 1) - 1, y = d - 4, z = H + 1;
    v.disc(x, y, z - 1, 10, 'creme'); v.disc(x, y, z, 20, cor === 'creme' ? 'marrom' : cor === 'marrom' ? 'amarelo' : cor);
    [5, 10, 13, 13, 13, 13].forEach((q, a) => v.disc(x, y, z + 1 + a, q, lou)); v.disc(x, y, z + 7, 13, (a, b) => (a * a + b * b > 8 ? lou : null)); v.disc(x, y, z + 6, 5, 'marrom');
    for (const [a, b] of [[4, 2], [5, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6]]) v.box(x + a, y, z + b, 1, 2, 1, lou);
    v.disc(x, y, z + 4, 13, cor === 'branco' ? 'branco' : cor); // faixa colorida em volta
    // vapor: dois fios em onda saindo do café
    for (const [vx, n] of [[x - 2, 7], [x + 1, 5]]) for (let i = 0; i < n; i++) { const q = i % 4 < 2 ? 0 : 1; v.set(vx + q, y, z + 7 + i, 'branco'); if (i && i % 2 === 0) v.set(vx + 1 - q, y, z + 7 + i, 'branco'); }
    v.flush(); calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    for (let a = cx - 3; a >= 0; a -= 2) k.poe(JANELA, a, d, 1, 4, 'janela'); for (let a = cx + 2; a + 2 < w; a += 2) k.poe(JANELA, a, d, 1, 4, 'janela'); janelasLado(k, w, 0, d - 3, 1);
    toldos(k, ['bobbassa_swd_greentarpaulin', 'bobbassa_swd_whitetarpaulin'], 0, w - 1, d, 4.2);
    const m = acha(k, ['FbnNcls_InteriorRustico_21', 'aeki_23_table_01']), c = ['cstm_modern_chair01'];
    for (const a of [1, w - 4]) { mesinha(k, m, c, a, d + 2, CH); sobre(k, 'wonderland_c25_teacup', a, d + 2, CH + k.sobe(m), 0); }
    k.poe('bobbassa_swd_beermenu', cx + 1, d + 1, CH, 4, 'rua'); k.poe('concrio_23_plant_02_01', w - 1, d, CH, 4, 'rua'); k.poe('habbox_finley_parasol', w - 4, d + 1, CH, 4, 'rua');
  } });

  // ---------------- boteco: sobrado de esquina com azulejo e telha de barro, puxadinho com caneca de chope gigante, calçadão
  E.obra('boteco', { nome: 'Boteco', genero: 'o', palavras: /\b(botecos?|bar|bares|botequi(?:m|ns))\b/, tam: [13, 11], min: [13, 11], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), aw = 6, w = k.W - aw - 1, R = w + aw, d = k.D - 4, H = 9, h = 5, cor = p.cor || 'amarelo';
    const azu = (n, a) => (a === 3 ? 'azul' : (n + a) % 2 ? 'azul' : 'branco');
    const par = (i, j, a, n, ww) => { const s = j === d - 1 ? i : j; return a === 0 ? 'cinza' : a < 4 ? azu(s, a) : a === 4 ? 'branco' : null; };
    v.box(0, 0, 0, w, d, H, (i, j, a) => par(i, j, a) || (a === H - 1 || i === 0 && j === d - 1 || i === w - 1 && (j === d - 1 || j === 0) ? (cor === 'branco' ? 'azul' : 'branco') : cor));
    v.box(w, 0, 0, aw, d, h, par);
    vao(v, w + 1, R - 2, d - 1, 0, 3, (a, z) => (z === 0 ? 'cinza' : z === 2 ? 'marrom' : 'creme'));
    // laje do puxadinho com mureta
    v.box(w, 0, h, aw, d, 1, (i, j) => (i === aw - 1 || j === d - 1 || j === 0 ? cor : null));
    // caneca: vidro no fundo, chope em gomos, espuma transbordando e alça
    const x = w, y = d - 5, z = h, m = 4;
    v.box(x, y, z, m, m, 9, (i, j, a) => { const s = j === m - 1 ? i : j; return a === 0 ? VIDRO : s % 2 ? 'amarelo' : 'laranja'; });
    v.box(x - 1, y - 1, z + 9, m + 2, m + 2, 2, (i, j) => ((i === 0 || i === m + 1) && (j === 0 || j === m + 1) ? null : 'branco')); v.box(x, y, z + 8, m, m, 1, 'branco'); v.box(x + 1, y + 1, z + 11, 2, 2, 1, 'branco'); v.set(x + 1, y + m - 1, z + 7, 'branco'); v.set(x + 1, y + m - 1, z + 6, 'branco'); v.set(x + m - 1, y + 1, z + 7, 'branco'); v.set(x + 3, y + m - 1, z + 7, 'branco');
    for (const [a, b] of [[4, 2], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6], [4, 6]]) v.box(x + a, y + 1, z + b, 1, 2, 1, VIDRO);
    v.flush(); k.telhado('br_c25_telhabaixa', 0, 0, H, w, d, 'quatro', 0.5);
    const c = 'br_c25_wavymosaicfloor', x0 = k.W % 2; if (x0) k.chao(c, 0, d, 2, 4, 0); k.chao(c, x0, d, k.W - x0, 4, 0);
    const cx = w >> 1; k.poe(PORTA, cx, d, 0, 4, 'porta'); const jb = 'br_c25_janelabrasileira'; for (const a of [cx - 2, cx + 2]) { k.poe(jb, a, d, 1.3, 4, 'janela'); } for (const a of [cx - 2, cx, cx + 2]) k.poe(jb, a, d, 5.6, 4, 'janela');
    for (let y = d - 2; y > 0; y -= 3) k.poe(jb, R, y, 1.3, 2, 'janela');
    k.poe('origins_c24_pirate_bartable', w + 1, d - 1, 0, 4, 'vitrine');
    toldos(k, ['bobbassa_swd_redtarpaulin', 'bobbassa_swd_yellowtarpaulin'], w, R - 1, d, 3.9);
    const A = 'bobbassa_swd_yellowchair', B = 'bobbassa_swd_redchair', t = 'bobbassa_swd_plastictable';
    mesinha(k, t, [A, A], 1, d + 2, 0); mesinha(k, t, [B, B], 5, d + 2, 0); mesinha(k, t, [A, A], k.W - 3, d + 2, 0);
    k.poe('bobbassa_swd_redstockbeer', w, d, 0, 4, 'rua'); sobre(k, 'bobbassa_swd_yellowstockbeer', w, d, 0.5); k.poe('bobbassa_swd_beermenu', k.W - 5, d + 3, 0, 4, 'rua');
  } });

  // ---------------- academia: dois andares de vitrine com aparelhos e um halter gigante deitado no telhado
  E.obra('academia', { nome: 'Academia', genero: 'a', palavras: /\b(academias?|ginasio de musculacao|crossfit)\b/, tam: [13, 11], min: [13, 11], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W, d = k.D - 4, H = 9, cor = p.cor || 'amarelo', an = cor === 'vermelho' ? 'amarelo' : 'vermelho', cx = w >> 1, cy = d - 4;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'cinza' : i === w - 1 && j < d - 1 && a < H - 1 ? cor : a === 4 || a === H - 1 ? 'preto' : cor));
    for (const [a, b, z] of [[1, cx - 2, 1], [cx + 2, w - 2, 1], [1, w - 2, 5]]) vao(v, a, b, d - 1, z, z + 2, (n, q) => (q === 0 ? 'cinza' : VIDRO));
    // desenho de halter na parede do lado
    ['.P...P.', 'PP...PP', 'PPPPPPP', 'PP...PP', '.P...P.'].forEach((l, q) => [...l].forEach((c, n) => { if (c === 'P') v.set(w - 1, ((d - 7) >> 1) + n, 6 - q, 'preto'); }));
    // telhado escuro com beirada
    v.box(0, 0, H, w, d, 1, (i, j) => (i === 0 || i === w - 1 || j === 0 || j === d - 1 ? cor : null)); v.box(1, 1, H - 1, w - 2, d - 2, 1, (i, j) => (i % 3 ? 'cinza' : 'preto'));
    // halter: anilhas redondas em pé (eixo ao longo de x) e barra
    const anil = (x, n, r2, c, z) => { for (let i = 0; i < n; i++) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= r2) v.set(x + i, cy + a, z + b, c); };
    const z = H + 4, L = 13, x0 = (w - L) >> 1; v.box(x0, cy, z, L, 1, 1, 'cinza'); anil(x0 + 4, 5, 1, 'cinza', z);
    anil(x0 + 1, 1, 5, 'branco', z); anil(x0 + 11, 1, 5, 'branco', z); anil(x0 + 2, 2, 13, an, z); anil(x0 + 9, 2, 13, an, z);
    v.flush(); calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    const ap = ['olympics_c16_treadmill', 'olympics_c16_weightrack', 'olympics_c16_crosstrainer', 'olympics_c16_swissball*5'];
    const rot = (c) => G.giro(c, 4); let n = 0;
    for (let x = 1; x <= w - 2; x += 2) k.poe(ap[0], x, d - 1, 5, rot(ap[0]), 'vitrine');
    for (let x = 1; x <= w - 2; x++) if (Math.abs(x - cx) >= 2) { const c = ap[1 + n++ % 3]; k.poe(c, x, d - 1, 1, rot(c), 'vitrine'); }
    k.poe('loljohn_bicycle', 1, d + 1, CH, 0, 'rua'); k.poe('olympics_c16_swissball*1', w - 2, d + 1, CH, 0, 'rua'); k.poe('olympics_c16_swissball*3', w - 1, d + 2, CH, 0, 'rua');
  } });

  // ---------------- salão de beleza: secador de cabelo gigante no telhado rosa e um batom gigante na esquina
  E.obra('salao', { nome: 'Salão de beleza', genero: 'o', palavras: /\b(sal(?:ao|oes) de beleza|sal(?:ao|oes)(?! de (?:festas?|jogos|eventos|baile))|cabeleireir[ao]s?|manicures?)\b/, tam: [13, 11], min: [13, 11], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W - 4, d = k.D - 4, H = 6, cor = p.cor || 'rosa', cl = cor === 'branco' ? 'rosa' : 'branco', cx = w >> 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'cinza' : a >= H - 2 ? (a === H - 1 ? cl : cor) : j === d - 1 && (i === 0 || i === w - 1) ? cl : cor));
    for (const [a, b] of [[1, cx - 2], [cx + 2, w - 2]]) vao(v, a, b, d - 1, 1, 3, cl);
    // secador de cabelo em pé no cabo: bico para a esquerda, corpo redondo com a grade atrás
    const sx = (w - 9) >> 1, vc = cor === 'violeta' ? 'rosa' : 'violeta', cs = { V: vc, N: 'branco', C: 'amarelo', B: 'branco' }, hz = H + 5;
    const sec = ['.....VVV.', 'N..VVVVVV', 'NVVVVCCVV', 'NVVVVCCVV', 'N..VVVVVV', '.....VVV.'], liso = sec.map((l) => l.replace(/C/g, 'V')), cabo = ['.....VV..', '.....BV..', '.....VV..', '.....VV..', '.....VV..'];
    frente(v, sx, d - 4, hz + 1, liso.slice(1, 5), cs); for (const y of [d - 3, d - 2]) { frente(v, sx, y, hz, liso, cs); frente(v, sx, y, H, cabo, cs); } frente(v, sx, d - 1, hz + 1, sec.slice(1, 5), cs);
    for (const y of [d - 3, d - 2]) for (const z of [2, 3]) v.set(sx + 8, y, hz + z, 'cinza');
    // batom: estojo preto, anel dourado e bala vermelha com a ponta cortada na diagonal
    const bx = k.W - 3, by = d - 3; for (let z = 0; z < 6; z++) v.disc(bx, by, z, 5, z === 5 ? 'amarelo' : 'cinza'); v.box(bx - 1, by - 1, 6, 3, 3, 2, 'amarelo');
    v.box(bx - 1, by - 1, 8, 3, 3, 6, (i, j, a) => (a > 5 - j ? null : cor === 'vermelho' ? 'rosa' : 'vermelho'));
    v.flush(); const t = acha(k, ['xmas_pink_roof', 'nify_toit_violet_chalet']); k.telhado(t, 0, 0, H, w, d - 1, 'duas', 0.5);
    calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    for (const a of [1, w - 3]) { sobre(k, 'beautyspot_spiegel1', a, d - 1, 1); sobre(k, 'beautyspot_stuhl_pastell', a + 1, d - 1, 1); }
    k.poe('beautyspot_vase', 0, d, CH, 4, 'rua'); k.poe('beautyspot_vase', w - 1, d, CH, 4, 'rua'); k.poe('es_bench', 1, d + 2, CH, 4, 'rua'); k.poe('babyboo_23_plant_02_01', k.W - 1, d + 1, CH, 4, 'rua');
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Mais lugares: biblioteca, campo de futebol, acampamento e motel de beira de estrada.
   Prédios com as quatro faces fechadas e telhado de telha; só o campo e o acampamento são ao ar livre, como na vida real. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, lim = (v, a, b) => Math.max(a, Math.min(b, v)), PORTA = 'br_c25_portabrasileira', JANELA = 'Habblet_MR_06', VIDRO = 'azul claro', TELHA = 'br_c25_telhabaixa', CAL = 'gracie_24_tile_01', GRAMA = 'kasja_g2_grass';
  const N = { creme: 1, amarelo: 2, laranja: 3, rosa: 4, vermelho: 5, marrom: 6, verde: 7, lima: 8, roxo: 9, violeta: 10, azul: 11, 'azul claro': 12, cinza: 13, preto: 13, branco: 14 };
  const outra = (c, a, b) => (c === a ? b : a);
  // desenho em letras na parede da frente (+y): linha 0 em cima, z = altura da linha de baixo
  const frente = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x + i, y, z + des.length - 1 - r, cor[c]); }));
  const piso = (k, c, x, y, w, d, rot) => { if (!k.tem(c)) return; for (let j = y; j < y + d; j += 2) for (let i = x; i < x + w; i += 2) k.chao(c, Math.min(i, x + w - 2), Math.min(j, y + d - 2), 2, 2, rot || 0); };
  // caixa só com as paredes que a câmera vê (o telhado cobre o resto)
  const casca = (v, x, y, z, w, d, h, f) => { for (let a = 0; a < h; a++) { for (let i = 0; i < w; i++) v.set(x + i, y + d - 1, z + a, f(i, d - 1, a)); for (let j = 0; j < d - 1; j++) v.set(x + w - 1, y + j, z + a, f(w - 1, j, a)); } };
  const bloco = (k) => (c, x, y, z) => k.poe(k.cor(c), x, y, z, 0, 'bloco');
  // cunha lisa: para = lado para onde o plano desce (2 = direita, 4 = frente, 6 = esquerda, 0 = fundo)
  const cunha = (k, c, x, y, z, para) => k.poe('bc_wedge*' + (N[c] || 14), x, y, z, para, 'bloco');

  // ---------------- biblioteca: templo de livros, com escadaria, colunas redondas, frontão e pilhas de livros gigantes
  E.obra('biblioteca', { nome: 'Biblioteca', genero: 'a', palavras: /\b(bibliotecas?)\b/, tam: [20, 16], min: [18, 15], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), B = bloco(k), w = Math.min(k.W, 21), d = lim(k.D - 7, 8, 9), b = 3, H = 8, T = b + H, f = d + 2, cor = p.cor || 'creme', cl = outra(cor, 'branco', 'creme'), LOM = ['vermelho', 'azul', 'amarelo', 'verde', 'roxo', 'laranja', 'rosa'];
    // base de pedra, varanda das colunas e degraus
    casca(v, 0, 0, 0, w, f + 1, b, (i, j, a) => (a === 1 ? 'cinza' : cl)); v.box(0, d, b - 1, w, 3, 1, cl);
    const ex = 5, ew = w - 10; for (let a = 1; a < b; a++) v.box(ex, f + a, 0, ew, 1, b - a, 'branco');
    // corpo: janelas altas na frente e estantes de livros nas janelas do lado
    const c1 = (w >> 1) - 1;
    casca(v, 0, 0, b, w, d, H, (i, j, a) => {
      if (j === d - 1) { const m = Math.min(i, w - 1 - i); return (m === 2 || m === 3 || m === 6 || m === 5) && a > 0 && a < 6 ? VIDRO : a === 6 && m > 0 ? cl : cor; }
      if (i === w - 1) { const q = j % 4; if (q && j < d - 1 && a > 0 && a < 7) return a % 2 ? LOM[(j * 3 + a * 2) % 7] : 'marrom'; }
      return cor;
    });
    // entablamento
    for (let i = 0; i < w; i++) v.set(i, f, T, cl); for (let j = 0; j <= f; j++) v.set(w - 1, j, T, cl); v.flush();
    // colunas redondas
    for (let n = 0; n < 6; n++) { const x = n < 3 ? Math.round(1 + n * (w - 3) / 5) : w - 1 - Math.round(1 + (5 - n) * (w - 3) / 5); for (let a = 0; a < H; a++) if (a === 0 || a === H - 1) B(cl, x, f, b + a); else k.poe('bc_cylinder*14', x, f, b + a, 0, 'coluna'); }
    k.poe(PORTA, c1, d, b, 4, 'porta'); k.poe(PORTA, w - 1 - c1, d, b, 4, 'porta');
    // telhado de duas águas com a cumeeira para a frente, e frontão
    const z0 = T + 1; for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i) * 0.5; for (let j = 0; j <= f; j++) k.poe(TELHA, i, j, z0 + e, i < w / 2 ? 6 : 2, 'telhado'); for (let z = z0 + e - 1; z > z0 - 1; z--) B(cl, i, f, z); }
    // livro aberto no meio do frontão
    const u = Vox(k); frente(u, (w - 9) >> 1, f + 1, z0, ['CWWW.WWWC', 'CWWWMWWWC', 'CCCCMCCCC'], { W: outra(cl, 'creme', 'branco'), C: outra(cor, 'vermelho', 'azul'), M: 'marrom' }); u.flush();
    // livros gigantes empilhados: capa colorida em cima e embaixo, páginas claras no meio, lombada à esquerda
    const livro = (x, y, z, lw, ld, c, fim) => { for (let n = 0; n < 3; n++) for (let j = 0; j < ld; j++) for (let i = 0; i < lw; i++) if (i === lw - 1 || j === ld - 1 || (fim && n === 2)) B(n === 1 && i ? 'branco' : c, x + i, y + j, z + [0, 0.5, 1.5][n]); return z + 2; };
    const py = f + 2; let z = 0; for (const [a, q, c] of [[0, 5, 'azul'], [0, 4, 'laranja'], [1, 4, 'verde']]) z = livro(a, py, z, q, 3, outra(cor, c, 'roxo'), a === 1);
    z = 0; for (const [a, q, c] of [[0, 5, 'vermelho'], [1, 4, 'roxo']]) z = livro(w - 5 + a, py, z, q, 3, outra(cor, c, 'azul'), a === 1);
    piso(k, 'suelo_concreto', ex, f + 3, ew, k.D - f - 3);
  } });

  // ---------------- campo de futebol: gramado em faixas, linhas, gols com rede, arquibancada em L, placar e refletores
  const DIG = { 2: ['AAA', '..A', 'AAA', 'A..', 'AAA'], 1: ['.A.', '.A.', '.A.', '.A.', '.A.'] };
  E.obra('campo', { nome: 'Campo de futebol', genero: 'o', palavras: /\b(campos? de futebol|campinhos?|(?<!\b(?:de|do|no) )campo(?! de)|arenas?(?! (?:romana|de show)))\b/, tam: [32, 22], min: [24, 18], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cor = p.cor || 'azul', cl = outra(cor, 'branco', 'amarelo');
    // arquibancada do fundo e do lado esquerdo, com corredores claros
    v.box(0, 0, 0, W - 1, 1, 7, (i, j, a) => (a === 6 ? cor : 'branco'));
    for (let r = 0; r < 4; r++) v.box(0, 1 + r, 0, W - 1, 1, 5 - r, (i, j, a) => (i % 7 === 3 || a < 4 - r ? 'cinza' : (Math.floor((i + 4) / 7) % 2 ? cl : cor)));
    for (let r = 0; r < 3; r++) v.box(r, 5, 0, 1, D - 6, 4 - r, (i, j, a) => (j % 6 === 5 || a < 3 - r ? 'cinza' : (Math.floor(j / 6) % 2 ? cor : cl)));
    // placar
    const px = ((W - 1 - 13) >> 1) + 1; v.box(px, 0, 7, 13, 1, 7, (i, j, a) => (i === 0 || i === 12 || a === 0 || a === 6 ? cor : 'preto')); frente(v, px + 1, 0, 8, DIG[2], { A: 'amarelo' }); frente(v, px + 9, 0, 8, DIG[1], { A: 'amarelo' }); v.set(px + 6, 0, 9, 'branco'); v.set(px + 6, 0, 11, 'branco');
    // placas de propaganda na beira do campo
    const PL = ['vermelho', 'branco', 'amarelo', 'verde']; v.box(4, 5, 0, W - 5, 1, 1, (i) => PL[Math.floor(i / 4) % 4]); v.flush();
    // gramado em faixas
    const gx = 3, gy = 6; for (let x = gx; x < W; x += 2) piso(k, Math.floor((x - gx) / 2) % 2 ? GRAMA : 'garden_grass', Math.min(x, W - 2), gy, 2, D - gy);
    // linhas
    const fx = 5, fw = (W - 7) | 1, fy = 7, fh = (D - 9) % 2 ? D - 9 : D - 10, cx = fx + (fw >> 1), cy = fy + (fh >> 1), x1 = fx + fw - 1, y1 = fy + fh - 1, feito = new Set();
    const li = (x, y) => { const q = x + ',' + y; if (!feito.has(q)) { feito.add(q); k.poe(CAL, x, y, 0.2, 2, 'linha'); } };
    for (let x = fx; x <= x1; x++) { li(x, fy); li(x, y1); } for (let y = fy; y <= y1; y++) { li(fx, y); li(x1, y); li(cx, y); }
    const r = fh > 10 ? 3 : 2; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.round(Math.hypot(a, b)) === r) li(cx + a, cy + b);
    const am = fh > 10 ? 4 : 3, ap = fw > 20 ? 4 : 3; for (const [s, o] of [[fx, 1], [x1, -1]]) { for (let a = 0; a <= ap; a++) { li(s + a * o, cy - am); li(s + a * o, cy + am); } for (let b = -am; b <= am; b++) li(s + ap * o, cy + b); }
    // gols de verdade, bola no centro, refletores altos nos cantos
    k.poe('fball_goal_b', fx, cy - 1, 0.2, 2, 'gol'); k.poe('fball_goal_b', x1 + 1, cy - 1, 0.2, 6, 'gol'); k.poe('Hellsinore_Esportes_05', cx, cy, 0.3, 2, 'bola');
    const B = bloco(k); for (const [x, y, h, t] of [[W - 1, 0, 4, 4], [0, D - 1, 4, 2], [W - 1, D - 1, 1, 6]]) { for (let a = 0; a < h; a++) B('cinza', x, y, a); k.poe('prison_hv001', x, y, h, t, 'luz'); }
    k.poe('prison_hv001', 0, 0, 7, 2, 'luz');
  } });

  // ---------------- acampamento: duas barracas de lona, fogueira com troncos, pinheiros, varal, mochilas e laguinho
  E.obra('acampamento', { nome: 'Acampamento', genero: 'o', palavras: /\b(acampamentos?|campings?|barracas? de (?:camping|acampar|acampamento))\b/, tam: [18, 16], min: [16, 15], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const W = k.W, D = k.D, B = bloco(k), c1 = p.cor || 'laranja', c2 = outra(c1, 'azul', 'vermelho');
    piso(k, GRAMA, 0, 0, W, D);
    // barraca: meia largura r; frente = 4 (triângulo virado para a frente) ou 2 (para a direita)
    const barraca = (x, y, r, c, vira) => { const n = r * 2, f = n - 1, faixa = outra(c, 'branco', 'creme'); for (let t = 0; t < n; t++) for (let s = 0; s < n; s++) { const e = Math.min(s, n - 1 - s), q = t === 0 || t === f ? faixa : c, [a, b] = vira === 4 ? [x + s, y + t] : [x + t, y + s]; cunha(k, q, a, b, e, vira === 4 ? (s < r ? 6 : 2) : (s < r ? 0 : 4)); if (t === f) for (let z = 0; z < e; z++) B(e === r - 1 && z < r - 1 ? c : faixa, a, b, z); } };
    barraca(1, 1, 3, c1, 4); const bx = W - 8; barraca(bx, 1, 3, c2, 2);
    for (const [x, y] of [[0, 0], [8, 0], [W - 1, 0], [0, 8], [W - 1, 8]]) k.poe('Chase_ArvoreNatalina_arvoreM', x, y, 0.1, 2, 'planta');
    // clareira de areia com fogueira e troncos em volta
    const fx = 6, fy = 10; for (const [x, y, w, d] of [[fx - 2, fy - 2, 6, 6]]) piso(k, 'seaside_c26_sand', x, y, w, d);
    k.poe('hween_c25_campfire', fx, fy, 0.2, 0, 'luz'); k.poe('country_log', fx, fy - 2, 0.2, 0, 'assento'); k.poe('country_log', fx - 2, fy, 0.2, 2, 'assento'); k.poe('country_log', fx, fy + 3, 0.2, 0, 'assento');
    // varal e mochilas
    k.poe('easter_c18_washline', 1, D - 3, 0.1, 0, 'movel');
    k.poe('seaside_c26_beachbagb', 8, 8, 0.2, 2, 'movel'); k.poe('ranch_c26_carrotsack', 3, 8, 0.1, 2, 'movel');
    // laguinho com pedras
    const lx = W - 7, ly = D - 6; piso(k, 'Atlanta_Japandi_Water', lx + 1, ly, 6, 6, 2); for (let x = lx + 1; x + 2 <= W; x += 2) k.poe('seasidehabblet_24', x, ly, 0.1, 4, 'pedra'); for (let y = ly; y + 2 <= D; y += 2) k.poe('seasidehabblet_24', lx, y, 0.1, 2, 'pedra');
    k.poe('easter_c20_fishingpole', lx + 1, ly + 3, 0.2, 2, 'movel'); for (const [x, y] of [[lx + 5, ly + 1], [lx + 1, D - 1]]) k.poe('easter_c22_tallgrass', x, y, 0.1, 2, 'planta');
  } });

  // ---------------- motel de estrada: dois andares com varanda corrida, escada, telha, letreiro com cama e seta, vagas e piscina
  E.obra('motel', { nome: 'Motel', genero: 'o', palavras: /\b(mote(?:l|is)|pousadas?|hoste(?:l|is))\b/, tam: [24, 15], min: [22, 15], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), B = bloco(k), W = k.W, D = k.D, w = Math.min(W - 8, 18), d = lim(D - 9, 6, 7), cor = p.cor || 'rosa', cl = outra(cor, 'branco', 'creme'), A = 5, H = 10;
    casca(v, 0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'cinza' : a % A === 4 ? cl : cor));
    // varanda corrida com pilares e viga, e escada do lado
    v.box(0, d, A - 1, w, 2, 1, (i, j) => (j === 1 ? cl : 'cinza')); v.box(0, d + 1, H - 1, w, 1, 1, cl);
    const vaos = Math.max(2, Math.round((w - 1) / 5)), pil = Array.from({ length: vaos + 1 }, (_, n) => Math.round(n * (w - 1) / vaos)); for (const x of pil) for (let a = 0; a < H - 1; a++) if (a !== A - 1) k.poe('bc_cylinder*' + N[cl], x, d + 1, a, 0, 'coluna');
    for (let a = 0; a < A - 1; a++) v.box(w + a, d, 0, 1, 2, A - 1 - a, (i, j, z) => (z === A - 2 - a ? cl : 'cinza'));
    // letreiro: cama no painel, seta de luzinhas apontando para os quartos
    const sx = W - 11, sz = 12; for (const i of [4, 8]) v.box(sx + i, 1, 0, 1, 1, sz, cl);
    frente(v, sx, 1, sz, ['BBBBBBBBBBB', 'BFFAFFFFFFB', 'BFAAFFFFFFB', 'BAAAAAAAAAB', 'BFAAFFFFFFB', 'BFFAFFFFFFB', 'BFFFFFFFFFB', 'BMFFFFFFFFB', 'BMWWFFFFFFB', 'BMWWVVVVVMB', 'BMMMMMMMMMB', 'BMFFFFFFFMB', 'BBBBBBBBBBB'], { A: 'amarelo', B: cl, F: outra(cor, 'azul', 'verde'), M: 'marrom', W: 'branco', V: 'vermelho' });
    v.flush();
    for (let n = 0; n < vaos; n++) { const a = pil[n], q = pil[n + 1] - a; for (const z of [0, A]) { k.poe(PORTA, a + 1, d, z, 4, 'porta'); k.poe(JANELA, a + 3, d, z + 1, 4, 'janela'); } for (let x = a + 1; x < a + q; x += 2) k.poe('bletstars_gs_grades', Math.min(x, a + q - 2), d + 1, A, 4, 'grade'); }
    for (const z of [1, A + 1]) k.poe(JANELA, w, (d >> 1) - 1, z, 2, 'janela');
    // telhado cobrindo a varanda e empena
    const t = d + 3; k.telhado(TELHA, 0, 0, H, w, t, 'duas', 0.5); for (let y = 1; y < t - 1; y++) { const e = Math.min(y, t - 1 - y) * 0.5; for (let z = H; z + 1 <= H + e; z++) B(cor, w - 1, y, z); if (e % 1) B(e < 1 ? cl : cor, w - 1, y, H + e - 1); }
    // calçada, vagas com carros e piscina
    const e = d + 3, px = w; piso(k, 'suelo_concreto', 0, d, w, 3); piso(k, GRAMA, w, 0, W - w, d); piso(k, 'suelo_concreto', w, d, W - w, 3); for (const x of [w + 1, w + 6]) k.poe('br_c25_arbusto', x, d - 2, 0.1, 4, 'planta');
    for (let x = 0; x < w; x += 5) { for (let y = e; y < D; y++) k.poe(CAL, x, y, 0, 2, 'linha'); const n = Math.min(4, w - x - 1); if (n > 1) piso(k, 'Habblet_HN_20', x + 1, e, n, D - e); else if (n) for (let y = e; y < D; y++) k.poe(CAL, x + 1, y, 0, 2, 'linha'); }
    k.poe('habblet_sportcar_01', 2, e + 1, 0.1, 4, 'rua'); k.poe('hween_c25_retrocar1', 12, e + 2, 0.1, 4, 'rua');
    const aw = W - px - 2, ay = e + 1, ad = D - ay - 1; for (let j = -1; j <= ad; j++) for (let i = -1; i <= aw; i++) if (i < 0 || j < 0 || i === aw || j === ad) k.poe(CAL, px + 1 + i, ay + j, 0.2, 2, 'linha'); for (let j = 0; j < ad; j += 2) for (let i = 0; i < aw; i += 2) k.poe('Atlanta_Japandi_Water', px + 1 + Math.min(i, aw - 2), ay + Math.min(j, ad - 2), 0.05, 2, 'agua');
    k.poe('hbt_summerbuoy', px + 3, ay + 1, 0.3, 2, 'rua');
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Veículos de rua: ambulância, viatura de polícia, moto e food truck. Todos de frente para +x, com a lateral (+y) à vista e as rodas no chão. */
(function (G) {
  'use strict';
  const E = G.Estudio;
  if (!E || !E.obra) return;
  const R = Math.round, VIDRO = 'azul claro', outra = (c) => (c === 'branco' ? 'cinza' : 'branco');
  const Vox = (k) => { const v = E.Vox(k), s = v.set; v.set = (x, y, z, c) => { if (c) s(x, y, z, c); }; return v; };
  // roda n×n sem quinas embutida na lateral; calota no miolo; as quinas viram a cor do vão
  const roda = (v, x, y, n, calota, vao) => { const r = (n - 1) / 2; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const d = Math.hypot(a - r, b - r); if (d > n / 2 + 0.05) { if (b < r) v.del(x + a, y, b); else v.set(x + a, y, b, vao); } else v.set(x + a, y, b, d <= n / 2 - 1.2 ? calota : 'preto'); } };
  // palavras de lugar que falam DE carro/moto, e não do veículo em si
  const LUGAR = '(?<!\\b(?:lojas?|oficinas?|garage(?:m|ns)|estacionamentos?|concessionarias?|vagas?|pistas?|corridas?|lava|pecas)[- ](?:(?:de|do|da|para|pra) )?)';

  // ---------------- ambulância: baú alto, cabine com para-brisa inclinado, faixa e cruz vermelhas, sirene
  E.obra('ambulancia', { nome: 'Ambulância', genero: 'a', palavras: /\b(ambulancias?|samu)\b/, tam: [15, 7], min: [14, 7], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), g = k.W >= 18 && k.D >= 9 ? 1 : 0, n = 4 + g, L = Math.min(k.W, 16 + 4 * g), d = 7 + 2 * g, x0 = (k.W - L) >> 1, y0 = (k.D - d) >> 1, m = d >> 1, f = L - 1;
    const cor = p.cor || 'branco', faixa = cor === 'vermelho' ? 'branco' : 'vermelho', fz = n, cap = n + 1, T = n + 5 + g, bau = f - 6 - g, cc = R(bau / 2), cz = fz + 3;
    v.box(x0, y0, 1, L, d, T, (i, j, a) => {
      const z = a + 1, lado = j === d - 1 || j === 0;
      const fim = z <= fz ? f : z === cap ? f - 1 : z < T - 1 ? f - 2 : f - 3; // capô curto e vidro inclinado
      if (z === T) return i > bau ? null : cor;
      if (i > Math.max(bau, fim)) return null;
      if (z === 1) return 'cinza';
      if (z === fz) return faixa;
      if (i === f) return z === fz - 1 ? (lado || j === 1 || j === d - 2 ? 'amarelo' : 'cinza') : cor;
      if (i > bau && z > cap && z < T - 1) { if (i === fim || (lado && i > bau + 1)) return VIDRO; }
      if (lado && Math.abs(i - cc) + Math.abs(z - cz) <= 1 && z < T) return faixa;
      return cor;
    });
    // cruz no teto, sirene sobre a cabine, rodas
    for (let i = -2; i <= 2; i++) { v.set(x0 + cc + i, y0 + m, T, faixa); v.set(x0 + cc, y0 + m + i, T, faixa); }
    for (let j = 1; j < d - 1; j++) v.set(x0 + bau, y0 + j, T + 1, j < m ? 'azul' : j === m ? 'cinza' : 'vermelho');
    for (const y of [y0, y0 + d - 1]) { for (const x of [1, f - n]) roda(v, x0 + x, y, n, 'branco', cor); v.set(x0, y, fz - 1, 'vermelho'); }
    v.flush();
  } });

  // ---------------- viatura: sedã preto e branco, escudo na porta e giroflex
  E.obra('viatura', { nome: 'Viatura de polícia', genero: 'a', palavras: /\b(viaturas?(?: (?:de|da) policia| policia(?:l|is))?|(?:carros?|veiculos?) d[ae] (?:policia(?: militar| civil)?|pm)|carros? policia(?:l|is))\b/, tam: [15, 7], min: [14, 7], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), g = k.W >= 18 && k.D >= 9 ? 1 : 0, n = 4 + g, L = Math.min(k.W, 16 + 3 * g), d = 7 + 2 * g, x0 = (k.W - L) >> 1, y0 = (k.D - d) >> 1, m = d >> 1, f = L - 1;
    const esc = p.cor && p.cor !== 'branco' ? p.cor : 'preto', cl = 'branco', B = n, jan = 2 + g, T = B + jan + 1, t0 = 2, t1 = f - 4 - g;
    v.box(x0, y0, 1, L, d, B, (i, j, a) => {
      const z = a + 1, lado = j === 0 || j === d - 1;
      if (z === B) { if ((i === f || i === 0) && lado) return null; if (lado && i > n && i < f - n) return cl; return i > f - 3 - g && i < f && Math.abs(j - m) === 1 ? 'cinza' : esc; }
      if (z === 1) return 'cinza';
      if (i === f) return z === B - 1 ? (lado || j === 1 || j === d - 2 ? 'amarelo' : 'preto') : Math.abs(j - m) < 2 ? cl : esc;
      return cl;
    });
    v.box(x0, y0 + 1, B + 1, L, d - 2, jan + 1, (i, j, a) => {
      const z = B + 1 + a, lado = j === 0 || j === d - 3, i0 = t0 + a, i1 = t1 - a;
      if (i < i0 || i > i1) return null;
      if (z === T) return cl;
      if (i === i1 || i === i0) return VIDRO;
      return lado && i !== R((t0 + t1) / 2) ? VIDRO : cl;
    });
    const gx = R((t0 + t1) / 2); for (let j = 1; j < d - 1; j++) v.set(x0 + gx, y0 + j, T + 1, j < m ? 'azul' : j === m ? cl : 'vermelho');
    const a0 = 1, a1 = f - n, meio = (a0 + n + a1 - 1) / 2; // meio da porta
    for (const y of [y0, y0 + d - 1]) {
      for (const x of [a0, a1]) roda(v, x0 + x, y, n, 'branco', cl);
      for (let i = a0 + n; i < a1; i++) { const q = Math.abs(i - meio); for (let z = 2; z <= 4; z++) if (q <= (z === 3 ? 1 : 0.5)) v.set(x0 + i, y, z, q < 0.5 && z === 3 ? 'azul' : 'amarelo'); }
      v.set(x0, y, B - 1, 'vermelho');
    }
    v.flush();
  } });

  // ---------------- moto: rodas em anel com raios, garfo, tanque, banco, motor, escapamento e descanso
  E.obra('moto', { nome: 'Moto', genero: 'a', palavras: new RegExp('\\b' + LUGAR + '(motos?|motocicletas?|motonetas?|lambretas?|vespas?|scooters?)\\b'), tam: [17, 7], min: [15, 7], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), cor = p.cor || 'vermelho', cl = outra(cor), L = Math.min(k.W, 19), x0 = (k.W - L) >> 1, c = k.D >> 1, f = L - 1, a = x0 + 3, b = x0 + f - 3, S = (x, y, z, q) => v.set(x, c + y, z, q);
    for (const cx of [a, b]) for (let i = -3; i <= 3; i++) for (let z = 0; z < 7; z++) { const h = Math.hypot(i, z - 3); if (h <= 3.35 && h > 2.3) S(cx + i, 0, z, 'preto'); else if (h <= 2.3 && (!i || z === 3)) S(cx + i, 0, z, h ? 'branco' : 'cinza'); }
    // motor com aletas, entre as rodas
    for (let x = a + 4; x <= b - 4; x++) for (let z = 1; z <= 6; z++) for (let y = -1; y <= 1; y++) S(x, y, z, z === 1 ? 'preto' : z === 5 ? 'branco' : 'cinza');
    // balança e escapamento do lado de cá
    for (let x = a; x <= a + 4; x++) S(x, 1, 3, 'cinza'); for (let x = a + 1; x <= b - 4; x++) S(x, 2, 1, x === a + 1 ? 'preto' : 'branco');
    // banco, rabeta e para-lama traseiro
    for (let y = -1; y <= 1; y++) { for (let x = a - 1; x <= a + 4; x++) S(x, y, 7, x < a + 1 ? cor : 'preto'); S(a - 2, y, 7, cor); S(a - 1, y, 8, 'preto'); } S(a - 3, 0, 7, cor); S(a - 3, 0, 6, 'vermelho');
    // tanque
    for (let x = a + 5; x <= b - 2; x++) for (let y = -1; y <= 1; y++) { S(x, y, 7, cor); S(x, y, 8, x === a + 5 && y ? null : cor); } for (let x = a + 4; x <= b - 4; x++) S(x, 0, 7, cor);
    // garfo, para-lama da frente, guidão e farol
    for (const y of [-1, 1]) [[0, 3], [0, 4], [-1, 5], [-1, 6], [-2, 7], [-2, 8]].forEach(([i, z]) => S(b + i, y, z, 'cinza'));
    for (const [i, z] of [[-1, 7], [0, 7], [1, 7], [2, 6]]) S(b + i, 0, z, cor);
    for (let y = -1; y <= 1; y++) S(b - 2, y, 9, 'cinza'); for (let y = -2; y <= 2; y++) S(b - 1, y, 10, Math.abs(y) > 1 ? 'preto' : 'cinza'); S(b - 1, 0, 8, 'preto'); S(b - 1, 0, 9, cor); S(b, 0, 9, 'amarelo'); S(b, 0, 8, 'cinza');
    S(a + 5, 2, 0, 'preto');
    v.flush();
  } });

  // ---------------- food truck: furgão com janela e balcão, toldo listrado, cardápio e o cachorro-quente gigante no teto
  E.obra('foodtruck', { nome: 'Food truck', genero: 'o', palavras: /\b(food ?trucks?|(?:carrinhos?|trailers?|barrac(?:a|as|ao)|furg(?:ao|oes)|kombis?) d[eo] (?:lanches?|cachorros?[- ]quentes?|hot ?dogs?)|dogueir[ao]s?|dogaos?)\b/, tam: [16, 10], min: [15, 9], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = Math.min(k.W, 20), x0 = (k.W - W) >> 1, d = k.D >= 12 ? 7 : 6, f = W - 1, n = 4, cor = p.cor || 'amarelo', cl = outra(cor), det = cor === 'vermelho' ? 'amarelo' : 'vermelho', bau = f - 4, T = 9;
    const j0 = 2, j1 = bau - 2;
    v.box(x0, 0, 1, W, d, T, (i, j, a) => {
      const z = a + 1, lado = j === d - 1, fim = z <= 4 ? f : z === 5 ? f - 1 : z <= 7 ? f - 2 : f - 2;
      if (i > bau && (z > 8 || i > fim)) return null;
      if (z === 1) return 'cinza'; if (z === T) return i === 0 || i === bau || lado || j === 0 ? cl : cor; if (z === 8 && i > bau) return cl;
      if (i === f) return z === 3 ? (j === 0 || lado ? 'branco' : 'cinza') : z === 4 ? cl : cor;
      if (i > bau) { if (z > 5) { if (i === fim) return lado || j === 0 ? cor : VIDRO; if (lado && i > bau + 0) return VIDRO; } return z === 4 ? cl : cor; }
      if (lado && z >= 5 && z <= 7 && i >= j0 && i <= j1) return null; // janela de atendimento
      if (j === d - 2 && z >= 5 && z <= 7 && i >= j0 && i <= j1) return z !== 5 ? 'cinza' : ['amarelo', 'vermelho', 'cinza'][i % 3]; // prateleira de molhos
      return z === 4 ? cl : cor;
    });
    for (const x of [1, f - n]) { roda(v, x0 + x, d - 1, n, 'branco', cor); roda(v, x0 + x, 0, n, 'branco', cor); }
    for (let i = j0 - 1; i <= j1 + 1; i++) { v.set(x0 + i, d, 4, 'marrom'); v.set(x0 + i, d, 8, (i + 20) % 2 ? det : 'branco'); }
    // cachorro-quente no teto: pão aberto, salsicha sobrando nas pontas e mostarda em zigue-zague
    const h0 = 0, h1 = bau, y = (d - 5) >> 1;
    for (let i = h0 + 1; i < h1; i++) for (let j = 0; j < 5; j++) { const pt = i === h0 + 1 || i === h1 - 1, b = j === 0 || j === 4; if (pt && b) continue; v.set(x0 + i, y + j, T + 1, 'laranja'); if (b) v.set(x0 + i, y + j, T + 2, 'laranja'); }
    for (let i = h0; i <= h1; i++) for (let j = 1; j < 4; j++) { const pt = i === h0 || i === h1; if (pt && j !== 2) continue; v.set(x0 + i, y + j, T + 2, 'vermelho'); if (!pt) v.set(x0 + i, y + j, T + 3, j === [1, 2, 3, 2][i % 4] && i > 1 && i < h1 - 1 ? 'amarelo' : 'vermelho'); }
    v.flush();
    const poe = (c, x, yy, z, r, gr) => { if (k.tem(c) && x < k.W && yy < k.D) k.poe(c, x, yy, z, r, gr); };
    poe('Hellsinore_Culinaria_42', x0 + j0, d, 5, 4, 'comida'); poe('br_c25_comidasbr', x0 + j1, d, 5, 4, 'comida');
    const ym = k.D - 2; for (const x of [1, W - 5]) { poe('bobbassa_swd_plastictable', x0 + x + 1, ym, 0, 4, 'mesa'); poe('gracie_24_stool_01', x0 + x, ym, 0, 2, 'banco'); poe('gracie_24_stool_01', x0 + x + 2, ym, 0, 6, 'banco'); }
    poe('hbt_summerparasol', x0 + W - 4, ym + 1, 0, 4, 'mesa'); poe('bobbassa_swd_menuboard', x0 + (W >> 1) - 1, ym, 0, 4, 'placa'); poe('Habblet_HN_16', x0 + W - 1, d, 0, 4, 'rua');
  } });

  // "carro de polícia" e "carrinho de cachorro quente" precisam ser lidos antes de carro, delegacia e lanchonete: vão para o começo da lista
  const O = E.OBRAS, antes = ['viatura', 'foodtruck']; if (O && antes.every((t) => O[t])) { const l = Object.entries(O); l.sort((a, b) => antes.includes(b[0]) - antes.includes(a[0])); for (const [t] of l) delete O[t]; for (const [t, o] of l) O[t] = o; }
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
