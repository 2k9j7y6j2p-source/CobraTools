/* Mais lojas de rua: açougue, livraria, lavanderia e churrascaria.
   Cada uma tem volume e símbolo próprios; todas fechadas, porta no chão, calçada na frente. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, PORTA = 'br_c25_portabrasileira', JANELA = 'Habblet_MR_06', VIDRO = 'azul claro', CH = 0.3;
  const acha = (k, l) => l.find((c) => k.tem(c));
  // desenho em letras na parede da frente (+y): linha 0 em cima, z = altura da linha de baixo
  const frente = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x + i, y, z + des.length - 1 - r, cor[c]); }));
  // o mesmo na parede do lado (+x): a primeira letra fica perto da frente
  const lado = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x, y - i, z + des.length - 1 - r, cor[c]); }));
  const calcada = (k, d) => { const x0 = k.W % 2; for (const [y, r] of [[d, 0], [d + 2, 4]]) { if (x0) k.chao('urban_sidewalk', 0, y, 2, 2, r); k.chao('urban_sidewalk', x0, y, k.W - x0, 2, r); } };
  const toldos = (k, l, x0, x1, y, z) => { let n = 0; for (let x = x0; x + 1 <= x1; x += 2) k.poe(l[n++ % l.length], x, y, z, 4, 'toldo'); };
  const janelasLado = (k, x, y0, y1, z) => { for (let y = y0; y + 1 <= y1; y += 3) k.poe(JANELA, x, y, z, 2, 'janela'); };
  const sobre = (k, c, x, y, z, rot) => k.poe(c, x, y, z, rot == null ? 4 : rot, 'enfeite');
  // vão de vitrine: abre a parede da frente e deixa o fundo fechado uma casa atrás
  const vao = (v, x0, x1, y, z0, z1, fundo) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { v.del(x, y, z); v.set(x, y - 1, z, fundo); } };

  // ---------------- açougue: azulejo branco, balcão de carnes na vitrine, cabeça de boi gigante e bife na lateral
  E.obra('acougue', { nome: 'Açougue', genero: 'o', palavras: /\b(acougues?|casas? de carnes?)\b/, tam: [13, 11], min: [12, 10], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), w = k.W, d = k.D - 4, H = 7, cor = p.cor || 'vermelho', cl = cor === 'branco' ? 'vermelho' : 'branco', cx = w >> 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (i === w - 1 && j < d - 1 ? (a === 0 ? 'cinza' : cl) : a === 0 || a === H - 1 ? cor : cl));
    v.box(0, d - 1, H, w, 1, 1, cor);
    for (const [a, b] of [[1, cx - 2], [cx + 2, w - 2]]) { vao(v, a, b, d - 1, 3, 4, 'creme'); for (let x = a; x <= b; x++) { v.set(x, d - 1, 1, 'cinza'); v.set(x, d - 1, 2, (x - a) % 2 ? 'rosa' : cor === 'branco' ? 'marrom' : 'vermelho'); } }
    // cabeça de boi: chifres, orelhas, mancha clara e focinho saltado
    const boi = ['H.........H', 'HH.......HH', '.HHMMMMMHH.', '..MMBBBMM..', 'MMMMBBBMMMM', '.RMPMBMPMR.', '..MMMBMMM..', '..MMBBBMM..', '...RRRRR...', '...RRRRR...', '...RRRRR...'];
    const cb = { H: 'creme', M: cor === 'marrom' ? 'preto' : 'marrom', B: 'branco', P: 'preto', R: 'rosa' }, bx = cx - 5;
    frente(v, bx, d - 2, H + 1, boi.map((l) => l.replace(/[PBR]/g, 'M')), cb); frente(v, bx, d - 1, H + 1, boi, cb); frente(v, bx + 3, d, H + 1, ['RRRRR', 'RPRPR', 'RRRRR'], cb);
    // bife com osso em T na parede do lado
    lado(v, w - 1, d - 2, 1, d < 7 ? ['.VVV.', 'VBBBV', 'VVBVV', 'VVBVV', '.VVV.'] : ['.VVVV.', 'VBBBBV', 'VVBVVV', 'VVBVVV', '.VVVV.'], { V: cor === 'branco' ? 'vermelho' : cor, B: 'creme' });
    v.flush();
    const t = acha(k, ['cutiezor_roof_recolor_2', 'br_c25_telhabaixa']), r = d - 2; for (let y = 0; y <= r; y++) for (let x = 0; x < w; x++) { const ex = Math.min(x, w - 1 - x), ey = Math.min(y, r - y); k.poe(t, x, y, H + Math.min(ex, ey) * 0.5, ey <= ex ? 4 : 2, 'telhado'); }
    calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    toldos(k, ['bobbassa_swd_redtarpaulin', 'bobbassa_swd_whitetarpaulin'], w % 2, w - 1, d, 4.6);
    const carne = ['habbox_finley_viande', 'Hellsinore_Culinaria_36', 'habbox_finley_viande', 'cstm_j21_meat_knife']; let n = 0;
    for (let x = 1; x < w - 1; x++) if (Math.abs(x - cx) >= 2) sobre(k, carne[n++ % 4], x, d - 1, 3);
    k.poe('babyboo_23_plant_02_01', 0, d, CH, 4, 'rua'); k.poe('loljohn_bicycle', w - 2, d + 1, CH, 0, 'rua'); k.poe('bobbassa_swd_beermenu', 2, d + 2, CH, 4, 'rua');
  } });

  // ---------------- livraria: livro aberto gigante em pé, anexo em forma de dois livros deitados e estantes na vitrine
  E.obra('livraria', { nome: 'Livraria', genero: 'a', palavras: /\b(livrarias?|sebos?|papelarias?)\b/, tam: [13, 11], min: [13, 10], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), aw = 4, w = k.W - aw, d = k.D - 4, H = 6, cor = p.cor || 'azul', cx = w >> 1;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'marrom' : a === H - 1 ? cor : 'creme'));
    // anexo: dois livros deitados, lombada para a frente e folhas do lado
    const livro = (z, n, c, f) => v.box(w, 0, z, n, d, 3, (i, j, a) => (j === d - 1 ? (i === 0 || i === n - 1 ? f : c) : a === 1 ? 'branco' : c));
    livro(0, aw, 'verde', 'amarelo'); livro(3, aw, cor === 'vermelho' ? 'azul' : 'vermelho', 'amarelo');
    for (const [a, b] of [[1, cx - 2], [cx + 2, w - 2]]) vao(v, a, b, d - 1, 1, 4, 'marrom');
    const aberto = ['.PPPP...PPPP.', 'CPPPPP.PPPPPC', 'CPLLLPSPLLLPC', 'CPPPPPSPPPPPC', 'CPLLLPSPVVVPC', 'CPPPPPSPVAVPC', 'CPLLLPSPVVVPC', 'CPPPPPSPPPPPC', 'CCPPPPSPPPPCC', '.CCCCCCCCCCC.'], bx = (k.W - 13) >> 1;
    const ca = { C: cor === 'branco' ? 'azul' : cor, P: 'branco', L: 'cinza', S: 'creme', V: 'verde', A: 'amarelo' };
    frente(v, bx, d - 2, H, aberto.map((l) => l.replace(/[PLSVA]/g, 'C')), ca); frente(v, bx, d - 1, H, aberto, ca);
    for (let z = 1; z < 4; z++) v.set(bx + 6, d - 1, H + z, 'vermelho'); v.box(w + 1, 1, 2 * 3 - 1, aw - 2, Math.max(2, d - 4), 1, 'amarelo'); // fita marca-página e emblema da capa
    v.flush(); const t = acha(k, ['nify_toit_bleu_chalet', 'br_c25_telhabaixa']), r = d - 2; for (let y = 0; y < r; y++) for (let x = 0; x < w; x++) k.poe(t, x, y, H + Math.min(y, r - 1 - y) * 0.5, 4, 'telhado');
    calcada(k, d); k.poe(PORTA, cx, d, CH, 4, 'porta');
    for (const [a, b] of [[1, cx - 2], [cx + 2, w - 2]]) for (let x = a; x < b; x += 2) k.poe('sheji_shelves', x, d - 1, 1, 4, 'vitrine');
    k.poe('hp_bookstack', 0, d + 1, CH, 2, 'rua'); k.poe('es_bench', 1, d + 2, CH, 4, 'rua'); k.poe('patty38', k.W - 1, d, CH, 2, 'rua');
  } });

  // ---------------- lavanderia: o prédio é uma máquina de lavar gigante com espuma em cima; lojinha ao lado com varal na laje
  E.obra('lavanderia', { nome: 'Lavanderia', genero: 'a', palavras: /\b(lavanderias?)\b/, tam: [13, 11], min: [13, 10], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), m = 9, aw = k.W - m - 1, d = k.D - 4, H = 12, h = 5, cor = p.cor || 'branco';
    v.box(0, 0, 0, m, d, H, (i, j, a) => (a === 0 || a === 9 ? 'cinza' : cor));
    frente(v, 0, d - 1, 10, ['AAA.V.XX', 'AAA...XX'], { A: VIDRO, V: 'vermelho', X: 'preto' });
    const tambor = ['..CCC..', '.CGBGC.', 'CGGGGGC', 'CGGBGGC', 'CAYYAAC', '.CARRC.', '..CCC..'];
    frente(v, 1, d, 1, tambor, { C: 'cinza', G: VIDRO, B: 'branco', A: 'azul', Y: 'amarelo', R: 'rosa' });
    // bolhas de sabão: três tamanhos, com brilho branco, sobre a tampa
    v.box(1, 1, H, m - 2, d - 2, 1, 'cinza');
    [2, 5, 5, 5, 2].forEach((q, a) => v.disc(3, d - 5, H + 1 + a, q, VIDRO)); for (const [a, z] of [[2, 4], [2, 3], [3, 4]]) v.set(a, d - 3, H + z, 'branco');
    v.box(6, d - 4, H + 1, 2, 2, 2, VIDRO); v.set(6, d - 3, H + 2, 'branco'); v.set(7, 1, H + 1, VIDRO);
    // lojinha e varal
    v.box(m, 0, 0, aw, d, h, (i, j, a) => (a === 0 ? 'cinza' : a === h - 1 ? 'azul' : VIDRO));
    v.flush(); calcada(k, d);
    k.poe(PORTA, m, d, CH, 4, 'porta'); for (let x = m + 1; x + 1 < k.W - 1; x += 3) k.poe(JANELA, x, d, 1, 4, 'janela'); janelasLado(k, k.W - 1, 0, d - 3, 1);
    const b = 'seaside_c26_bubbles'; sobre(k, b, 3, d - 5, H + 6, 0); sobre(k, b, 6, d - 4, H + 3, 2);
    sobre(k, 'easter_c18_washline', k.W - 3, 1, h, 0); sobre(k, 'easter_c18_washline', k.W - 3, d - 2, h, 2); k.poe('laundry_c18_dryingrack', k.W - 1, d + 2, CH, 0, 'rua'); k.poe('hygge_c25_cleaningbucket', m - 1, d, CH, 0, 'rua');
  } });

  // ---------------- churrascaria: casa de madeira com varanda de telha e, ao lado, churrasqueira de tijolo com espeto gigante e chaminé
  E.obra('churrascaria', { nome: 'Churrascaria', genero: 'a', palavras: /\b(churrascarias?|churrasc(?:o|os|aria))\b/, tam: [13, 11], min: [13, 11], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), gw = 4, w = k.W - gw, d = k.D - 4, H = 6, cor = p.cor || 'marrom', cx = w >> 1, R = d + 3;
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? 'cinza' : a % 3 === 0 ? 'creme' : cor));
    for (let y = 0; y < d; y++) { const q = Math.floor(Math.min(y, R - 1 - y) * 0.5); for (let a = 0; a < q; a++) v.set(w - 1, y, H + a, cor); }
    for (const x of [0, w - 1]) v.box(x, R - 1, 0, 1, 1, H, (i, j, a) => (a === 0 ? 'cinza' : cor));
    // churrasqueira: tijolo, brasa, coifa e chaminé
    const gd = R - 1, tij = (i, j, a) => ((i + j + a) % 3 ? 'vermelho' : 'marrom');
    v.box(w, 0, 0, gw, gd, 3, (i, j, a) => (a === 0 ? 'cinza' : a === 2 && i > 0 && i < gw - 1 && j < gd - 1 ? ((i * 3 + j * 2) % 4 ? 'laranja' : 'amarelo') : a === 2 ? 'creme' : 'cinza'));
    v.box(w, 0, 3, gw, 2, 5, tij); v.box(w + 1, 0, 8, 2, 2, 6, (i, j, a) => (a === 5 ? 'cinza' : tij(i, j, a)));
    // espeto gigante em pé na brasa: carne, pimentão e cebola, ponta para cima
    const ex = w + 1, ey = gd - 4; v.box(ex + 1, ey + 1, 2, 1, 1, 20, 'cinza'); let z = 4;
    for (const c of ['M', 'verde', 'M', 'vermelho', 'M']) { if (c === 'M') { v.box(ex, ey, z, 3, 3, 3, (i, j, a) => (a === 2 ? 'creme' : 'marrom')); z += 3; } else for (let a = 0; a < 2; a++) v.disc(ex + 1, ey + 1, z++, 1, c); }
    v.flush(); k.telhado('br_c25_telhabaixa', 0, 0, H, w, R, 'duas', 0.5); calcada(k, d);
    k.poe(PORTA, cx, d, CH, 4, 'porta'); k.poe(JANELA, cx - 3, d, 1, 4, 'janela'); k.poe(JANELA, cx + 2, d, 1, 4, 'janela');
    const mesa = 'lizzy_table_01', b = 'origins_c24_pirate_stool';
    for (const x of [1, w - 4]) { const y = d + 1; k.poe(mesa, x, y, CH, 4, 'mesa'); k.poe(b, x, y + 1, CH, 0, 'mesa'); k.poe(b, x + 1, y + 1, CH, 0, 'mesa'); sobre(k, 'Hellsinore_Culinaria_36', x, y, CH + k.sobe(mesa), 2); }
    k.poe('BW_CestoLegna', k.W - 1, k.D - 2, CH, 0, 'rua'); k.poe('fantasy_c22_barrel', w, k.D - 1, CH, 0, 'rua');
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Veículos: carro (Fusca), helicóptero no heliponto, trator e barco de pesca no píer.
   Frente para +x e lateral para +y, que são as faces que a câmera vê. Tudo em blocos. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = (k) => { const v = E.Vox(k), s = v.set; v.set = (x, y, z, c) => { if (c) s(x, y, z, c); }; return v; }, R = Math.round, lim = (v, a, b) => Math.max(a, Math.min(b, v)), VIDRO = 'azul claro';
  const outra = (c) => (c === 'branco' ? 'cinza' : 'branco');
  // roda redonda de n blocos vista de lado, de y a y+esp-1; canto do bloco de cima vira para-lama, se houver
  const roda = (v, x, y, z, n, esp, calota, lama) => { const r = (n - 1) / 2; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const d = Math.hypot(a - r, b - r), fora = n === 3 ? d > 1.2 && b < r : d > n / 2 + 0.05; for (let e = 0; e < esp; e++) { if (fora) { if (b < r || !lama) v.del(x + a, y + e, z + b); else v.set(x + a, y + e, z + b, lama); } else v.set(x + a, y + e, z + b, d <= (n === 3 ? 0.5 : n / 2 - 1.2) ? calota : 'preto'); } } };

  // ---------------- carro: Fusca, com capô curvo, teto redondo e para-lamas saltados
  E.obra('carro', { nome: 'Carro', genero: 'o', palavras: /\b(?<!\b(?:elevador(?:es)?|lavas?|lavagem|lavagens|lavadore?s?|lojas?|estacionamentos?|oficinas?|garage(?:m|ns)|vagas?|concessionarias?|aluguel|locadoras?|vendas?|revendas?|mecanic[ao]s?|pecas|pistas?|corridas?|feiras?|jato|ruas?|avenidas?|estradas?|sem)[- ](?:(?:de|do|dos|para|pra|a|o|com|sem|cheia de) )?(?:os )?)(carro|(?<!\bde )carros|automove(?:l|is)|fuscas?|fusquinhas?)\b/, tam: [13, 7], min: [12, 7], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), g = k.W >= 16 && k.D >= 9 ? 1 : 0, n = 3 + g, L = Math.min(k.W, g ? 17 : 14), d = 7 + 2 * g, x0 = (k.W - L) >> 1, y0 = (k.D - d) >> 1, cor = p.cor || 'azul', cl = outra(cor), f = L - 1, m = d >> 1, jan = 2 + g;
    const B = n + 1, T = B + 1 + jan, ra = 1, rf = L - 1 - n; // B: altura do capô; T: teto
    // corpo central (um bloco para dentro dos para-lamas)
    v.box(x0, y0 + 1, 1, L, d - 2, T, (i, j, a) => {
      const z = a + 1, lado = j === 0 || j === d - 3, meio = j === m - 1;
      // silhueta: traseira caída, teto redondo, para-brisa e capô descendo
      const tras = z < B ? 0 : z === B ? 1 : z - B, cap = z < B - 1 ? f : z === B - 1 ? f - 1 : z === B ? f - (lado ? 4 + g : 2) : f - 4 - g - (z === T ? 1 : 0);
      if (i < tras || i > cap) return null;
      if (z === T) return lado && (i === tras || i === cap) ? null : cor;
      if (z > B) { if (i === cap && !lado) return VIDRO; if (lado && i > tras && i < cap && i !== R((tras + cap) / 2)) return VIDRO; return cor; }
      if (z === 1) return i === f ? cl : 'preto';
      if (i === f && z === 2) return meio ? cl : cor; if (z === B - 1 && i === f - 1) return meio ? cl : cor;
      if (z === B && meio && i > f - 4 - g) return cl;
      return cor;
    });
    // para-lamas e estribo
    for (const y of [y0, y0 + d - 1]) {
      for (const r of [ra, rf]) { roda(v, x0 + r, y, 0, n, 1, 'branco', cor); for (let i = 0; i < n; i++) v.set(x0 + r + i, y, n, cor); for (let z = 1; z < n; z++) { if (r === ra) { v.set(x0, y, z, z === 1 ? 'cinza' : z === n - 1 ? 'vermelho' : cor); v.set(x0 + r + n, y, z, cor); } else { v.set(x0 + f, y, z, z === 1 ? cl : z === n - 1 ? 'amarelo' : cor); v.set(x0 + r - 1, y, z, cor); } } }
      for (let i = ra + n + 1; i < rf - 1; i++) v.set(x0 + i, y, 1, 'cinza');
    }
    v.flush();
  } });

  // ---------------- helicóptero pousado no heliponto
  E.obra('helicoptero', { nome: 'Helicóptero', genero: 'o', palavras: /\b(helicopteros?)\b/, tam: [20, 15], min: [17, 14], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cor = p.cor || 'amarelo', cl = outra(cor), det = cor === 'preto' ? 'vermelho' : 'preto', cy = (D - 5) >> 1, e = lim((W - 20) >> 1, 0, 3), nx = W - 2, bx = nx - 10 - e, hub = bx + 3 + (e >> 1);
    // piso: octógono cinza, borda branca e o H
    const c = (x, y) => Math.min(x, W - 1 - x) + Math.min(y, D - 1 - y), h0 = cy + 3, hh = D - 2 - h0 - ((D - 2 - h0) % 2 ? 0 : 1), hx = (W >> 1) - 2;
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { if (c(x, y) < 2) continue; const b = x === 0 || y === 0 || x === W - 1 || y === D - 1 || c(x, y) === 2, a = x - hx, l = y - h0; v.set(x, y, 0, b || (l >= 0 && l < hh && (a === 0 || a === 4 || (a > 0 && a < 4 && l === hh >> 1))) ? 'branco' : 'cinza'); }
    // esquis
    for (const s of [-2, 2]) { for (let x = bx; x <= nx - 2; x++) v.set(x, cy + s, 1, 'preto'); v.set(nx - 1, cy + s, 1, 'preto'); for (const x of [bx + 2, nx - 4]) v.set(x, cy + s, 2, 'preto'); }
    // cabine arredondada; nariz envidraçado
    const perfil = [[3, 1, 2], [4, 0, 0], [5, 0, 0], [6, 0, 1], [7, 1, 3]], Lc = nx - bx;
    for (const [z, t, q] of perfil) for (let x = bx + t; x <= nx - q; x++) { const r = nx - x, me = z === 3 || z === 7 || r < 1 || x === bx ? 1 : 2; for (let j = -me; j <= me; j++) { const i = x - bx, lado = Math.abs(j) === 2; let co = cor; if (z === 3) co = cl; else if ((z === 5 || z === 6) && r < 5 && !(lado && r === 4)) co = VIDRO; else if (z === 7) co = cor; else if (lado && z >= 5 && z < 7 && (i === 2 || i === 3 || i === 4) && Lc > 8) co = i === 4 ? cor : VIDRO; else if (z === 4) co = cl; v.set(x, cy + j, z, co); } }
    for (let j = -1; j <= 1; j++) { v.set(nx, cy + j, 4, j ? cl : 'cinza'); v.set(nx, cy + j, 5, cor); }
    // motor, mastro e hélice de quatro pás
    v.box(hub - 2, cy - 1, 8, 5, 3, 1, 'cinza'); v.set(hub, cy, 9, 'cinza'); v.set(hub, cy, 10, 'cinza'); v.set(hub, cy, 11, 'vermelho');
    const pa = Math.min(cy, 7); for (let i = 1; i <= pa + 1; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (b && i > pa) continue; v.set(hub + a * i, cy + b * i, 10, i === (a ? pa + 1 : pa) ? 'vermelho' : det); }
    // cauda, estabilizador, deriva e rotor traseiro
    for (let x = 1; x <= bx; x++) { v.set(x, cy, 6, cor); if (x > bx - 4) v.set(x, cy, 5, cor); }
    for (let j = -2; j <= 2; j++) if (j) for (const x of [4, 5]) if (x < bx) v.set(x, cy + j, 6, Math.abs(j) === 2 ? cl : cor);
    for (const [z, a, b] of [[7, 1, 4], [8, 1, 3], [9, 0, 3], [10, 0, 2], [11, 0, 1]]) for (let x = a; x <= b; x++) v.set(x, cy, z, z === 10 ? cl : cor); v.set(1, cy, 5, cor);
    v.set(1, cy + 1, 8, 'vermelho'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) v.set(1 + a, cy + 1, 8 + b, 'preto');
    v.flush();
  } });

  // ---------------- trator: rodas traseiras enormes, capô comprido, cabine de vidro e escapamento
  E.obra('trator', { nome: 'Trator', genero: 'o', palavras: /\b(tratores|trator)\b(?! de obras?)/, tam: [13, 9], min: [12, 9], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), g = k.W >= 17 && k.D >= 11 ? 1 : 0, L = Math.min(k.W, 14 + 3 * g), d = 9 + 2 * g, x0 = (k.W - L) >> 1, y0 = (k.D - d) >> 1, cor = p.cor || 'vermelho', cal = cor === 'amarelo' ? 'branco' : 'amarelo', N = 6 + g, n = 4, cw = 5 + 2 * g, cy = y0 + (d >> 1), f = x0 + L - 1, zc = 4 + g, cx = x0 + 1, cl = 5 + g;
    // chassi e capô
    v.box(x0 + 2, cy - 1, 1, L - 3, 3, 1, 'preto'); v.box(x0 + 2, cy - 1, 2, 5, 3, 2, 'cinza');
    v.box(cx + cl, cy - 1, 2, f - cx - cl + 1, 3, 4, (i, j, a) => { const u = f - cx - cl - i; if (a === 3) return u === 0 ? null : cor; if (u === 0) return a === 2 ? (j === 1 ? cor : 'branco') : j === 1 ? 'preto' : 'cinza'; if (j !== 1 && a === 1 && u > 0 && u < 5) return u % 2 ? 'preto' : 'cinza'; return a === 0 ? 'cinza' : cor; });
    // cabine: plataforma, colunas, vidro e teto com beirada
    const y1 = cy - (cw >> 1); v.box(cx, y1, zc, cl, cw, 2, (i, j, a) => cor);
    v.box(cx, y1, zc + 2, cl, cw, 3, (i, j, a) => { const q = (i === 0 || i === cl - 1) && (j === 0 || j === cw - 1); return q ? 'preto' : VIDRO; });
    v.box(cx - 1, y1 - 1, zc + 5, cl + 2, cw + 2, 1, cor); v.box(cx, y1, zc + 6, cl, cw, 1, cl > 0 ? outra(cor) : cor);
    v.set(cx + cl - 1, cy, zc + 7, 'laranja');
    // escapamento
    for (let z = 6; z < 11; z++) v.set(f - 3, cy + 1, z, z === 10 ? 'preto' : 'cinza');
    // rodas
    const esp = 2; for (const y of [y0, y0 + d - esp]) roda(v, x0, y, 0, N, esp, cal);
    for (const y of [cy - 3, cy + 2]) roda(v, f - n, y, 0, n, 2, cal);
    // degraus
    for (const z of [1, 3]) v.box(x0 + N, cy + 2, z, 1, 1, 1, 'cinza');
    v.flush();
  } });

  // ---------------- barco de pesca atracado num píer
  E.obra('barco', { nome: 'Barco de pesca', genero: 'o', palavras: /\b(barcos? de pesca|barcos? pesqueiros?|pesqueiros?|barc(?:o|os|aca|acas)(?! piratas?)|barquinhos?|lanchas?|traineiras?)\b/, tam: [20, 11], min: [16, 10], grupo: 'rua', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cor = p.cor || 'verde', cl = outra(cor), cy = D > 12 ? 4 : 3 + (D > 10 ? 1 : 0), hm = cy - 1 > 3 ? 3 : cy - 1, b = 1, pr = W - 2, L = pr - b, tx = b + R(L * 0.55);
    const meia = (x, z) => { const fim = pr - (z < 2 ? 1 : 0); if (x < b || x > fim) return -1; const t = (x - tx) / (fim - tx); return t <= 0 ? hm : R(hm * Math.sqrt(1 - t * t) + 0.1); };
    // água, ondas e espuma
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const o = (x + y * 7) % 13; v.set(x, y, 0, o < 2 && y % 2 ? VIDRO : 'azul'); }
    for (let x = tx; x < W; x++) { const m = meia(x, 1) + 1; for (const s of [-1, 1]) if (m > 0 && cy + s * m >= 0) v.set(x, cy + s * m, 0, 'branco'); } v.set(pr - 1, cy, 0, 'branco'); v.set(pr, cy, 0, 'branco');
    // casco: linha d'água vermelha, costado, borda clara subindo na proa
    const borda = (x) => 3 + (x > tx + 2 ? 1 : 0), fundo = cor === 'vermelho' ? 'preto' : 'vermelho';
    for (let x = b; x <= pr; x++) for (let z = 1; z <= borda(x); z++) { const m = meia(x, z); for (let j = -m; j <= m; j++) { const beira = Math.abs(j) === m || x === b || meia(x + 1, z) < Math.abs(j); if (z === 1) v.set(x, cy + j, z, fundo); else if (beira) v.set(x, cy + j, z, z === borda(x) ? cl : cor); else if (z === 2 || (x > tx && z < borda(x))) v.set(x, cy + j, z, 'marrom'); } }
    // cabine de comando com teto saliente
    const ca = b + R(L * 0.42), lc = 5, ch = hm - 1; v.box(ca, cy - ch, 3, lc, 2 * ch + 1, 4, (i, j, a) => { const fr = i === lc - 1, la = j === 0 || j === 2 * ch; if (a === 2 && ((fr && j % 2 === 1) || (fr && ch < 2 && !la) || (la && i > 0 && i < lc - 1 && i !== 2))) return 'azul'; return 'branco'; });
    v.box(ca - 1, cy - ch - (ch < hm ? 1 : 0), 7, lc + 2, 2 * ch + 1 + (ch < hm ? 2 : 0), 1, cor); v.box(ca + 1, cy - ch + 1, 8, 2, 1, 1, 'cinza');
    // mastro com luz e bandeira
    const mx = ca + 1; for (let z = 8; z < 15; z++) v.set(mx, cy, z, z === 14 ? 'amarelo' : 'marrom'); for (let x = 1; x < 4; x++) for (const z of [12, 13]) v.set(mx - x, cy, z, z === 13 ? 'vermelho' : 'branco');
    // pórtico da popa com a rede pendurada em bico e boias
    const gx = b + 1; for (const s of [-1, 1]) for (let z = 3; z < 9; z++) v.set(gx, cy + s * hm, z, 'marrom'); for (let j = -hm; j <= hm; j++) v.set(gx, cy + j, 9, 'marrom');
    for (let x = gx; x < mx; x++) v.set(x, cy, 10, 'marrom'); // pau de carga do mastro ao pórtico
    for (let z = 4; z < 9; z++) { const a = Math.min(hm - 1, (z - 3) >> 1); for (let j = -a; j <= a; j++) v.set(gx, cy + j, z, z === 8 ? (j % 2 ? 'amarelo' : 'laranja') : (j + z) % 2 ? 'branco' : 'cinza'); }
    v.box(gx + 2, cy - 1, 3, 2, 3, 1, (i, j) => ((i + j) % 2 ? 'branco' : 'cinza')); v.set(gx + 2, cy + 1, 3, 'laranja');
    // píer de tábuas na frente
    const pw = Math.max(7, R(W * 0.45)), py = D - 2; v.box(0, py, 1, pw, 2, 1, (i) => (i % 3 === 2 ? 'marrom' : 'creme')); for (const x of [0, pw - 1]) v.box(x, D - 1, 1, 1, 1, 2, 'marrom');
    v.flush();
    const bar = ['origins_c25_cabin_barrel', 'stark_lost_town_barril'].find((c) => k.tem(c)); if (bar) k.poe(bar, 2, D - 1, 2, 4, 'rua'); k.poe('Atlanta_Japandi_Crate', 3, D - 1, 2, 4, 'rua'); k.poe('seasidehabblet_13', 5, D - 1, 2, 4, 'rua'); k.poe('seasidehabblet_01', pw - 1, D - 1, 3, 4, 'rua');
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Lugares: shopping, creche, quiosque de praia e aeroporto. Prédios em blocos, fechados, com a porta no chão. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, R = Math.round, lim = (v, a, b) => Math.max(a, Math.min(b, v)), PORTA = 'br_c25_portabrasileira', JANELA = 'Habblet_MR_06', VIDRO = 'azul claro';
  const acha = (k, l) => l.find((c) => k.tem(c)), outra = (c, a, b) => (c === a ? b : a);
  // desenhos em letras: na parede da frente (+y) e na da direita (+x); z = altura da linha de baixo
  const frente = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x + i, y, z + des.length - 1 - r, cor[c]); }));
  const lado = (v, x, y, z, des, cor) => des.forEach((l, r) => [...l].forEach((c, i) => { if (cor[c]) v.set(x, y + l.length - 1 - i, z + des.length - 1 - r, cor[c]); }));
  // piso 2×2 que fecha também larguras ímpares
  const piso = (k, c, x, y, w, d, rot) => { if (!k.tem(c)) return; for (let j = y; j < y + d; j += 2) for (let i = x; i < x + w; i += 2) k.chao(c, Math.min(i, x + w - 2), Math.min(j, y + d - 2), 2, 2, rot || 0); };
  const borda = (v, x, y, z, w, d, c) => v.box(x, y, z, w, d, 1, (i, j) => (i === 0 || j === 0 || i === w - 1 || j === d - 1 ? c : 'cinza'));

  // ---------------- shopping: duas alas com vitrine e letreiro, entrada de vidro alta com a sacola e claraboia comprida
  E.obra('shopping', { nome: 'Shopping', genero: 'o', palavras: /\b(shoppings?(?: centers?)?|centros? comercia(?:l|is))\b/, tam: [26, 18], min: [24, 15], grupo: 'comercio', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, w = Math.min(W - 1, 29), d = Math.min(k.D - 5, 14), H = 11, T = 17, cor = p.cor || 'azul', par = outra(cor, 'branco', 'creme'), tw = 9, tx = (w - tw) >> 1, fy = d;
    v.box(0, 0, 0, w, d, H, (i, j, a) => { const f = j === d - 1 ? i : i === w - 1 ? j : 1; if (a === H - 1) return i === w - 1 || j === d - 1 ? cor : 'cinza'; if (a === 0) return 'cinza'; return a < 4 && f % 4 !== 0 && f !== (j === d - 1 ? w : d) - 1 ? VIDRO : par; });
    for (let i = 0; i < w; i++) { v.set(i, 0, H, cor); v.set(i, d - 1, H, cor); } for (let j = 0; j < d; j++) { v.set(0, j, H, cor); v.set(w - 1, j, H, cor); }
    // claraboia: cumeeira de vidro com costelas claras
    const cy = Math.max(3, (d - 4) >> 1); for (let a = 0; a < 3; a++) v.box(3, cy - 2 + a, H + a - 1 + 1, w - 6, 5 - 2 * a, 1, (i) => (i % 4 === 0 || i === w - 7 ? par : VIDRO));
    // entrada: moldura, vidro alto e sacola de compras
    v.box(tx, d - 4, 0, tw, 5, T, (i, j, a) => { if (a === T - 1) return i === tw - 1 || j === 4 || !i || !j ? cor : 'cinza'; if (j === 4) { if (i === 0 || i === tw - 1) return cor; if (a === 0) return 'cinza'; if (a < 6) return i === 4 || a === 4 ? par : VIDRO; return a === 6 ? cor : par; } return a > 8 || i < tw - 1 || j < 1 ? cor : j === 0 || a === 0 || a === 6 ? cor : VIDRO; });
    const sac = outra(cor, 'vermelho', 'rosa'); frente(v, tx + 1, fy, 7, ['..CCC..', '..C.C..', 'SSSSSSS', 'SAASAAS', 'SAAAAAS', 'SSAAASS', 'SSSASSS', 'SSSSSSS'], { C: 'preto', S: sac, A: 'branco' });
    // toldos listrados e letreiros das lojas: lanche, roupa e, na lateral, brinquedos
    const ala = (x0, n, c1, des, cores) => { v.box(x0, d, 4, n, 1, 1, (i) => (i % 2 ? 'branco' : c1)); frente(v, x0 + ((n - 7) >> 1), d - 1, 5, des, cores); };
    ala(0, tx, 'vermelho', ['FLLLLLF', 'LLLLLLL', 'VVVVVVV', 'MMMMMMM', 'LLLLLLL'], { F: 'vermelho', L: 'laranja', V: 'lima', M: 'marrom' });
    ala(tx + tw, w - tx - tw, 'rosa', ['BBFFFBB', 'BBBBBBB', 'BFBBBFB', 'FFBBBFF', 'FFBBBFF'], { F: 'rosa', B: 'branco' });
    lado(v, w - 1, (d >> 1) - 3, 5, ['FFFAFFF', 'FFAAAFF', 'AAAAAAA', 'FAAAAAF', 'FAAFAAF'], { F: 'violeta', A: 'amarelo' });
    v.flush(); piso(k, 'suelo_concreto', 0, fy + 1, w + 1, k.D - fy - 1); k.poe(PORTA, tx + 3, fy + 1, 0.1, 4, 'porta'); k.poe(PORTA, tx + 5, fy + 1, 0.1, 4, 'porta');
    const b = acha(k, ['br_c25_arbusto', 'concrio_23_plant_05_01']); for (const x of [tx - 1, tx + tw]) k.poe(b, x, fy + 2, 0.1, 4, 'planta'); for (const x of [2, w - 5]) k.poe('es_bench', x, k.D - 2, 0.1, 4, 'rua');
  } });

  // ---------------- creche: casinha de telha com ABC na parede, lápis gigantes na porta, escorregador e gangorra
  const ABC = [['.X.', 'X.X', 'XXX', 'X.X', 'X.X'], ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'], ['XXX', 'X..', 'X..', 'X..', 'XXX']];
  E.obra('creche', { nome: 'Creche', genero: 'a', palavras: /\b(creches?|escolinhas?|jard(?:im|ins) de infancia)\b/, tam: [16, 14], min: [16, 13], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, w = W - 3, d = lim(k.D - 6, 7, 10), H = 8, cor = p.cor || 'amarelo', B = (c, x, y, z) => k.poe(k.cor(c), x, y, z, 0, 'bloco');
    v.box(0, 0, 0, w, d, H, (i, j, a) => (a === 0 ? outra(cor, 'azul', 'roxo') : a === H - 1 ? 'branco' : cor));
    ABC.forEach((l, n) => frente(v, 1 + n * 4, d - 1, 2, l, { X: outra(cor, ['vermelho', 'azul', 'verde'][n], 'branco') }));
    const lapis = (x, y, c) => { v.box(x, y, 0, 2, 2, 6, (i, j, a) => (a === 0 ? 'rosa' : a === 1 ? 'branco' : c)); v.box(x, y, 6, 2, 2, 1, 'creme'); v.set(x, y, 7, 'creme'); v.set(x, y, 8, c); };
    lapis(w, 0, 'vermelho'); lapis(w, d - 2, 'verde');
    // cerquinha de lápis
    const C = ['laranja', 'azul', 'rosa', 'lima', 'roxo', 'vermelho']; for (let y = d + 1; y < k.D; y++) { const h = 1 + y % 2; v.box(0, y, 0, 1, 1, h, C[(y - d) % 6]); v.set(0, y, h, 'creme'); }
    // escorregador: torre com cobertura, escada atrás e rampa lisa
    const ey = d + 1; v.box(2, ey, 0, 2, 3, 3, (i, j, a) => (a === 2 ? 'azul' : 'azul claro')); v.flush();
    for (let i = 0; i < 6; i++) for (const b of [0, 1, 2]) B(b === 1 ? 'amarelo' : 'vermelho', 4 + i, ey + b, Math.max(0, 2 - i * 0.4) + (b === 1 ? 0 : 0.3));
    for (let y = 1; y < d - 1; y++) { const e = Math.min(y, d - 1 - y); for (let z = H + e * 0.5 - (y < d / 2 + 1 ? 2.2 : 1.5); z > H - 1; z--) B(cor, w - 1, y, z); }
    k.telhado('br_c25_telhabaixa', 0, 0, H, w, d, 'duas', 0.5);
    // gangorra inclinada sobre o apoio
    const gy = k.D - 1; B('cinza', 5, gy, 0); for (let i = 0; i < 7; i++) B(i === 0 || i === 6 ? 'vermelho' : 'lima', 2 + i, gy, 0.1 + i * 0.28);
    k.poe(PORTA, w, d - 5, 0, 2, 'porta'); piso(k, 'suelo_concreto', w, d, 2, k.D - d); k.poe('babyboo_23_building_blocks_01', w - 2, k.D - 1, 0, 2, 'rua');
  } });

  // ---------------- quiosque de praia: balcão redondo, telhado de palha em degraus, coco gigante, areia e mar
  E.obra('quiosque', { nome: 'Quiosque de praia', genero: 'o', palavras: /\b(quiosques?|barracas? de praia)\b/, tam: [15, 14], min: [14, 13], grupo: 'lazer', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cor = p.cor || 'azul', cx = 6, cy = 5, mar = D - 4, sec = outra(cor, 'branco', 'creme'), B = (c, x, y, z) => k.poe(k.cor(c), x, y, z, 0, 'bloco');
    for (let z = 0; z < 7; z++) v.disc(cx, cy, z, 17, (a, b) => (z === 0 ? 'marrom' : z < 4 ? ((a - b + 20) % 2 ? cor : sec) : z === 6 ? ((a - b + 20) % 2 ? 'vermelho' : 'branco') : (a === 4 && b === 1) || (a === 1 && b === 4) ? 'laranja' : 'preto'));
    v.disc(cx, cy, 3, 26, 'marrom');
    const palha = [29, 20, 13, 8, 2, 0]; palha.forEach((q, n) => { for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const e = a * a + b * b, dentro = (x, y) => x * x + y * y <= (palha[n + 1] == null ? -1 : palha[n + 1]); if (e <= q && !(dentro(a, b) && dentro(a + 1, b) && dentro(a, b + 1))) B(n % 2 ? 'creme' : 'amarelo', cx + a, cy + b, 7 + n * 0.5); } });
    // coco gigante partido, polpa branca e canudo
    const gx = W - 2, gy = 5; v.disc(gx, gy, 0, 1, 'marrom'); v.disc(gx, gy, 1, 2, 'marrom'); v.disc(gx, gy, 2, 2, 'marrom'); v.disc(gx, gy, 3, 2, 'branco'); v.box(gx, gy, 4, 1, 1, 3, (i, j, a) => (a % 2 ? 'amarelo' : 'vermelho')); v.set(gx + 1, gy, 6, 'amarelo');
    v.flush(); piso(k, 'seaside_c26_sand', 0, 0, W, mar); piso(k, 'Atlanta_Japandi_Water', 0, mar, W, 4, 2);
    for (let x = 0; x + 2 <= W; x += 2) k.poe('hbt_summerwaves', x, mar, 0, 2, 'agua');
    k.poe('styx_plage_parasol', W - 3, mar - 1, 0.2, 2, 'rua'); k.poe('summer_chair*9', W - 2, mar - 1, 0.2, 4, 'rua'); k.poe('summer_chair*8', W - 5, mar - 1, 0.2, 4, 'rua'); k.poe('seasidehabblet_34', W - 2, 1, 0.2, 2, 'planta'); k.poe('hbt_summerbuoy', 1, mar - 1, 0.2, 2, 'rua'); k.poe('Hellsinore_RealLifeRPG_23', cx + 2, cy + 4, 4, 2, 'enfeite'); k.poe('Hellsinore_RealLifeRPG_23', cx + 4, cy + 2, 4, 2, 'enfeite'); k.poe(PORTA, cx + 5, cy, 0, 2, 'porta');
  } });

  // ---------------- aeroporto: terminal de vidro com teto em arco, torre de controle, pista e avião parado
  E.obra('aeroporto', { nome: 'Aeroporto', genero: 'o', palavras: /\b(aeroportos?)\b/, tam: [32, 24], min: [28, 22], grupo: 'servico', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cor = p.cor || 'azul', par = outra(cor, 'branco', 'creme'), w = Math.min(W - 9, 23), d = lim(D - 14, 8, 10), H = 5, B = (c, x, y, z) => k.poe(k.cor(c), x, y, z, 0, 'bloco'), arco = (j) => R((H + 4 * Math.sin(Math.PI * (j + 1.2) / (d + 1.4))) * 4) / 4;
    // paredes de vidro (a lateral acompanha o arco)
    for (let j = 0; j < d; j++) { const h = Math.floor(arco(j)); for (let a = 0; a < h; a++) for (let i = 0; i < w; i++) if (i === w - 1 || j === d - 1) { const f = j === d - 1 ? i : j; v.set(i, j, a, a === 0 ? 'cinza' : f % 4 === 0 || (j === d - 1 && i === w - 1) ? par : a === 3 ? cor : VIDRO); } }
    // torre de controle
    const tx = W - 6, ty = 2, th = 15; v.box(tx, ty, 0, 4, 4, th, (i, j, a) => (a === 0 ? 'cinza' : a % 5 === 4 ? cor : j === 3 && i === 1 && a % 5 === 2 ? 'preto' : par));
    v.box(tx - 1, ty - 1, th, 6, 6, 1, cor); v.box(tx - 1, ty - 1, th + 1, 6, 6, 2, (i, j) => ((j === 5 && i % 5 === 0) || (i === 5 && j % 5 === 0) ? par : VIDRO)); v.box(tx - 1, ty - 1, th + 3, 6, 6, 1, par); v.box(tx, ty, th + 4, 4, 4, 1, cor); v.box(tx + 1, ty + 1, th + 5, 1, 1, 4, (i, j, a) => (a % 2 ? 'branco' : 'vermelho'));
    // pista
    const py = D - 10; v.box(0, py, 0, W, 10, 1, (i, j) => (j === 0 || j === 9 ? 'branco' : (i < 3 || i > W - 4) && i % (W - 1) && j % 2 ? 'branco' : j === 4 && i > 4 && i < W - 5 && i % 5 < 3 ? 'amarelo' : 'cinza'));
    // avião: bico para a direita
    const L = 19, ax = (W - L) >> 1, ay = py + 3, z0 = 2, asa = ax + 8;
    v.box(ax + 15, ay + 1, 1, 1, 1, 1, 'preto'); v.box(asa, ay, 1, 1, 3, 1, 'preto');
    for (let i = 0; i < L; i++) for (let j = 0; j < 3; j++) for (let a = 0; a < 3; a++) { if (i === L - 1 && (j !== 1 || a === 2)) continue; if (i < 2 && a === 0) continue; v.set(ax + i, ay + j, z0 + a, i === L - 2 && a === 2 ? 'preto' : a === 0 ? cor : a === 1 && i > 2 && i < 15 && i % 2 ? 'preto' : i === 15 && a === 1 ? 'cinza' : 'branco'); }
    for (const s of [-1, 1]) for (let n = 1; n <= 4; n++) { const y = s < 0 ? ay - n : ay + 2 + n; if (y >= D) continue; for (let q = 0; q < (n < 3 ? 4 : 3); q++) v.set(asa + 2 - Math.floor(n * 0.7) + q - 1, y, z0, n === 4 ? cor : 'branco'); if (n === 2) v.box(asa + 1, y, 1, 3, 1, 1, 'cinza'); if (n < 3) v.box(ax, y, z0 + 2, 2, 1, 1, cor); }
    for (let a = 0; a < 5; a++) v.box(ax, ay + 1, z0 + 3 + a, 5 - a, 1, 1, a === 2 ? 'branco' : cor);
    // carrinho de bagagem
    const by = d + 2, bx = 3; v.box(bx + 6, by, 0, 2, 2, 1, 'amarelo'); v.box(bx + 6, by, 1, 1, 2, 1, 'amarelo'); for (const q of [0, 3]) { v.box(bx + q, by, 0, 2, 2, 1, 'cinza'); v.set(bx + q, by + 1, 1, q ? 'verde' : 'vermelho'); v.set(bx + q + 1, by + 1, 1, q ? 'laranja' : 'roxo'); v.set(bx + q + 1, by, 1, 'marrom'); }
    v.flush(); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) B(i === w - 1 || j === d - 1 ? cor : i % 4 === 2 ? VIDRO : par, i, j, arco(j));
    for (let i = 0; i < w; i++) B(cor, i, d, arco(d - 1) - 0.25);
    k.poe(PORTA, (w >> 1) - 1, d, 0, 4, 'porta'); k.poe(PORTA, (w >> 1) + 1, d, 0, 4, 'porta'); k.poe(PORTA, tx + 2, ty + 4, 0, 4, 'porta');
    piso(k, 'suelo_concreto', 0, d, W, py - d);
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
