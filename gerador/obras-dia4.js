/* Lojas de rua: loja de brinquedos, sapataria e joalheria.
   Cada uma tem volume e símbolo próprios; todas fechadas, porta no chão, calçada na frente. */
(function (G) {
  'use strict';
  const E = G.Estudio, PORTA = 'br_c25_portabrasileira', VIDRO = 'azul claro', CH = 0.3;
  const Vox = (k) => { const v = E.Vox(k), s = v.set; v.set = (x, y, z, c) => { if (c) s(x, y, z, c); }; return v; };
  const acha = (k, l) => l.find((c) => k.tem(c));
  // desenho em letras na parede da frente (+y) e na do lado (+x, lido da esquerda para a direita de quem olha)
  const frente = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x + i, y, z + des.length - 1 - r, cor[c]); }));
  const lado = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x, y - i, z + des.length - 1 - r, cor[c]); }));
  const calcada = (k, d) => { const x0 = k.W % 2; for (const [y, r] of [[d, 0], [d + 2, 4]]) { if (x0) k.chao('urban_sidewalk', 0, y, 2, 2, r); k.chao('urban_sidewalk', x0, y, k.W - x0, 2, r); } };
  const toldos = (k, l, x0, x1, y, z) => { let n = 0; for (let x = x0; x + 1 <= x1; x += 2) k.poe(l[n++ % l.length], x, y, z, 4, 'toldo'); };
  const poe = (k, c, x, y, z, rot, g) => { if (c && k.tem(c)) k.poe(c, x, y, z, rot == null ? 4 : rot, g || 'rua'); };
  // vão de vitrine: abre a parede da frente e deixa o fundo fechado uma casa atrás
  const vao = (v, x0, x1, y, z0, z1, fundo) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { v.del(x, y, z); v.set(x, y - 1, z, typeof fundo === 'function' ? fundo(x - x0, z - z0) : fundo); } };

  // ---------------- brinquedos: urso de pelúcia gigante sentado no telhado e torre de blocos de montar na esquina
  E.obra('brinquedos', { nome: 'Loja de brinquedos', genero: 'a', palavras: /\b(lojas? de brinquedos?|(?<!\b(?:com|de) )brinquedos?|brinquedotecas?)\b/, tam: [13, 11], min: [13, 11], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), t = 4, w = k.W - t, d = k.D - 4, H = 6, cor = p.cor || 'amarelo', fr = cor === 'vermelho' ? 'amarelo' : 'vermelho', R = k.W - 1, cx = t + (w >> 1);
    v.box(t - 1, 0, 0, w + 1, d, H, (i, j, a) => (a === 0 ? 'cinza' : a === H - 1 ? fr : cor));
    for (const [a, b] of [[t + 1, cx - 2], [cx + 2, R - 1]]) vao(v, a, b, d - 1, 1, 3, 'branco');
    // janelão do lado, com moldura e cruzeta
    { const y0 = (d - 5) >> 1; for (let j = 0; j < 5; j++) for (let z = 1; z < 5; z++) v.set(R, y0 + j, z, j === 0 || j === 4 || z === 4 ? 'branco' : j === 2 ? 'azul' : VIDRO); }
    // telhado: piso listrado e beirada de duas cores
    v.box(t, 0, H - 1, w, d, 1, (i, j) => (i === w - 1 || j === d - 1 ? fr : i % 2 ? 'azul' : VIDRO));
    v.box(t, 0, H, w, d, 1, (i, j) => (i === w - 1 || j === d - 1 || j === 0 || i === 0 ? 'branco' : null));
    // torre de blocos de montar: cada bloco com moldura e figura
    const bloco = (x, y, z, n, c, fig) => { v.box(x, y, z, n, n, n, (i, j, a) => { const s = j === n - 1 ? i : i === n - 1 ? n - 1 - j : -1; return s >= 0 && fig[n - 1 - a][s] === '#' ? 'branco' : c; }); };
    const by = d - 4; bloco(0, by, 0, 4, 'azul', ['....', '.##.', '.##.', '....']); bloco(0, by, 4, 4, 'verde', ['....', '.#..', '.##.', '....']); bloco(0, by + 1, 8, 3, fr === 'vermelho' ? 'vermelho' : 'laranja', ['...', '.#.', '...']);
    v.box(0, 0, 0, t - 1, by, 4, (i, j, a) => (a === 3 ? 'laranja' : 'roxo'));
    // urso sentado de frente: pernas para a beirada, barriga clara, focinho e orelhas
    const u = 'marrom', cl = 'creme', x = cx, z = H, yb = Math.max(1, d - 6);
    v.box(x - 2, yb, z, 5, 3, 6, (i, j, a) => ((a === 5) && (i === 0 || i === 4) && j !== 1 ? null : j === 2 && i > 0 && i < 4 && a < 5 ? cl : u));
    for (const a of [x - 3, x + 2]) { v.box(a, yb + 2, z, 2, d - yb - 3, 2, u); v.box(a, d - 1, z, 2, 1, 3, (i, j, b) => (b < 2 ? cl : u)); } // pernas e solas
    for (const a of [x - 3, x + 3]) { v.box(a, yb + 1, z + 2, 1, 2, 3, u); v.box(a, yb + 3, z + 2, 1, 1, 1, u); }  // braços
    const hz = z + 6, rosto = ['.UUUUU.', 'UUUUUUU', 'UPUUUPU', 'UUCCCUU', '.UCCCU.'];
    for (let j = 0; j < 4; j++) frente(v, x - 3, yb + j, hz, j === 3 ? rosto : rosto.map((l) => l.replace(/[PC]/g, 'U')), { U: u, P: 'preto', C: cl });
    v.box(x - 1, yb + 4, hz, 3, 1, 2, (i, j, a) => (a === 1 && i === 1 ? 'preto' : cl));
    for (const a of [x - 3, x + 2]) { const e = a < x ? a - 1 : a; v.box(e, yb + 1, hz + 4, 3, 2, 3, (i, j, b) => (b === 2 && i !== 1 ? null : j === 1 && i === 1 && b < 2 ? cl : u)); }
    for (const a of [-2, -1, 1, 2]) v.set(x + a, yb + 3, hz - 1, 'vermelho'); v.set(x, yb + 3, hz - 1, 'amarelo'); // gravata
    v.flush(); calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    toldos(k, ['bobbassa_swd_redtarpaulin', 'bobbassa_swd_yellowtarpaulin'], R % 2 === t % 2 ? t + 1 : t, R, d, 4);
    const br = ['val_teddy*2', 'babyboo_23_building_blocks_01', 'val_teddy*6', 'teddy_bear', 'val_teddy*3']; let n = 0;
    for (let a = t + 1; a < R; a++) if (Math.abs(a - cx) >= 2) poe(k, br[n++ % br.length], a, d - 1, 1, 4, 'vitrine');
    poe(k, 'hblooza14_horsecarob', R - 1, d + 1, CH, 4); poe(k, 'hblooza14_horsecarop', t + 1, d + 1, CH, 4); poe(k, 'babyboo_23_building_blocks_01', 1, d + 1, CH, 4); poe(k, 'city_haaziq_ballon', cx + 1, d, CH, 4);
  } });

  // ---------------- sapataria: o prédio é uma caixa de sapato com tampa, e o tênis gigante está em cima dela
  E.obra('sapataria', { nome: 'Sapataria', genero: 'a', palavras: /\b(sapatarias?|lojas? de (?:sapatos?|calcados?|tenis)|sapateir[ao]s?)\b/, tam: [13, 11], min: [13, 11], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W - 1, d = k.D - 4, H = 6, cor = p.cor || 'vermelho', cx = w >> 1, cx2 = cor === 'laranja' ? 'azul' : 'laranja', R = w - 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'cinza' : 'creme'));
    for (const [a, b] of [[1, cx - 2], [cx + 2, w - 2]]) { vao(v, a, b, d - 1, 1, 4, 'branco'); for (let x = a; x <= b; x++) v.set(x, d - 1, 2, 'marrom'); }
    // salto alto pintado na parede do lado
    lado(v, R, d - 1, 1, ['.....SS', '...SSSS', '.SSSS.S', 'SSS...S'].map((l) => l.padEnd(7, '.')), { S: cor === 'rosa' ? 'violeta' : 'rosa' });
    // tampa da caixa: aba larga com friso, fundo listrado
    v.box(0, 0, H, w + 1, d + 1, 2, (i, j, a) => (a === 0 ? 'branco' : cx2));
    // tênis de perfil: calcanhar à esquerda, bico à direita
    const A = ['CCCC..L......', 'CCCCCLL......', 'FFCCCCCL.....', 'FFCFFCCCL....', 'FFCCFFCCCLL..', 'FFCCCFFCCCCB.', 'FFCCCCFFCCCBB', 'BBBBBBBBBBBBB', 'SSSSSSSSSSSSS'];
    const cs = { C: cor, B: 'branco', F: cor === 'amarelo' ? 'preto' : 'amarelo', L: cor, S: 'cinza' }, x = (w + 1 - 13) >> 1, z = H + 2, y0 = Math.max(0, d - 6), n = 5;
    for (let j = 0; j < n; j++) { const borda = j === 0 || j === n - 1; A.forEach((l, r) => [...l].forEach((c, i) => {
      if (c === '.') return; const a = A.length - 1 - r; let q = cs[c];
      if (borda && (i === 12 || i === 0 && a > 1)) return;          // bico e calcanhar arredondados
      if (!borda && i > 3 && i < 11 && a > 2 && (r === 0 || A[r - 1][i] === '.')) q = (i % 2 ? 'branco' : cor);   // cadarço na rampa
      if (borda && a === 8) return;
      if (!borda && i > 0 && i < 4 && a === 8) return; if (!borda && i > 0 && i < 4 && a === 7) q = 'preto';   // boca do tênis
      if (!borda && i === 6 && a === 8) q = 'branco';
      v.set(x + i, y0 + j, z + a, q); })); }
    v.flush(); calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    const cai = 'flexy_23_storage_boxes_01', sap = 'cstm_shoes'; let m = 0;
    for (let a = 1; a <= w - 2; a++) if (Math.abs(a - cx) >= 2) { const q = m++ % 2; poe(k, q ? cai : sap, a, d - 1, 1, 4, 'vitrine'); poe(k, q ? sap : cai, a, d - 1, 3, 4, 'vitrine'); }
    poe(k, 'es_bench', 1, d + 2, CH, 4); poe(k, 'concrio_23_plant_02_01', 0, d + 1, CH, 4); poe(k, 'babyboo_23_plant_02_01', w, d + 1, CH, 4);
  } });

  // ---------------- joalheria: palacete preto e dourado de cantos chanfrados, com anel de diamante gigante em almofada
  E.obra('joalheria', { nome: 'Joalheria', genero: 'a', palavras: /\b(joalherias?|relojoarias?|lojas? de joias?)\b/, tam: [13, 11], min: [13, 11], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W, d = k.D - 4, H = 8, cor = p.cor || 'preto', o = cor === 'amarelo' ? 'preto' : 'amarelo', cx = w >> 1, can = (i, j) => (i === 0 || i === w - 1) && (j === 0 || j === d - 1);
    v.box(0, 0, 0, w, d, H, (i, j, a) => { if (can(i, j)) return null; const f = j === d - 1 ? Math.abs(i - cx) : 9; if (a === 0) return 'cinza'; if (a === H - 1) return cor; return f === 2 || j === d - 1 && (i === 1 || i === w - 2) || i === w - 1 && (j === 1 || j === d - 2) ? o : cor; });
    // pilares dourados nos cantos chanfrados
    for (const [a, b] of [[0, d - 1], [w - 1, d - 1], [w - 1, 0], [0, 0]]) v.box(a, b, 0, 1, 1, H - 1, (i, j, z) => (z === 0 ? 'cinza' : z === H - 2 || z === 1 ? o : cor)), v.set(a, b, H - 1, cor);
    for (const [a, b] of [[2, cx - 3], [cx + 3, w - 3]]) { vao(v, a, b, d - 1, 1, 5, 'violeta'); }
    // janela do lado com vidro e relógio
    for (let j = 2; j < d - 2; j++) for (let z = 2; z < 6; z++) v.set(w - 1, j, z, VIDRO);
    // sobreporta com diamante
    frente(v, cx - 1, d - 1, 5, ['DDD', '.D.'], { D: VIDRO });
    // terraço: beirada dourada, piso xadrez e frontão em degraus
    v.box(1, 1, H - 1, w - 2, d - 2, 1, (i, j) => (j % 2 ? 'cinza' : cor));
    v.box(0, 0, H, w, d, 1, (i, j) => (i === 0 || j === 0 || i === w - 1 || j === d - 1 ? o : null));
    // almofada e anel em pé
    const y = d - 4, z = H; v.box(cx - 3, y - 2, z, 7, 5, 1, 'violeta'); v.box(cx - 2, y - 1, z + 1, 5, 3, 1, 'violeta');
    const zc = z + 6; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const q = a * a + b * b; if (q <= 27 && q >= 12) for (const e of [0, 1]) v.set(cx + a, y + e - 0, zc + b, o); }
    // diamante lapidado: ponta embaixo, cintura larga e mesa em cima, garras douradas
    const dz = zc + 5; [[1, 0], [2, 1], [3, 2], [4, 2], [3, 2]].forEach(([r, e], a) => { for (let i = -r; i <= r; i++) for (let j = -e; j <= e + 1; j++) { if (r > 2 && Math.abs(i) === r && (j === -e || j === e + 1)) continue; v.set(cx + i, y + j, dz + a, a === 4 ? (Math.abs(i) < 2 && j > -e && j <= e ? 'branco' : VIDRO) : a < 3 && Math.abs(Math.abs(i) === r ? j : i) < a ? 'branco' : VIDRO); } });
    for (const i of [-2, 2]) v.set(cx + i, y + 2, dz, o), v.set(cx + i, y + 2, dz + 1, o);
    v.flush(); calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    for (let a = 2; a <= w - 3; a++) if (Math.abs(a - cx) >= 3) poe(k, 'Habblet_carter_07', a, d - 1, 1, 4, 'vitrine');
    for (const a of [cx - 2, cx + 2]) poe(k, 'concrio_23_plant_05_01', a, d, CH, 4); poe(k, 'beautyspot_vase', 0, d + 1, CH, 4); poe(k, 'beautyspot_vase', w - 1, d + 1, CH, 4);
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Veículos de rua: táxi, escavadeira e bicicleta. Todos de frente para +x, com a lateral (+y) à vista e as rodas no chão. */
(function (G) {
  'use strict';
  const E = G.Estudio;
  if (!E || !E.obra) return;
  const R = Math.round, VIDRO = 'azul claro', outra = (c, a, b) => (c === a ? b : a);
  const Vox = (k) => { const v = E.Vox(k), s = v.set; v.set = (x, y, z, c) => { if (c) s(x, y, z, c); }; return v; };
  // roda n×n sem quinas embutida na lateral; calota no miolo; as quinas de cima viram a cor do vão
  const roda = (v, x, y, n, calota, vao) => { const r = (n - 1) / 2; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const d = Math.hypot(a - r, b - r); if (d > n / 2 + 0.05) { if (b < r) v.del(x + a, y, b); else v.set(x + a, y, b, vao); } else v.set(x + a, y, b, d <= n / 2 - 1.2 ? calota : 'preto'); } };
  // pontos de uma reta no plano x-z
  const reta = (x0, z0, x1, z1, f) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0), 1); for (let i = 0; i <= n; i++) f(R(x0 + (x1 - x0) * i / n), R(z0 + (z1 - z0) * i / n)); };
  // palavras de lugar que falam DO veículo, e não são o veículo em si
  const LUGAR = '(?<!\\b(?:lojas?|oficinas?|garage(?:m|ns)|estacionamentos?|pontos?|vagas?|pistas?|corridas?|pecas)[- ](?:(?:de|do|da|para|pra) )?)';

  // ---------------- táxi: sedã alto de teto comprido, para-choques cromados, faixa xadrez e letreiro TAXI
  E.obra('taxi', { nome: 'Táxi', genero: 'o', palavras: new RegExp('\\b' + LUGAR + '(?<!moto[- ]?)(taxis?|taxi ?cabs?|carros? de praca)\\b'), tam: [16, 7], min: [14, 7], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), g = k.W >= 18 && k.D >= 9 ? 1 : 0, n = 4 + g, L = Math.min(k.W, 16 + 3 * g), d = 7 + 2 * g, x0 = (k.W - L) >> 1, y0 = (k.D - d) >> 1, m = d >> 1, f = L - 1;
    const cor = p.cor || 'amarelo', pr = outra(cor, 'preto', 'cinza'), br = 'branco', luz = cor === 'amarelo' ? 'branco' : 'amarelo', B = n + 1, T = B + 3 + g, t0 = 1, t1 = f - 3;
    const xad = (i, z) => ((i + z) % 2 ? pr : br);
    v.box(x0, y0, 1, L, d, B, (i, j, a) => {
      const z = a + 1, lado = j === 0 || j === d - 1;
      if (i === 0 || i === f) return z === 1 ? 'cinza' : z === 2 ? outra(cor, 'branco', 'cinza') : null; // para-choques
      if (z === B && lado && (i === 1 || i === f - 1)) return null;
      if (z === 1) return 'cinza';
      if (i === f - 1 && z < B) return z >= B - 2 ? (j < 2 || j > d - 3 ? (z === B - 1 ? luz : cor) : 'preto') : cor;
      if (i === 1 && z === B - 1 && lado) return 'vermelho';
      if (lado && (z === B - 1 || z === B - 2)) return xad(i, z);
      return cor;
    });
    v.box(x0, y0 + 1, B + 1, L, d - 2, T - B, (i, j, a) => {
      const z = B + 1 + a, lado = j === 0 || j === d - 3, i0 = t0, i1 = t1 - (a ? 1 : 0);
      if (i < i0 || i > i1) return null;
      if (z === T) return cor;
      if (i === i1 || i === i0) return VIDRO;
      return lado && (i - t0) % 4 !== 0 ? VIDRO : cor;
    });
    // letreiro: letras de 3 de altura, pretas em placa branca
    const A = ['XXX.X..X.X.X', '.X.XXX..X..X', '.X.X.X.X.X.X'], lx = x0 + 1, lw = L > 15 ? 13 : 12;
    for (let i = 0; i < lw; i++) for (let a = 0; a < 4; a++) for (let t = 0; t < 2; t++) v.set(lx + i, y0 + m + t, T + 1 + a, a < 3 && t && A[2 - a][i] === 'X' ? 'preto' : 'branco');
    for (const y of [y0, y0 + d - 1]) for (const x of [2, f - 1 - n]) roda(v, x0 + x, y, n, 'branco', cor);
    v.flush();
  } });

  // ---------------- escavadeira: esteiras, cabine de vidro, lança articulada e caçamba no monte de terra
  E.obra('escavadeira', { nome: 'Escavadeira', genero: 'a', palavras: /\b(escavadeiras?|retro ?-?escavadeiras?|tratores de obras?|trator de obras?|maquinas? de (?:obras?|escavar|cavar))\b/, tam: [20, 11], min: [19, 11], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), L = Math.min(k.W, 22), x0 = (k.W - L) >> 1, y0 = (k.D - 11) >> 1, e = L - 20, cor = p.cor || 'amarelo', esc = outra(cor, 'cinza', 'preto'), S = (x, y, z, c) => v.set(x0 + x, y0 + y, z, c), bx = (x, y, z, w, d, h, c) => v.box(x0 + x, y0 + y, z, w, d, h, c);
    // monte de terra com pedras
    const px = 16 + e, py = 4; [17, 13, 8].forEach((r, z) => v.disc(x0 + px, y0 + py, z, r, (a, b) => ((a * 5 + b * 3 + z + 40) % 11 === 0 ? 'cinza' : 'marrom')));
    // esteiras: sapatas pretas em volta, roletes claros no meio
    for (const y of [0, 6]) bx(0, y, 0, 11, 2, 4, (i, j, z) => ((i === 0 || i === 10) && (z === 0 || z === 3) ? null : i === 0 || i === 10 || z === 0 || z === 3 ? 'preto' : (i === 1 || i === 9) ? 'branco' : z === 1 && i % 2 ? 'branco' : 'cinza'));
    bx(2, 2, 1, 7, 4, 2, 'cinza'); bx(3, 2, 3, 5, 4, 2, 'cinza');
    // plataforma giratória, motor atrás com grade, cabine do lado de cá
    bx(0, 0, 4, 10, 8, 1, esc);
    bx(0, 0, 5, 5, 8, 4, (i, j, z) => (z === 3 && i === 0 ? null : j === 7 && i > 0 && i < 4 && (z === 1 || z === 2) ? (z === 1 ? 'preto' : 'cinza') : cor));
    bx(5, 0, 5, 5, 4, 2, cor);
    bx(5, 4, 5, 5, 4, 7, (i, j, z) => (z === 6 ? cor : z === 0 ? cor : z === 1 && i < 2 ? cor : (i === 4 && (j === 0 || j === 3)) || i === 0 ? (i === 0 ? cor : VIDRO) : i === 2 && j === 3 ? cor : VIDRO));
    S(1, 2, 9, 'cinza'); S(1, 2, 10, 'cinza'); S(1, 2, 11, 'preto');
    // lança (sobe) e braço (desce), com pistões
    const par = (x, z, c) => { for (const y of [2, 3]) S(x, y, z, c); };
    const fim = 12 + e;
    reta(9, 6, 10, 12, (x, z) => { par(x, z, cor); par(x + 1, z, cor); }); reta(10, 12, fim, 14, (x, z) => { par(x, z, cor); par(x, z + 1, cor); });
    reta(fim + 1, 15, fim + 4, 6, (x, z) => { par(x, z, cor); par(x + 1, z, cor); });
    par(fim, 13, cor); par(fim + 1, 14, 'cinza'); par(fim + 1, 13, cor);
    reta(11, 7, 12, 11, (x, z) => S(x + 1, 3, z, 'cinza'));
    // caçamba com terra dentro e dentes
    const cx = fim + 2; bx(cx, 1, 2, 4, 5, 4, (i, j, z) => { const b = i === 0 || i === 3 || j === 0 || j === 4; return z === 3 ? (b && i ? esc : 'marrom') : z === 0 && i === 3 ? null : esc; });
    for (const y of [1, 3, 5]) S(cx - 1, y, 2, 'branco');
    // obra: cones e placas na frente
    const cone = (x, y) => { bx(x, y, 0, 2, 2, 1, 'laranja'); S(x, y, 1, 'branco'); S(x, y, 2, 'laranja'); };
    cone(0, 9); cone(6, 9);
    bx(10, 10, 0, 5, 1, 4, (i, j, z) => (z < 2 ? (i === 0 || i === 4 ? 'cinza' : null) : (i + z) % 2 ? 'preto' : 'amarelo'));
    v.flush();
    if (k.tem('barrier*1')) k.poe('barrier*1', x0 + 18 + e, y0 + 9, 0, 2, 'rua');
  } });

  // ---------------- bicicleta: rodas em anel com raios, quadro triangular, selim, guidão e cestinha de flores
  E.obra('bicicleta', { nome: 'Bicicleta', genero: 'a', palavras: new RegExp('\\b' + LUGAR + '(bicicletas?|bikes?|bicicletinhas?|magrelas?)\\b'), tam: [19, 6], min: [19, 6], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), cor = p.cor || 'vermelho', met = outra(cor, 'cinza', 'branco'), r = k.W >= 25 ? 4 : 3, u = r / 3, L = 12 * u + 2 * r + 1, x0 = ((k.W - L) >> 1) + r, c = (k.D >> 1) - (k.D < 6 ? 0 : 1);
    const S = (x, y, z, q) => v.set(x0 + x, c + y, z, q), X = (x) => x * u, Z = (z) => z * u, tubo = (a, b, d, e, q, y) => reta(X(a), Z(b), X(d), Z(e), (x, z) => S(x, y || 0, z, q));
    for (const cx of [0, 12 * u]) for (let i = -r; i <= r; i++) for (let z = 0; z <= 2 * r; z++) { const h = Math.hypot(i, z - r); if (h <= r + 0.35 && h > r - 0.7) S(cx + i, 0, z, 'preto'); else if (h <= r - 0.7 && (!i || z === r)) S(cx + i, 0, z, h ? 'branco' : 'cinza'); }
    // quadro: dois triângulos
    tubo(0, 3, 5, 3, cor); tubo(0, 3, 4, 9, cor); S(0, 1, r, met);
    tubo(5, 3, 4, 9, cor); tubo(4, 9, 9, 9, cor); tubo(5, 3, 9, 8, cor);
    // garfo, canote, selim
    for (const y of [-1, 1]) tubo(9, 8, 12, 3, met, y); tubo(9, 8, 9, 12, cor);
    const t = R(Z(9)), s = R(X(4)), g = R(X(9)), H = R(Z(12));
    const banco = outra(cor, 'marrom', 'preto'); for (let i = -2; i <= 2; i++) for (let y = -1; y <= 1; y++) if (i < 0 || !y) S(s + i, y, t + 1, banco); for (let y = -1; y <= 1; y++) S(s - 2, y, t + 2, banco);
    // para-lamas colados nos pneus, lanterna e farol
    for (let i = -2; i <= 1; i++) S(i, 0, 2 * r + 1, cor); S(-3, 0, 2 * r, cor); S(-3, 0, 2 * r + 1, 'vermelho'); for (let i = 0; i <= 2; i++) S(12 * u + i, 0, 2 * r + 1, cor); S(12 * u + 3, 0, 2 * r, cor); S(12 * u + 3, 0, 2 * r + 1, 'amarelo');
    // guidão com manoplas viradas para trás
    for (let y = -2; y <= 2; y++) S(g, y, H, met); for (const y of [-2, 2]) for (const i of [1, 2]) S(g - i, y, H, 'preto');
    // cestinha com flores
    const F = ['rosa', 'amarelo', 'roxo', 'branco', 'vermelho'];
    for (let i = 1; i <= 3; i++) for (let y = -1; y <= 1; y++) { for (let z = -2; z <= -1; z++) S(g + i, y, H + z, z === -1 ? 'creme' : (i + y + z + 9) % 2 ? 'marrom' : 'creme'); S(g + i, y, H, (i + y + 4) % 2 ? 'verde' : F[(i * 2 + y + 5) % 5]); }
    // coroa, pedivela e pedais
    const b = R(X(5)); for (const [i, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) S(b + i, 1, r + z, met); S(b, 2, r, met); S(b, 2, r - 1, met); S(b, 2, r - 2, 'preto'); S(b + 1, 2, r - 2, 'preto');
    v.flush();
  } });

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
