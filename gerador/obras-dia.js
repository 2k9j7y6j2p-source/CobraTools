/* Lojas de rua com símbolo grande: pizzaria, barbearia, floricultura e pet shop.
   Cada uma tem volume e telhado próprios; todas fechadas, porta no chão, calçada na frente. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, PORTA = 'br_c25_portabrasileira', JANELA = 'Habblet_MR_06', VIDRO = 'azul claro', CH = 0.3;
  const acha = (k, l) => l.find((c) => k.tem(c));
  // desenho em letras na parede da frente (+y): linha 0 em cima, z = altura da linha de baixo
  const frente = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x + i, y, z + des.length - 1 - r, cor[c]); }));
  const calcada = (k, d) => { const x0 = k.W % 2; for (const [y, r] of [[d, 0], [d + 2, 4]]) { if (x0) k.chao('urban_sidewalk', 0, y, 2, 2, r); k.chao('urban_sidewalk', x0, y, k.W - x0, 2, r); } };
  const toldos = (k, l, x0, x1, y, z) => { let n = 0; for (let x = x0; x + 1 <= x1; x += 2) k.poe(l[n++ % l.length], x, y, z, 4, 'toldo'); };
  const janelasLado = (k, x, y0, y1, z) => { for (let y = y0; y + 1 <= y1; y += 3) k.poe(JANELA, x, y, z, 2, 'janela'); };
  const sobre = (k, c, x, y, z, rot) => k.poe(c, x, y, z, rot == null ? 4 : rot, 'enfeite');

  // ---------------- pizzaria: casa baixa de telha de barro, pizza gigante em pé na platibanda, forno de lenha com chaminé ao lado
  E.obra('pizzaria', { nome: 'Pizzaria', genero: 'a', palavras: /\b(pizzarias?|pizzas?|cantinas? italianas?)\b/, tam: [12, 11], min: [12, 10], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W - 3, d = k.D - 4, H = 6, cor = p.cor || 'creme', px = Math.floor((w - 9) / 2), cx = w >> 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => { const n = j === d - 1 ? i / w : 1; if (a === 0) return 'marrom'; if (a === H - 1) return n < 0.34 ? 'verde' : n < 0.67 ? 'branco' : 'vermelho'; return cor; });
    v.box(0, d - 1, H, w, 1, 1, 'marrom');
    const pizza = ['..MMMMM..', '.MAAAAAM.', 'MAVVAAAAM', 'MAVVAAVVM', 'MAAAGAVVM', 'MAAGAAAAM', 'MAAAVVAAM', '.MAAVVAM.', '..MMMMM..'].map((l, r) => [...l].map((c, i) => { const a = i - 4, b = 4 - r; return a >= 1 && b >= a ? '.' : c; }).join(''));
    frente(v, px, d - 1, H + 1, pizza, { M: 'laranja', A: 'amarelo', V: 'vermelho', G: 'verde' });
    // forno de tijolo: base, boca com fogo, cúpula e chaminé encostada na casa
    const fy = d - 4; v.box(w, fy, 0, 3, 4, 3, (i, j, a) => (j === 3 && i === 1 && a > 0 ? (a === 1 ? 'laranja' : 'preto') : a === 0 ? 'cinza' : (i + j + a) % 2 ? 'vermelho' : 'marrom'));
    v.box(w, fy, 3, 3, 4, 1, 'vermelho'); v.box(w, fy + 1, 4, 2, 2, 1, 'marrom');
    v.box(w, fy, 4, 1, 1, 7, (i, j, a) => (a === 6 ? 'cinza' : a % 2 ? 'vermelho' : 'marrom'));
    // empena e telhado de barro
    const r = d - 1; for (let y = 0; y < r; y++) { const q = Math.floor(Math.min(y, r - 1 - y) * 0.5); for (let a = 0; a < q; a++) v.set(w - 1, y, H + a, cor); }
    v.flush(); k.telhado('br_c25_telhabaixa', 0, 0, H, w, r, 'duas', 0.5);
    calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    k.poe(JANELA, cx - 3, d, 1, 4, 'janela'); k.poe(JANELA, cx + 2, d, 1, 4, 'janela');
    toldos(k, ['bobbassa_swd_redtarpaulin', 'bobbassa_swd_whitetarpaulin'], w % 2, w - 1, d, 3.2);
    const mesa = 'bobbassa_swd_plastictable', cad = 'bobbassa_swd_redchair';
    for (const x of [0, k.W - 4]) { const y = d + 2; k.poe(cad, x, y, CH, 2, 'mesa'); k.poe(mesa, x + 1, y, CH, 4, 'mesa'); k.poe(cad, x + 2, y, CH, 6, 'mesa'); sobre(k, 'Hellsinore_Culinaria_32', x + 1, y, CH + k.sobe(mesa)); }
    k.poe('BW_CestoLegna', k.W - 1, d, CH, 0, 'rua');
  } });

  // ---------------- barbearia: sobrado com telhado de quatro águas, bigode no letreiro, tesoura na lateral e poste listrado na calçada
  E.obra('barbearia', { nome: 'Barbearia', genero: 'a', palavras: /\b(barbearias?|barbeiros?|barber ?shops?)\b/, tam: [13, 11], min: [12, 11], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W - 1, d = k.D - 4, H = 11, cor = p.cor || 'azul', cx = w >> 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => { if (a === 0) return 'cinza'; if (a === 4 || a === H - 1) return 'branco'; if (j === d - 1 && a > 4) return i === 0 || i === w - 1 ? cor : 'creme'; return cor; });
    frente(v, Math.max(cx - 4, Math.min(2, w - 10)), d - 1, 6, ['X.......X', 'XX.XXX.XX', 'XXXXXXXXX', '.XXX.XXX.'], { X: 'preto' });
    // poste de barbeiro: listras em espiral que dobram a quina
    const L = ['vermelho', 'vermelho', 'branco', 'branco', 'azul', 'azul', 'branco', 'branco'], py = k.D - 3; v.box(0, py, 0, 3, 3, 1, 'cinza');
    v.box(0, py, 1, 3, 3, 7, (i, j, a) => { const u = j === 2 ? i : 4 - j; return L[(a + 16 - u) % 8]; }); v.box(0, py, 8, 3, 3, 1, 'cinza'); v.disc(1, py + 1, 9, 1, 'cinza'); v.set(1, py + 1, 10, 'branco');
    v.flush(); calcada(k, d);
    const t = acha(k, ['nify_toit_noir_chalet', 'br_c25_telhabaixa']); for (let y = 0; y <= d; y++) for (let x = 0; x <= w; x++) { const ex = Math.min(x, w - x), ey = Math.min(y, d - y); k.poe(t, x, y, H + Math.min(ex, ey) * 0.5, ey <= ex ? 4 : 2, 'telhado'); }
    k.poe(PORTA, cx, d, CH, 4, 'porta'); k.poe(JANELA, cx - 3, d, 1, 4, 'janela'); k.poe(JANELA, cx + 2, d, 1, 4, 'janela');
    janelasLado(k, w, 1, d - 2, 1); janelasLado(k, w, 1, d - 2, 6); k.poe('es_bench', k.W - 4, k.D - 2, CH, 4, 'rua'); k.poe('babyboo_23_plant_02_01', w - 1, d, CH, 4, 'rua');
  } });

  // ---------------- floricultura: casinha de telha verde com flor gigante e estufa de vidro em arco ao lado
  E.obra('floricultura', { nome: 'Floricultura', genero: 'a', palavras: /\b(floriculturas?|floristas?|lojas? de flor(?:es)?)\b/, tam: [13, 11], min: [12, 10], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), ew = 5, w = k.W - ew, d = k.D - 4, H = 5, cor = p.cor || 'branco', cx = w >> 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'marrom' : a === H - 1 ? 'verde' : cor));
    const pet = cor === 'rosa' ? 'vermelho' : 'rosa'; v.box(0, d - 1, H, w, 1, 1, 'verde');
    frente(v, cx - 3, d - 1, H + 1, ['.PP.PP.', 'PPPRPPP', 'PPAAAPP', '.RAAAR.', 'PPAAAPP', 'PPPRPPP', '.PPGPP.', 'G..G..G', '.GGGGG.', '...G...'], { P: pet, R: 'violeta', A: 'amarelo', G: 'verde' });
    // estufa: vidro com caixilho branco e folhagem por dentro, teto em arco
    const e0 = 1, ed = d - 1, pl = (a, z, n) => (z === 1 ? 'verde' : z === 2 ? ['verde', 'rosa', VIDRO, 'amarelo', 'verde', VIDRO][(a * 5 + n) % 6] : VIDRO);
    v.box(w, e0, 0, ew, ed, 5, (i, j, a) => { const f = j === ed - 1, q = f ? i : j; if (a === 0) return 'marrom'; return (f ? q % (ew - 1) === 0 : q % 3 === 2) || a === 4 ? 'branco' : pl(q, a, f ? 1 : 3); });
    v.box(w, e0, 5, ew - 1, ed, 1, (i, j) => (j % 3 === 2 ? 'branco' : VIDRO)); v.box(w + 1, e0, 6, ew - 3, ed, 1, (i, j) => (j % 3 === 2 ? 'branco' : VIDRO));
    const r = d - 1; for (let y = 0; y < r; y++) { const q = Math.floor(Math.min(y, r - 1 - y) * 0.5); for (let a = 0; a < q; a++) v.set(w - 1, y, H + a, cor); }
    // bancada de flores na calçada
    const by = d + 2; v.box(0, by, 0, 3, 1, 1, 'marrom'); v.box(k.W - 5, by, 0, 4, 1, 1, 'marrom');
    v.flush(); k.telhado(acha(k, ['nify_toit_vert_chalet', 'br_c25_telhabaixa']), 0, 0, H, w, r, 'duas', 0.5);
    calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta'); k.poe(JANELA, cx - 3, d, 1, 4, 'janela'); k.poe(JANELA, cx + 2, d, 1, 4, 'janela');
    toldos(k, ['bobbassa_swd_greentarpaulin'], w % 2, w - 1, d, 3.2);
    const F = ['belmondfolasade_flowers', 'kasja_sghibli_shrub', 'belmondfolasade_flowers', 'drinky_23_plant_01'];
    [0, 1, 2].forEach((x, i) => sobre(k, F[i], x, by, 1)); [0, 1, 2, 3].forEach((x, i) => sobre(k, F[(i + 1) % 4], k.W - 5 + x, by, 1));
    k.poe('jungle_c16_bush', w, d, CH, 0, 'flor'); k.poe('jungle_c16_bush', w + 2, d, CH, 0, 'flor'); k.poe('babyboo_23_plant_02_01', k.W - 1, d, CH, 4, 'flor');
    k.poe('pink_plants', 0, by + 1, CH, 4, 'flor'); k.poe('belmondfolasade_flowers', 1, by + 1, CH, 4, 'flor'); k.poe('pink_plants', 2, by + 1, CH, 4, 'flor'); k.poe('belmondfolasade_flowers', k.W - 4, by + 1, CH, 4, 'flor'); k.poe('belmondfolasade_flowers', k.W - 2, by + 1, CH, 4, 'flor');
    k.poe('kasja_g2_wateringcan', 4, by + 1, CH, 4, 'flor');
  } });

  // ---------------- pet shop: fachada com orelhinhas de gato e pata gigante, telhado roxo com cumeeira para o fundo
  E.obra('petshop', { nome: 'Pet shop', genero: 'o', palavras: /\b(petshops?|pet[- ]shops?|veterinari[ao]s?)\b/, tam: [12, 11], min: [11, 10], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W - 1, d = k.D - 4, H = 8, T = 12, cor = p.cor || 'amarelo', pata = cor === 'roxo' || cor === 'violeta' ? 'branco' : 'roxo', cx = w >> 1;
    v.box(0, 0, 0, w, d - 1, H, (i, j, a) => (a === 0 ? pata : a === H - 1 ? 'branco' : a === 4 ? pata : cor));
    v.box(0, d - 1, 0, w, 1, T, (i, j, a) => (a === 0 ? pata : cor));
    frente(v, cx - 4, d - 1, 4, ['..XX.XX..', '..XX.XX..', 'XX.....XX', 'XX.XXX.XX', '..XXXXX..', '.XXXXXXX.', '.XXXXXXX.'], { X: pata });
    const or = { X: cor, R: cor === 'rosa' ? 'branco' : 'rosa' }; frente(v, 0, d - 1, T, ['X...', 'XX..', 'XRX.', 'XRRX'], or); frente(v, w - 4, d - 1, T, ['...X', '..XX', '.XRX', 'XRRX'], or);
    v.flush(); const t = acha(k, ['nify_toit_violet_chalet', 'br_c25_telhabaixa']); for (let x = 0; x <= w; x++) for (let y = 0; y < d - 1; y++) k.poe(t, x, y, H + Math.min(x, w - x) * 0.5, 2, 'telhado');
    calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta'); k.poe(JANELA, cx - 3, d, 1, 4, 'janela'); k.poe(JANELA, cx + 2, d, 1, 4, 'janela'); janelasLado(k, w, 1, d - 2, 1);
    k.poe('Habblet_isapetshop_11', 0, d + 1, CH, 4, 'pet'); k.poe('Cachorrinho_Animalia', 1, d + 2, CH, 4, 'pet'); k.poe('br_c25_caramelodog', 3, d + 3, CH, 0, 'pet'); k.poe('hbt_summerbuoy', 5, d + 3, CH, 4, 'pet');
    k.poe('hc26_4', k.W - 5, d + 2, CH, 0, 'pet'); k.poe('Habblet_CC_31', k.W - 3, d + 3, CH, 4, 'pet'); k.poe('Habblet_isapetshop_11', k.W - 1, d + 1, CH, 4, 'pet'); sobre(k, 'br_c25_parrot', k.W - 1, d + 1, CH + 1.9, 0);
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Obras de serviço: quartel de bombeiros, oficina mecânica, fábrica e rodoviária.
   Prédios fechados em blocos; veículos, letreiros e portões também em blocos, para ler de longe. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, lim = (v, a, b) => Math.max(a, Math.min(b, v)), PORTA = 'br_c25_portabrasileira', VIDRO = 'azul claro';
  const acha = (k, l) => l.find((c) => k.tem(c));
  const porta = (k, x, y) => k.poe(PORTA, x, y, 0, 4, 'porta');
  // asfalto só onde nada pisa: evita vão debaixo de roda e de mobi
  const asfalto = (k, v, x, y, w, d) => { const c = acha(k, ['bump_road']); if (!c) return; for (let j = y; j + 2 <= y + d; j += 2) for (let i = x; i + 2 <= x + w; i += 2) if (![[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => v.has(i + a, j + b, 0))) k.poe(c, i, j, 0, 2, 'piso'); };
  // desenho em pontos na fachada y: linhas de cima para baixo, '#' pinta
  const desenho = (v, x, y, z, linhas, cores) => linhas.forEach((l, a) => [...l].forEach((ch, i) => { if (cores[ch]) v.set(x + i, y, z + linhas.length - 1 - a, cores[ch]); }));
  const N193 = ['.#..###.###', '##..#.#...#', '.#..###.###', '.#....#...#', '###.###.###'];
  const CHAVE = ['##.......##.', '.##.....#..#', '..#######..#', '.##.....#..#', '##.......##.'];
  // laje com mureta: piso cinza e beirada na cor
  const mureta = (v, x, y, z, w, d, c) => { for (let i = 0; i < w; i++) { v.set(x + i, y, z, c); v.set(x + i, y + d - 1, z, c); } for (let j = 0; j < d; j++) { v.set(x, y + j, z, c); v.set(x + w - 1, y + j, z, c); } };
  // portão de enrolar: lâminas alternadas, moldura e faixa de vidro
  const portao = (v, x, y, w, h, a, b, moldura, vidro) => { for (let i = -1; i <= w; i++) for (let z = 0; z <= h; z++) v.set(x + i, y, z, i < 0 || i === w || z === h ? moldura : z === vidro ? VIDRO : z % 2 ? a : b); };
  const relogio = (f, a) => { const d = Math.abs(f - 2); if (d === 2 && (a === 0 || a === 4)) return null; return (d === 0 && a >= 2) || (f === 3 && a === 2) ? 'preto' : 'branco'; };

  E.obra('bombeiros', { nome: 'Quartel de bombeiros', genero: 'o', palavras: /\b(bombeiros?|corpo de bombeiros|quart(?:el|eis)(?: d[eo]s? bombeiros?)?)\b/, tam: [20, 17], min: [18, 15], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, cor = p.cor || 'vermelho', cl = cor === 'branco' ? 'vermelho' : 'branco', d = k.D - 6, H = 12, T = 5, gx = T, gw = W - T, g = Math.floor((gw - 3) / 2);
    // garagem com dois portões e o 193 em cima
    v.box(gx, 0, 0, gw, d, H, (i, j, a) => { if (a === H - 1 && i < gw - 1 && j < d - 1) return 'cinza'; if (a === 0) return 'cinza'; if (i === gw - 1 && j !== d - 1) return j % 3 !== 0 && j > 0 && (a === 2 || a === 3 || a === 7 || a === 8) ? VIDRO : cor; return cor; });
    portao(v, gx + 1, d - 1, g, 5, 'cinza', 'branco', 'amarelo', 3); portao(v, gx + 2 + g, d - 1, g, 5, 'cinza', 'branco', 'amarelo', 3);
    desenho(v, gx + ((gw - 11) >> 1), d - 1, 6, N193, { '#': cl });
    mureta(v, gx, 0, H, gw, d, cl); v.box(gx + 3, 2, H, 3, 2, 1, 'branco'); v.box(gx + gw - 6, 2, H, 3, 3, 1, VIDRO);
    // torre de treino
    const ty = d - T, A = H + 8; v.box(0, 0, 0, T, ty, 6, (i, j, a) => (a === 5 ? (j === 0 || i === 0 ? cl : 'cinza') : cor));
    v.box(0, ty, 0, T, T, A, (i, j, a) => { const f = j === T - 1 ? i : i === T - 1 ? j : -1; if (a === 0) return 'cinza'; if (a % 5 === 0) return cl; return f > 0 && f < 4 && a > 5 && a % 5 > 1 && a % 5 < 4 ? 'preto' : cor; });
    v.box(0, ty, A, T, T, 1, cl); v.box(1, ty + 1, A + 1, 3, 3, 1, cor); v.box(2, ty + 2, A + 2, 1, 1, 1, 'amarelo');
    // caminhão: rodas, cabine à direita, escada em cima
    const L = 10, cx = W - L - 1, cy = k.D - 3; v.box(cx, cy, 0, L, 3, 1, (i) => (i === 1 || i === 2 || i === 7 ? 'preto' : i === L - 1 ? 'branco' : 'vermelho'));
    v.box(cx, cy, 1, L, 3, 2, (i, j, a) => { if (i === L - 1) return a === 0 ? (j === 1 ? 'cinza' : 'amarelo') : VIDRO; if (a === 0) return i < 6 ? 'branco' : 'vermelho'; return i === 7 || i === 8 ? VIDRO : i < 6 && i % 3 === 1 ? 'cinza' : 'vermelho'; });
    v.box(cx, cy, 3, L, 3, 1, 'vermelho'); v.box(cx, cy, 4, L - 1, 3, 1, (i, j) => (j !== 1 || i % 3 === 0 ? 'branco' : 'vermelho')); v.box(cx + L - 1, cy, 4, 1, 3, 1, (i, j) => (j === 1 ? 'branco' : 'azul'));
    v.flush(); porta(k, 2, d); asfalto(k, v, W % 2, d + 1, W - W % 2, k.D - d - 1);
  } });

  E.obra('oficina', { nome: 'Oficina mecânica', genero: 'a', palavras: /\b(oficinas?(?: (?:mecanicas?|de carros?))?|mecanic[ao]s?|borracharias?|borracheiros?)\b/, tam: [15, 13], min: [14, 12], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, cor = p.cor || 'azul', cl = cor === 'branco' ? 'azul' : 'branco', d = k.D - 5, H = 6, gx = W - 8;
    v.box(0, 0, 0, W, d, H, (i, j, a) => { if (a === H - 1 && i < W - 1 && j < d - 1) return 'cinza'; if (a === 0 || a === H - 1) return cor; if (i === W - 1 && j > 0 && j < d - 1) return j % 3 && (a === 2 || a === 3) ? VIDRO : 'creme'; return 'creme'; });
    portao(v, gx, d - 1, 6, 4, 'branco', 'cinza', cor === 'amarelo' ? 'preto' : 'amarelo', -1);
    v.box(gx - 3, d - 1, 2, 2, 1, 2, VIDRO);
    mureta(v, 0, 0, H, W, d, cor);
    const sx = (W - 14) >> 1; v.box(sx, d - 1, H, 14, 1, 7, (i, j, a) => cor); desenho(v, sx + 1, d - 1, H + 1, CHAVE, { '#': cl });
    v.box(2, 2, H, 2, 2, 2, 'branco'); v.box(W - 4, 2, H, 2, 3, 1, VIDRO);
    // elevador de duas colunas com o carro no alto
    const ex = W - 6, ey = d + 2; v.box(ex + 2, d + 1, 0, 1, 1, 4, 'amarelo'); v.box(ex + 2, k.D - 1, 0, 1, 1, 4, 'amarelo'); v.box(ex + 1, ey, 0, 2, 2, 2, (i, j, a) => (a ? 'amarelo' : 'cinza'));
    v.flush(); porta(k, 2, d); // pneus empilhados: cilindro escuro com disco preto em cima
    for (const [x, y, h] of [[4, d, 2], [5, d, 1], [4, d + 1, 1]]) { for (let a = 0; a < h; a++) { k.poe('bc_cylinder*13', x, y, a, 0, 'rua'); k.poe('lb_rondorang', x, y, a + 1, 0, 'rua'); } }
    k.poe('habblet_sportcar_01', ex, ey, 2, 2, 'movel'); k.poe('W2_Barril_de_oleo', W - 1, d, 0, 2, 'rua'); k.poe('bump_tottero', ex - 1, k.D - 1, 0, 0, 'rua');
    asfalto(k, v, W % 2, d + 1, W - W % 2, k.D - d - 1);
  } });

  E.obra('fabrica', { nome: 'Fábrica', genero: 'a', palavras: /\b(fabricas?|industrias?|usinas?)\b/, tam: [22, 16], min: [19, 15], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, cor = p.cor && p.cor !== 'preto' ? p.cor : 'laranja', d = k.D - 4, n = Math.floor((W - 6) / 4), bw = n * 4, H = 6, y0 = 4;
    v.box(0, 0, 0, bw, d, H, (i, j, a) => { if (a === 0 || a === H - 1) return a ? 'branco' : 'cinza'; const f = j === d - 1 ? i : j; return f > 0 && f % 4 !== 0 && (a === 2 || a === 3) ? VIDRO : cor; });
    // dentes de serra: rampa subindo para a direita e vidraça em pé
    for (let t = 0; t < n; t++) for (let i = 0; i < 4; i++) { const x = t * 4 + i; v.box(x, y0, H, 1, d - y0, i, (q, j, z) => (i === 3 && j > 0 && j < d - y0 - 1 && j % 3 ? VIDRO : cor)); for (let y = y0; y < d; y++) k.poe('bc_wedge' + k.cor(cor).replace('bc_block_1', ''), x, y, H + i, 6, 'telhado'); }
    // chaminés
    for (const [x, h] of [[2, 25], [8, 21]]) { for (let z = H; z < h; z++) v.disc(x, 1, z, 2, (a, b) => z === h - 1 ? (a || b ? 'branco' : 'preto') : Math.floor((h - 2 - z) / 3) % 2 ? 'branco' : 'vermelho'); }
    // tanques
    for (const [y, h] of [[2, 9], [8, 7]]) { for (let z = 0; z < h; z++) v.disc(W - 3, y, z, 5, z % 3 === 2 ? 'cinza' : 'branco'); v.disc(W - 3, y, h, 2, 'cinza'); v.box(bw, y, 4, W - 5 - bw, 1, 1, 'amarelo'); }
    // porta de carga com doca
    const gx = bw - 6; portao(v, gx, d - 1, 4, 4, 'branco', 'cinza', 'amarelo', -1);
    v.flush(); porta(k, 2, d); for (const [x, y, z] of [[bw - 1, d, 0], [bw, d, 0], [bw, d + 1, 0], [bw, d, 1]]) k.poe('Atlanta_Japandi_Crate', x, y, z, 2, 'rua');
    for (const [x, y] of [[W - 1, d], [W - 2, d], [W - 1, d + 1]]) k.poe('W2_Barril_de_oleo', x, y, 0, 2, 'rua'); asfalto(k, v, 0, d + 2, W, 2);
  } });

  E.obra('rodoviaria', { nome: 'Rodoviária', genero: 'a', palavras: /\b(rodoviarias?|termina(?:l|is) (?:de onibus|rodoviarios?))\b/, tam: [24, 16], min: [20, 15], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W - 1, cor = p.cor || 'azul', d = k.D - 8, H = 9, mx = W >> 1;
    v.box(0, 0, 0, W, d, H, (i, j, a) => { if (a === H - 1) return i < W - 1 && j < d - 1 ? 'cinza' : 'branco'; if (a === 0) return 'cinza'; const f = j === d - 1 ? (i > mx ? W - 1 - i : i) : j; return f % 4 !== 0 && (j === d - 1 || f < d - 1) && a !== 4 && a !== 5 && a !== 1 ? VIDRO : a === 4 || a === 5 ? cor : 'branco'; });
    mureta(v, 0, 0, H, W, d, 'branco'); for (const x of [2, W - 6]) { v.box(x, 2, H, 4, 2, 1, VIDRO); } v.box(6 + 1, 1, H, 1, 2, 1, 'branco');
    // torre do relógio
    v.box(mx - 3, d - 4, 0, 7, 4, H + 6, (i, j, a) => (a === H + 5 ? 'branco' : cor)); for (let f = 0; f < 5; f++) for (let a = 0; a < 5; a++) { const c = relogio(f, a); if (c) v.set(mx - 2 + f, d - 1, H - 0 + a, c); }
    // plataforma coberta
    v.box(0, d, 0, W, 4, 1, (i, j) => (j === 3 ? 'amarelo' : 'cinza')); for (let x = 1; x < W; x += Math.floor((W - 3) / 3)) v.box(x, d + 2, 1, 1, 1, 3, 'branco');
    v.box(0, d, 4, W, 4, 1, (i, j) => (j === 3 || i === W - 1 ? cor : i % 3 === 1 ? VIDRO : 'branco'));
    // ônibus
    const L = 12, bx = W - L, by = k.D - 3; v.box(bx, by, 0, L, 3, 1, (i) => (i === 2 || i === 3 || i === 8 ? 'preto' : i === L - 2 ? VIDRO : 'branco')); v.box(bx, by, 1, L, 3, 3, (i, j, a) => { if (i === L - 1) return a === 0 ? (j === 1 ? 'branco' : 'amarelo') : a === 1 ? VIDRO : 'laranja'; if (i === L - 2 && a < 1) return VIDRO; return a === 1 ? (i % 4 === 1 ? 'branco' : VIDRO) : a === 0 ? 'laranja' : 'branco'; }); v.box(bx + 3, by + 1, 4, 3, 1, 1, 'cinza');
    v.flush(); k.poe(PORTA, W, d >> 1, 0, 2, 'porta'); for (const x of [3, W - 6]) k.poe('es_bench', x, d + 2, 1, 4, 'rua'); asfalto(k, v, 0, d + 4, W, 4);
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Rua: ônibus, caminhão, avião e banca de jornal. Veículos em blocos, com a frente e a lateral viradas para a câmera e as rodas no chão. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, R = Math.round, VIDRO = 'azul claro', PORTA = 'br_c25_portabrasileira';
  const acha = (k, l) => l.find((c) => k.tem(c)), outra = (c) => (c === 'branco' ? 'cinza' : 'branco');
  // roda redonda de 4 blocos na lateral, a partir de x: pneu preto, calota clara, sem quinas embaixo; as de cima são do para-lama
  const roda = (v, x, y, lama) => { for (let a = 0; a < 4; a++) for (let z = 0; z < 4; z++) { const q = a === 0 || a === 3; if (q && z === 0) v.del(x + a, y, z); else v.set(x + a, y, z, q && z === 3 ? lama : !q && (z === 1 || z === 2) ? 'branco' : 'preto'); } };

  E.obra('onibus', { nome: 'Ônibus', genero: 'o', palavras: /\b(?<!\b(?:pontos?|paradas?|terminal|terminais|estacao|estacoes|garagem|abrigos?) (?:de |do )?)(onibus(?! espacia)(?: urbanos?| de viagem)?)\b/, tam: [20, 7], min: [15, 6], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), L = k.W, d = Math.min(6, k.D - 1) - (k.D > 6 ? 1 : 0), y0 = (k.D - d) >> 1, y1 = y0 + d - 1, cor = p.cor || 'azul', sec = outra(cor), f = L - 8, t = 2, meio = L >= 18 ? R((L - 4) / 2) : -9;
    const portaEm = (i) => i === L - 4 || i === L - 3 || i === meio || i === meio + 1;
    v.box(1, y0 + 1, 0, L - 2, d - 2, 1, 'preto');
    v.box(0, y0, 1, L, d, 6, (i, j, a) => {
      const z = a + 1;
      if (i === L - 1) { const q = j === 0 || j === d - 1; if (z === 1) return 'cinza'; if (z === 2) return q ? 'amarelo' : 'preto'; if (z === 6) return q ? cor : j % 2 ? 'laranja' : 'preto'; return z === 3 ? cor : q ? cor : VIDRO; }
      if (j === d - 1 || j === 0) { if (portaEm(i)) return z === 1 ? 'amarelo' : z === 6 ? 'preto' : VIDRO; if (z === 3) return sec; if ((z === 4 || z === 5) && i > 0 && i % 4 !== 1 && !(portaEm(i - 1) || portaEm(i + 1))) return VIDRO; }
      return cor;
    });
    v.box(1, y0, 7, L - 2, d, 1, (i, j) => (j === 0 || j === d - 1 ? cor : sec)); v.box(R(L * 0.3), y0 + 1, 8, 5, d - 2, 1, (i) => (i === 2 ? 'preto' : 'cinza'));
    for (const x of [t, f]) for (const y of [y0, y1]) roda(v, x, y, cor);
    v.flush();
  } });

  E.obra('caminhao', { nome: 'Caminhão', genero: 'o', palavras: /\b(caminh(?:ao|oes)(?: (?:bau|de carga|de mudanca))?|carretas?)\b/, tam: [18, 7], min: [14, 6], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), L = k.W, d = Math.min(6, k.D - 1) - (k.D > 6 ? 1 : 0), y0 = (k.D - d) >> 1, y1 = y0 + d - 1, cor = p.cor || 'vermelho', sec = outra(cor), b = L - 7, c = L - 6;
    v.box(0, y0 + 1, 0, L - 1, d - 2, 2, 'preto'); v.box(b, y0 + 1, 1, 1, d - 2, 2, 'preto');
    // baú: quadro cinza, laterais claras, faixa inclinada
    v.box(0, y0, 2, b, d, 7, (i, j, a) => { if (a === 0) return 'cinza'; if (a === 6 || i === 0 || i === b - 1) return sec; if (j !== d - 1 && j !== 0) return sec; const s = i + a; return s > b - 3 ? cor : s === b - 4 ? 'amarelo' : a === 2 || a === 3 ? (s === b - 5 ? sec : cor) : sec; });
    v.box(0, y0 + 1, 8, b, d - 2, 1, (i) => (i % 4 === 3 ? 'cinza' : sec));
    for (let x = 5; x < b; x++) for (const y of [y0, y1]) v.set(x, y, 1, 'cinza');
    // cabine
    v.box(c, y0, 1, 6, d, 6, (i, j, a) => {
      const z = a + 1, q = j === 0 || j === d - 1;
      if (i === 5) { if (z === 1) return 'cinza'; if (z === 2) return q ? 'amarelo' : 'preto'; if (z === 3) return cor; return z === 6 || q ? cor : VIDRO; }
      if (q && (z === 4 || z === 5) && i > 1 && i < 5) return VIDRO; return cor;
    });
    v.box(c, y0 + 1, 7, 3, d - 2, 1, cor); v.box(c, y0 + 1, 8, 1, d - 2, 1, cor);
    v.box(b, y1 - 1, 3, 1, 1, 7, (i, j, a) => (a === 6 ? 'preto' : 'cinza'));
    for (const y of [y0, y1]) { for (const x of b > 9 ? [1, 5] : [2]) roda(v, x, y, 'cinza'); roda(v, L - 5, y, cor); }
    v.flush();
  } });

  E.obra('aviao', { nome: 'Avião', genero: 'o', palavras: /\b(?<!\b(?:porta|lava|lava a)[- ])(avi(?:ao|oes)(?: comercia(?:l|is)| de passageiros?)?|aeronaves?|jat(?:o|inho)s?(?! (?:de |d')))\b/, tam: [26, 26], min: [20, 20], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), D = Math.min(k.D, k.W + 6), cx = (k.W - 1) >> 1, cor = p.cor || 'laranja', par = outra(cor), N = D - 1, L0 = R(D * 0.53), dy = D - 8, jan = cor === 'azul' ? 'preto' : 'azul';
    // fuselagem de seção redonda (5 de diâmetro), nariz para a frente, cauda subindo
    for (let y = 0; y < D; y++) { const t = N - y, m = t === 0 ? 1 : t === 1 ? 1 : y < 2 ? 1 : 2, a0 = t === 0 ? 4 : y === 0 ? 6 : y < 3 ? 5 : y === 3 ? 4 : 3, a1 = t === 0 ? 5 : t < 3 ? 6 : 7;
      for (let a = -m; a <= m; a++) for (let z = a0; z <= a1; z++) { if (m === 2 && Math.abs(a) === 2 && (z === a0 || z === a1)) continue; const lado = Math.abs(a) === 2; let c = par; if (z === 6 && (t === 2 || (t === 3 && lado))) c = 'preto'; else if (y < 5) c = cor; else if (lado && z === 4) c = cor; else if (lado && z === 5 && y % 2 && y < D - 4) c = jan; else if (z === 3) c = 'cinza'; v.set(cx + a, y, z, c); } }
    for (let z = 4; z < 7; z++) for (let y = dy; y < dy + 2; y++) v.set(cx + 2, y, z, 'cinza');
    // asas enflechadas, turbinas e ponta colorida
    const hs = Math.min(cx - 2, R(D * 0.4)), corda = R(D * 0.23), motor = R(hs * 0.45);
    for (const s of [-1, 1]) {
      for (let i = 1; i <= hs; i++) { const l = L0 - Math.floor(i * 0.5), c = Math.max(2, corda - Math.floor(i * 0.38)); for (let q = 0; q < c; q++) v.set(cx + s * (2 + i), l - q, 4, i === hs ? cor : q === c - 1 && i % 5 ? 'cinza' : par); if (i === hs) for (let q = 0; q < c; q++) v.set(cx + s * (2 + i), l - q, 5, cor); }
      const ex = cx + s * (2 + motor), ey = L0 - Math.floor(motor * 0.5) + 2; v.box(ex - 1, ey - 4, 1, 3, 5, 3, (i, j, a) => (j === 4 ? (i === 1 && a === 1 ? 'preto' : 'cinza') : cor));
      for (let i = 1; i <= 4; i++) { const l = 4 - Math.floor(i * 0.7); for (let q = Math.max(0, l - 2); q <= l; q++) v.set(cx + s * (1 + i), q, 6, i === 4 ? par : cor); }
      v.box(cx + s, L0 - 5, 0, 1, 2, 2, 'preto'); v.box(cx + s, L0 - 5, 2, 1, 2, 1, 'cinza');
    }
    v.set(cx, D - 5, 0, 'preto'); v.box(cx, D - 5, 1, 1, 1, 2, 'cinza');
    for (let h = 0; h < 6; h++) for (let y = 0; y <= 5 - Math.floor(h * 0.7); y++) v.set(cx, y, 8 + h, h === 3 ? par : cor);
    // escada encostada na porta, com corrimão do lado de trás
    for (let s = 0; s < 4; s++) { v.box(cx + 3 + s, dy, 0, 1, 2, 4 - s, (i, j, a) => (a === 3 - s ? par : 'cinza')); v.box(cx + 3 + s, dy - 1, 0, 1, 1, 5 - s, (i, j, a) => (a === 4 - s ? 'amarelo' : 'cinza')); }
    v.flush();
  } });

  E.obra('banca', { nome: 'Banca de jornal', genero: 'a', palavras: /\b(bancas?(?: de (?:jornal|jornais|revistas?))?|jornaleiros?)\b/, tam: [9, 8], min: [9, 7], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, w = W - 2, d = k.D - 3, cor = p.cor || 'verde', sec = outra(cor), m = w >> 1, REV = ['vermelho', 'amarelo', 'azul', 'rosa', 'laranja', 'violeta', 'azul claro', 'lima'];
    k.chao('br_c25_wavymosaicfloor', 0, 0, W, k.D, 0);
    v.box(0, 0, 0, w, d, 5, (i, j, a) => (a === 0 ? 'cinza' : i === w - 1 && j > 0 && j < d - 1 && a < 4 ? REV[(j * 3 + a * 2) % 8] : cor));
    v.box(0, 0, 5, w + 1, d + 1, 1, (i, j) => (i === w || j === d ? (i + j) % 2 ? sec : cor : cor)); v.box(0, 0, 6, w, d, 1, (i, j) => (i === w - 1 || j === d - 1 ? sec : cor)); v.box(2, 1, 7, 2, 2, 1, 'cinza');
    for (let y = 1; y < d - 1; y++) v.set(w, y, 0, REV[(y * 3 + 1) % 8]); // pilhas de revistas no pé da lateral
    // placa: a primeira página de um jornal (manchete, foto e colunas de texto)
    v.box(m - 2, d - 1, 6, 5, 1, 5, (i, j, a) => (a === 3 && i > 0 && i < 4 ? 'preto' : a === 1 && i ? (i < 3 ? 'azul' : i === 4 ? 'branco' : 'cinza') : a === 2 && (i === 1 || i === 2) ? 'azul claro' : 'branco')); v.flush();
    k.poe(PORTA, m, d, 0, 4, 'porta');
    const est = acha(k, ['sheji_shelves', 'kahan_25_bookshelf_01']), tol = ['bobbassa_swd_yellowtarpaulin', 'bobbassa_swd_redtarpaulin'].filter((c) => k.tem(c));
    for (const x of [0, w - 2]) { if (est) k.poe(est, x, d, 0, 4, 'movel'); if (tol.length) k.poe(tol[0], x, d, 3.4, 4, 'toldo'); }
    k.poe('es_bench', 0, k.D - 1, 0, 4, 'rua');
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
