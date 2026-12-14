/* Dragão sentado, de frente: asas abertas com ossos em relevo, pescoço em S, cauda enrolada pela direita e chama na boca. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, R = Math.round;
  // corpo -> [barriga, faixa da barriga, membrana, espinhos]
  const PAR = { vermelho: ['creme', 'amarelo', 'laranja', 'amarelo'], azul: ['creme', 'branco', 'azul claro', 'amarelo'], 'azul claro': ['branco', 'creme', 'azul', 'azul'], verde: ['creme', 'amarelo', 'lima', 'amarelo'], lima: ['creme', 'amarelo', 'verde', 'verde'], roxo: ['creme', 'rosa', 'violeta', 'rosa'], violeta: ['creme', 'rosa', 'roxo', 'roxo'], preto: ['cinza', 'branco', 'vermelho', 'vermelho'], branco: ['azul claro', 'creme', 'azul claro', 'azul'], cinza: ['branco', 'creme', 'azul', 'preto'], amarelo: ['creme', 'branco', 'laranja', 'vermelho'], laranja: ['creme', 'amarelo', 'vermelho', 'vermelho'], rosa: ['branco', 'creme', 'roxo', 'roxo'], marrom: ['creme', 'amarelo', 'laranja', 'amarelo'], creme: ['amarelo', 'branco', 'marrom', 'marrom'] };
  // curva suave que passa pelos pontos
  const curva = (P, n) => { const o = [], g = (i) => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) for (let q = 0; q < n; q++) { const t = q / n, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); o.push(b.map((_, m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } o.push(P[P.length - 1]); return o; };
  const dentro = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r; };

  E.obra('dragao', { nome: 'Dragão', genero: 'o', palavras: /\b(dragao|dragoes)\b/, tam: [24, 22], min: [18, 17], grupo: 'monumento', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), cor = p.cor || 'vermelho', [bar, fx, mem, esp] = PAR[cor] || PAR.vermelho;
    const s = Math.min((k.W - 1) / 23, (k.D - 1) / 21, 1.18), cx = (k.W - 1) >> 1, oy = Math.max(0, (k.D - 1 - 21 * s) / 2);
    const X = (x) => cx + x * s, Y = (y) => oy + y * s, Z = (z) => z * s;
    // elipsoide em medidas de projeto; a cor pode depender do ponto
    const bola = (x, y, z, a, b, c, q) => { const A = Math.max(0.6, a * s), B = Math.max(0.6, b * s), C = Math.max(0.6, c * s), px = X(x), py = Y(y), pz = Z(z); for (let k3 = Math.ceil(pz - C); k3 <= pz + C; k3++) for (let j = Math.ceil(py - B); j <= py + B; j++) for (let i = Math.ceil(px - A); i <= px + A; i++) if (((i - px) / A) ** 2 + ((j - py) / B) ** 2 + ((k3 - pz) / C) ** 2 <= 1) v.set(i, j, k3, typeof q === 'function' ? q(i - cx, j - py, k3, B) : q); };
    const faixa = (z) => (z % 3 === 0 ? fx : bar), larg = Math.max(1, R(1.6 * s));
    const pele = (l) => (u, dy, z, B) => (dy > B * 0.3 && Math.abs(u) <= l ? faixa(z) : cor);

    // asas: polígono com a borda em arcos, dedos saindo do punho e em diagonal, de frente para a câmera
    const pun = [5.6, 24], pts = [[11.4, 20.2], [11.2, 11.5], [6.6, 7.6], [1.5, 6.5]], omb = [1.5, 11], cot = [4.2, 15.5], borda = [pun];
    pts.forEach((b, i) => { if (i) { const a = pts[i - 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [m[0] + (pun[0] - m[0]) * 0.36, m[1] + (pun[1] - m[1]) * 0.36]; for (let q = 1; q < 8; q++) { const t = q / 8; borda.push([0, 1].map((e) => (1 - t) ** 2 * a[e] + 2 * t * (1 - t) * c[e] + t * t * b[e])); } } borda.push(b); });
    borda.push(omb, cot);
    const ya = (a, l) => Math.max(0, R(Y(5.4 - l * 0.52 * a)));
    for (const l of [-1, 1]) {
      for (let a = 1; a <= 12 * s; a++) for (let z = 1; z <= 25 * s; z++) if (dentro(borda, a / s, z / s)) { v.set(cx + l * a, ya(a / s, l), z, mem); if (dentro(borda, (a - 1) / s, z / s)) v.set(cx + l * a, ya((a - 1) / s, l), z, mem); }
      const osso = (L, gr) => curva(L, 30).forEach(([a, z]) => { for (let g = 0; g <= gr; g++) for (let y = 0; y <= gr; y++) v.set(cx + l * R(a * s), ya(R(a * s) / s, l) + y, R(z * s) - g, cor); });
      osso([omb, cot, pun], 1); pts.slice(0, 3).forEach((t) => osso([pun, [(pun[0] + t[0]) / 2 + 0.5, (pun[1] + t[1]) / 2 + 0.5], t], 0));
      for (const z of [1, 2]) v.set(X(0) + l * R(pun[0] * s), ya(pun[0], l) + 1, R(pun[1] * s) + z, 'branco');
    }

    // cauda no chão, dando a volta pela direita, com ponta em seta
    const cauda = curva([[0, 5, 3], [4, 2.6, 1.8], [8.5, 3.4, 1.3], [11, 7.5, 1], [10.8, 12, 0.8], [8.8, 15.4, 0.6]], 24), nc = cauda.length - 1;
    cauda.forEach(([x, y, z], i) => { const r = 2.5 - 1.6 * (i / nc); bola(x, y, z, r, r, r, cor); });
    for (let i = 20; i < nc - 8; i += 12) { const [x, y] = cauda[i]; let z = R(5 * s); while (z > 0 && !v.has(R(X(x)), R(Y(y)), z)) z--; v.set(X(x), Y(y), z + 1, esp); }
    const [tx, ty] = [R(X(8.3)), R(Y(16.2))]; [[0, 2], [1, 2], [2, 1], [3, 0]].forEach(([a, w]) => { for (let i = -w; i <= w; i++) v.set(tx - a, ty + i, 0, esp); }); v.set(tx, ty, 1, esp); v.set(tx - 1, ty, 1, esp);

    // corpo, peito e coxas
    bola(0, 7.6, 5.4, 4.2, 4.6, 5.8, pele(larg)); bola(0, 9, 8.2, 3.7, 3.9, 4, pele(larg));
    for (const l of [-1, 1]) {
      bola(l * 4.6, 8.6, 3.2, 2.4, 3.9, 3.7, (u, dy, z) => (z > 1 && z % 2 === 0 && (R(dy) + z + 40) % 4 === 0 ? mem : cor));
      const pe = (x, y0, y1, w) => { const c = cx + l * R(x * s), a = R(Y(y0)), b = R(Y(y1)); for (let y = a; y <= b; y++) for (let i = -w; i <= w; i++) { v.set(c + i, y, 0, cor); if (y < b && i === 0) v.set(c, y, 1, cor); } for (let i = -w; i <= w; i++) if (i) v.set(c + i, b + 1, 0, 'branco'); };
      pe(5.6, 10, 12.6, 1); pe(2.9, 12, 14, 1);
      curva([[l * 2.9, 10.6, 8], [l * 3.2, 12, 4.5], [l * 2.9, 12.6, 1]], 14).forEach(([x, y, z], i) => bola(x, y, z, 1.5 - i * 0.015, 1.5 - i * 0.015, 1.4, cor));
    }

    // cabeça em medida fixa, para o rosto ficar legível em qualquer tamanho
    const foc = s < 0.9 ? 3 : 4, fogo = s < 0.9 ? 2 : 4, hy = Math.min(R(Y(10.5)), k.D - 1 - 3 - foc - fogo), hz = R(14 * s) + (s < 0.9 ? 1 : 0);
    const pesc = curva([[0, 9, 9.5], [0, 8.4, 12], [0, (hy - oy) / s - 0.6, hz / s - 0.5], [0, (hy + 1.5 - oy) / s, (hz + 1.5) / s]], 14);
    pesc.forEach(([x, y, z], i) => { const r = 2.7 - 0.9 * (i / pesc.length); bola(x, y, z, r, r, r, pele(1)); });
    for (let i = 4; i < pesc.length - 8; i += 9) { const [, y, z] = pesc[i]; let j = 0; while (j < k.D && !v.has(cx, j, R(Z(z)))) j++; void y; if (j > 0) { v.set(cx, j - 1, Z(z), esp); v.set(cx, j - 1, R(Z(z)) + 1, esp); } }
    const c = (u, f, h, q) => v.set(cx + u, hy + f, hz + h, q), par = (u, f, h, q) => { c(u, f, h, q); c(-u, f, h, q); };
    for (let f = 0; f < 4; f++) for (let h = 0; h < 5; h++) for (let u = -2; u <= 2; u++) if (!(Math.abs(u) === 2 && (h === 0 || f === 0 || (h === 4 && f < 2)))) c(u, f, h, cor);
    par(2, 3, 3, 'preto'); par(1, 3, 3, 'amarelo'); par(2, 2, 3, 'amarelo');
    for (let f = 4; f < 4 + foc; f++) { for (let u = -1; u <= 1; u++) { c(u, f, 2, cor); c(u, f, 1, u === 0 ? 'preto' : (f - foc) % 2 ? 'branco' : 'preto'); if (f < 3 + foc) c(u, f, 0, cor); } }
    c(0, 4, 3, cor); par(1, 3 + foc, 3, cor); par(1, 3 + foc, 1, 'branco');
    [[2, 1, 5], [2, 0, 5], [2, 0, 6], [3, -1, 6], [3, -1, 7], [3, -2, 7], [3, -2, 8]].forEach(([u, f, h], i) => par(u, f, h, i > 4 ? 'branco' : 'creme'));
    [[3, 1, 2], [3, 0, 2], [3, 0, 3]].forEach(([u, f, h]) => par(u, f, h, esp)); c(0, 1, 5, esp); c(0, 0, 5, esp); c(0, 0, 6, esp);
    // chama: nasce na boca e abre
    const f0 = 4 + foc, L = fogo > 2 ? [[0, 1, 0], [0, 2, 1], [0, 3, 1], [1, 4, 0]] : [[0, 1, 0], [0, 3, 1]];
    L.forEach(([a, b, w], i) => { for (let h = a; h <= b; h++) for (let u = -w; u <= w; u++) if (!u || (h > a && h < b)) c(u, f0 + i, h, h < b && (i === 0 || (u ? h === 1 : i === L.length - 1 && h < 3 && h > 0)) ? 'amarelo' : 'laranja'); });
    v.flush();
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Esfinge de Gizé: leão deitado com cabeça humana de nemes. Rosto para +y (frente), corpo para trás. */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, R = Math.round, lim = (v, a, b) => Math.max(a, Math.min(b, v));

  E.obra('esfinge', { nome: 'Esfinge', genero: 'a', palavras: /\b(esfinges?)\b/, tam: [15, 28], min: [11, 20], grupo: 'monumento', opcoes: 'cor', faz(k, p) {
    const v = Vox(k), W = k.W, D = k.D, cor = p.cor || 'creme';
    const tom = cor === 'amarelo' ? 'creme' : cor === 'creme' ? 'amarelo' : cor === 'branco' ? 'cinza' : 'branco'; // veio da pedra
    const L1 = cor === 'azul' ? 'vermelho' : 'azul', L2 = cor === 'amarelo' ? 'branco' : 'amarelo';            // listras do nemes
    const gasto = (a, b, c) => ((a * 7 + b * 13 + c * 5 + a * b) % 11 + 11) % 11;
    const ins = W < 13 ? 0 : 1, cx = (W - 1) >> 1, U = cx - ins, Z = 2;
    const hb = lim(R(W * 0.3 + D * 0.1), 5, 9), yf = R(D * 0.61), y0 = 1 + ins, fim = D - 2 - ins, f = W >= 18 ? 3 : 2;

    // base em dois degraus, com juntas de laje
    v.box(0, 0, 0, W, D, 1, (i, j) => ((i === W - 1 ? j : i) % 4 === 3 ? 'branco' : 'creme'));
    v.box(ins, ins, 1, W - 2 * ins, D - 2 * ins, 1, (i, j) => (i % 4 === 3 && (j >> 2) % 2 || j % 4 === 3 && j < D - 2 * ins - 1 ? 'marrom' : 'cinza'));

    // corpo: seção arredondada, ancas e ombros saltados
    const B = U - 2, rh = Math.max(3, D * 0.155), yh = y0 + rh, ys = yf - 2;
    const pedra = (dx, y, z) => { const a = z - Z, g = gasto(dx, y, z); return a % 3 === 2 && a < hb - 2 && g > 6 ? tom : cor; };
    for (let y = y0; y <= yf; y++) {
      const t = y - y0, h = t === 0 ? hb - 2 : t === 1 ? hb - 1 : y > yh + rh - 1 && y < ys - 2 ? hb - 1 : hb;
      for (let a = 0; a < h; a++) {
        const q = (a + 0.5) / h; let w = (B + 0.45) * Math.pow(1 - Math.pow(q, 2.4), 1 / 2.2);
        if (t === 0) w -= 1;
        const e = ((y - yh) / (rh + 0.3)) ** 2 + (a / (hb - 0.9)) ** 2, anca = e <= 1, ombro = y < yf && ((y - ys) / 2.6) ** 2 + (a / (hb - 1.6)) ** 2 <= 1;
        w = R(w); if (anca || ombro) w = U - 1;
        for (let dx = -w; dx <= w; dx++) v.set(cx + dx, y, Z + a, anca && Math.abs(dx) === w ? (e > 0.86 ? tom : cor) : pedra(dx, y, Z + a));
      }
    }
    // pés traseiros e cauda que dá a volta pela direita
    for (const s of [-1, 1]) for (let y = R(yh); y <= R(yh + rh + 2); y++) { v.set(cx + s * (U - 1), y, Z, cor); if (y < yh + rh + 1) v.set(cx + s * (U - 1), y, Z + 1, cor); }
    v.set(cx + U - 1, R(yh + rh + 2), Z, 'marrom');
    const yc = R(yh + rh * 0.5);
    for (let dx = 1; dx <= U; dx++) v.set(cx + dx, y0 - 1, Z, tom);
    for (let y = y0 - 1; y <= yc; y++) v.set(cx + U, y, Z, tom);
    v.set(cx + U, yc, Z + 1, tom); v.set(cx + U, yc - 1, Z + 1, 'marrom'); v.set(cx + U, yc - 1, Z + 2, 'marrom');

    // patas dianteiras compridas, com dedos
    const p1 = W >= 18 ? 6 : 4;
    for (const s of [-1, 1]) for (let y = yf - 1; y <= fim; y++) for (let c = 2; c <= p1; c++) {
      const h = y >= fim - 1 ? 2 : 3, recuo = y === fim && c % 2 === 1; if (recuo) { v.set(cx + s * c, y, Z, 'marrom'); continue; }
      for (let a = 0; a < h; a++) v.set(cx + s * c, y, Z + a, a === 1 && y < fim - 1 && gasto(c, y, 1) > 8 ? tom : cor);
    }
    // estela entre as patas
    v.box(cx - 1, yf + 3, Z, 3, 1, 4, (i, j, a) => (i === 1 && a > 0 && a < 3 ? 'marrom' : 'branco')); v.set(cx, yf + 3, Z + 4, 'branco');

    // cabeça: rosto de f para cada lado, nemes em volta
    const zc = Z + hb, linhas = f === 2 ? ['queixo', 'boca', 'pele', 'nariz', 'olho', 'testa', 'faixa'] : ['queixo', 'queixo', 'boca', 'pele', 'nariz', 'olho', 'olho', 'testa', 'faixa'];
    const n = linhas.length, prof = 2 * f, yt = yf - prof, lista = (z) => ((z - zc + 20) % 2 ? L1 : L2);
    for (let a = 0; a < n; a++) { const z = zc + a, aba = a < n - 4 ? f + 2 : f + 1;
      for (let dx = -aba; dx <= aba; dx++) for (let y = yt - (a < 3 ? 1 : 0); y < yf; y++) { if (Math.abs(dx) === f + 2 && y < yt) continue; v.set(cx + dx, y, z, lista(z)); }
      for (let dx = -f; dx <= f; dx++) { const m = Math.abs(dx), q = linhas[a]; if (q === 'queixo' && a === 0 && m === f) { v.set(cx + dx, yf, z, lista(z)); continue; }
        v.set(cx + dx, yf, z, q === 'faixa' ? L2 : q === 'boca' && m <= f - 1 ? 'marrom' : q === 'olho' ? (m === f - 1 ? 'preto' : m === f ? 'branco' : cor) : cor); }
      if (linhas[a] === 'nariz' || f === 3 && linhas[a] === 'olho' && linhas[a - 1] === 'nariz') v.set(cx, yf + 1, z, cor);
    }
    // topo arredondado do lenço
    for (let a = 0; a < 2; a++) { const w = f + 1 - a - (a ? 0 : 0); for (let dx = -w; dx <= w; dx++) for (let y = yt + a; y <= yf - a; y++) { if (Math.abs(dx) === w && (y === yt + a || y === yf - a)) continue; v.set(cx + dx, y, zc + n + a, (y - yt) % 2 ? L2 : L1); } }
    // cobra na testa
    v.set(cx, yf + 1, zc + n - 1, 'laranja'); v.set(cx, yf + 1, zc + n, 'vermelho');
    // pontas do lenço no peito, barba postiça e rabicho nas costas
    for (const s of [-1, 1]) for (let a = 1; a <= 4; a++) for (const c of [f, f + 1]) if (!(a === 4 && c === f + 1)) { v.set(cx + s * c, yf, zc - a, lista(zc - a)); if (!v.has(cx + s * c, yf - 1, zc - a)) v.set(cx + s * c, yf - 1, zc - a, lista(zc - a)); }
    for (let a = 0; a < 4 && zc - a > Z + 4; a++) v.set(cx, yf + 1, zc - a, a % 2 ? L2 : L1);
    for (let a = 0; a < 2; a++) for (let y = yt - 2 - a; y < yt; y++) for (let dx = -1; dx <= 1; dx++) v.set(cx + dx, y, zc + 1 - a - (a ? 0 : 0), lista(y));
    v.flush();
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
/* Pagode japonês: base de pedra, andares fechados que diminuem, beirais largos com cantos levantados e mastro dourado (sorin). */
(function (G) {
  'use strict';
  const E = G.Estudio, Vox = E.Vox, lim = (v, a, b) => Math.max(a, Math.min(b, v)), acha = (k, l) => l.find((c) => k.tem(c));
  E.obra('pagode', { nome: 'Pagode', genero: 'o', palavras: /\b(pagodes?|pagodas?)\b/, tam: [17, 18], min: [13, 14], grupo: 'monumento', opcoes: 'andares, cor', faz(k, p) {
    const v = Vox(k), n = lim(Math.round(p.andares || 5), 3, 6), cor = p.cor || 'vermelho', S0 = Math.min(k.W, k.D - 1, n > 5 ? 19 : 21), S = S0 - (S0 % 2 ? 0 : 1);
    const x0 = (k.W - S) >> 1, y0 = (k.D - 1 - S) >> 1, m = S >> 1, cx = x0 + m, cy = y0 + m, o = S >= 15 ? 3 : 2, B = S - 2 * o;
    const passo = Math.min(2.5, (B - 3) / (n - 1)), larg = (i) => { const w = Math.round(B - passo * i); return i === n - 1 && w % 2 === 0 ? w - 1 : w; };
    const telha = (x, y, z, c) => k.poe(k.cor(c), x, y, z, 0, 'bloco');
    const sobe = (r) => (r < 2 ? r * 0.25 : r * 0.5 - 0.25); // curva côncava: suave no beiral, mais íngreme junto ao corpo
    // base em dois degraus de pedra e escadinha na frente
    v.box(x0, y0, 0, S, S, 1, 'cinza'); v.box(x0 + 1, y0 + 1, 1, S - 2, S - 2, 1, 'branco');
    v.box(cx - 1, y0 + S, 0, 3, 1, 1, 'branco'); v.box(cx - 1, y0 + S - 1, 1, 3, 1, 1, 'branco');
    let z = 2;
    for (let i = 0; i < n; i++) {
      const w = larg(i), a0 = (S - w) >> 1, h = i ? o + 5 : o + 4, ult = i === n - 1, e = w + 2 * o, b0 = a0 - o, w2 = ult ? 0 : larg(i + 1), a2 = ult ? 99 : (S - w2) >> 1;
      const viga = h - o - 1, vao = w > 9 ? 4 : w > 6 ? 3 : 2;
      // corpo fechado: pilares, viga logo abaixo do beiral e janelas treliçadas
      v.box(x0 + a0, y0 + a0, z, w, w, h, (I, J, a) => {
        const f = J === w - 1 ? I : I === w - 1 ? J : -1; if (f < 0) return 'creme';
        const q = Math.min(f, w - 1 - f); if (q === 0 || a >= viga) return cor;
        if (!i && J === w - 1) { const t = Math.abs(I + a0 - m); if (t < 3) return t === 2 ? cor : t ? 'marrom' : 'preto'; return a === 0 ? 'creme' : (f + a) % 2 ? 'marrom' : 'creme'; } // porta de duas folhas, apoiada na base
        if (w > 4 && q % vao === 0) return cor;
        return a === 0 ? 'creme' : (f + a) % 2 ? 'marrom' : 'creme';
      });
      z += h;
      // telhado: fiadas em curva, espigões pretos e cantos erguidos em quartos de bloco
      for (let J = 0; J < e; J++) for (let I = 0; I < e; I++) {
        const X = b0 + I, Y = b0 + J; if (!ult && X >= a2 && X < a2 + w2 && Y >= a2 && Y < a2 + w2) continue;
        const mi = Math.min(I, e - 1 - I), mj = Math.min(J, e - 1 - J), r = Math.min(mi, mj), c = Math.max(mi, mj);
        telha(x0 + X, y0 + Y, z + sobe(r) + (r ? 0 : Math.max(0, 0.5 - c * 0.25)), mi === mj ? 'preto' : 'cinza');
      }
      if (ult) z += sobe((e - 1) >> 1) + 1;
    }
    // o flush só guarda as faces vistas: completa as duas paredes de trás do térreo, onde dá para andar
    const w = larg(0), A = x0 + ((S - w) >> 1), C = y0 + ((S - w) >> 1);
    for (let a = 2; a < o + 6; a++) for (let t = 0; t < w - 1; t++) for (const [X, Y] of t ? [[A + t, C], [A, C + t]] : [[A, C]]) if (v.has(X, Y, a + 1) || v.has(X + 1, Y + 1, a + 1)) telha(X, Y, a, t ? 'creme' : cor);
    v.flush();
    // sorin
    const ouro = (X, Y, Z) => telha(X, Y, Z, 'amarelo');
    for (let a = 0; a < (S < 15 ? 7 : 10); a++) { ouro(cx, cy, z + a); if (a === 0 || a === 3 || (a === 6 && S > 14)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ouro(cx + dx, cy + dy, z + a); }
    const l = acha(k, ['Sprfestival_lantern_Fufu', 'city_haaziq_lanterne3']); if (l) for (const X of [cx - 3, cx + 3]) k.poe(l, X, y0 + S, 0, 4, 'luz');
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
