/* Relevo: formas de terreno (morro, colina, platô, ladeira, terraços, ondas, dunas, cratera, vale, cânion) e o terreno pintado com o pincel.
   {tipo:'relevo', forma, x, y, w, d, altura, material}  ·  {tipo:'relevo', pintado:true, x:0, y:0, mapa} ('.' = não mexe)
   As formas suaves nunca têm degrau maior que 1: dá para andar por elas e o chão encosta certo nas construções. */
(function (G) {
  'use strict';
  const E = G.Estudio; if (!E || !E.FAZ) return;
  const K = G.chave, lim = (v, a, b) => Math.max(a, Math.min(b, v)), antigo = E.FAZ.relevo, MAXN = 29;
  // f(u, v, A, r, c): altura a somar. u e v vão de -1 a 1; c = {i, j, w, d} em casas; r = ruído 0..1
  const domo = (u, v) => { const q = Math.min(1, Math.sqrt(u * u + v * v)); return (1 + Math.cos(Math.PI * q)) / 2; };
  const beira = (c) => Math.min(c.i, c.j, c.w - 1 - c.i, c.d - 1 - c.j);
  E.FORMAS = {
    morro: { nome: 'Morro', tam: [16, 14], altura: 5, f: (u, v, A, r) => A * domo(u, v) * (0.8 + r * 0.4) },
    colina: { nome: 'Colina', genero: 'a', tam: [22, 16], altura: 3, f: (u, v, A, r) => A * domo(u, v) * (0.85 + r * 0.3) },
    plato: { nome: 'Platô', tam: [18, 14], altura: 3, f: (u, v, A, r, c) => Math.min(A, Math.floor(beira(c)) + 1) },
    ladeira: { nome: 'Ladeira', genero: 'a', tam: [12, 14], altura: 5, f: (u, v, A, r, c) => Math.ceil(A * (1 - (c.j + 0.5) / c.d)) },
    terracos: { nome: 'Terraços', tam: [18, 16], altura: 4, f: (u, v, A, r, c) => Math.min(A, 1 + Math.floor((A * (c.d - 1 - c.j)) / c.d)) },
    ondas: { nome: 'Terreno ondulado', tam: [30, 24], altura: 3, f: (u, v, A, r) => Math.max(0, (r - 0.25) * 1.7 * A) },
    dunas: { nome: 'Dunas', tam: [26, 18], altura: 3, material: 'deserto', f: (u, v, A, r, c) => A * Math.max(0, Math.sin((c.i + c.j * 0.45 + r * 5) * 0.55)) * Math.min(1, (beira(c) + 1) / 4) },
    cratera: { nome: 'Cratera', genero: 'a', tam: [18, 16], altura: 5, material: 'rocha', f: (u, v, A) => { const q = Math.min(1, Math.sqrt(u * u + v * v)); return A * (q < 0.6 ? Math.pow(q / 0.6, 2) : 1 - (q - 0.6) / 0.4); } },
    vale: { nome: 'Vale', tam: [20, 14], altura: 3, cava: true, f: (u, v, A, r) => -A * domo(u, v) * (0.9 + r * 0.2) },
    canion: { nome: 'Cânion', tam: [26, 12], altura: 5, cava: true, duro: true, material: 'deserto', f: (u, v, A, r, c) => (Math.abs(v + (r - 0.5) * 0.5) < 0.42 ? -A : 0) },
  };
  const UM = { neve: 'FLR_shonehbx_plancheblanche', deserto: 'cstm_cait22_kerst_kleedklein', vulcao: 'dng_tile' };   // piso de 1 × 1 para o degrau estreito
  E.terreno = {
    /* chamado pelo montador depois que todas as peças acertaram o chão delas */
    suaviza(o) {
      const ch = Object.keys(o.suave || {}); if (!ch.length) return; const W = o.W, H = o.H, livre = (x, y) => o.suave[K(x, y)] && !o.dono[K(x, y)], alt = o.alt;
      const passa = (vai, junta) => { for (let volta = 0; volta < 70; volta++) { let mudou = false; const um = (x, y) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = y + b; if (i < 0 || j < 0 || i >= W || j >= H) continue; const q = junta(vai[y][x], vai[j][i]); if (q !== vai[y][x]) { vai[y][x] = q; mudou = true; } } }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (livre(x, y)) um(x, y); for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) if (livre(x, y)) um(x, y); if (!mudou) break; } };
      // piso e teto que o chão firme em volta impõe; depois, nenhum vizinho com mais de 1 de diferença
      const lo = alt.map((l, y) => l.map((h, x) => (livre(x, y) ? -99 : h))), hi = alt.map((l, y) => l.map((h, x) => (livre(x, y) ? 999 : h < 0 ? 999 : h)));
      passa(lo, (a, b) => Math.max(a, b - 1)); passa(hi, (a, b) => Math.min(a, b + 1));
      const h = alt.map((l, y) => l.map((v, x) => (livre(x, y) ? Math.max(Math.min(v, hi[y][x]), Math.min(lo[y][x], hi[y][x]), 0) : v < 0 ? 999 : v)));
      passa(h, (a, b) => Math.min(a, b + 1)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (livre(x, y)) alt[y][x] = lim(Math.round(h[y][x]), 0, MAXN);
    },
  };
  E.FAZ.relevo = {
    terreno(o, p) {
      if (p.pintado) { p.mapa.forEach((l, j) => [...l].forEach((ch, i) => { const x = p.x + i, y = p.y + j; if (ch === '.' || !o.dentro(x, y)) return; o.alt[y][x] = /x/i.test(ch) ? -1 : parseInt(ch, 36); o.nat[K(x, y)] = p; if (o.suave) delete o.suave[K(x, y)]; })); return; }
      const F = E.FORMAS[p.forma]; if (!F) return antigo.terreno(o, p);
      const r = E.ruido(p.semente || p.id), A = lim(Math.round(p.altura || F.altura), 1, 20), antes = o.alt.map((l) => l.slice()); o.suave = o.suave || {};
      for (let j = 0; j < p.d; j++) for (let i = 0; i < p.w; i++) {
        const x = p.x + i, y = p.y + j; if (!o.dentro(x, y) || antes[y][x] < 0) continue; const a = i - (i % 2), b = j - (j % 2), bloco = p.forma === 'ladeira' || p.forma === 'terracos' || p.forma === 'plato' ? [i, j] : [a + 0.5, b + 0.5];
        const h = Math.round(F.f(((bloco[0] + 0.5) / p.w) * 2 - 1, ((bloco[1] + 0.5) / p.d) * 2 - 1, A, r(a / 2, b / 2), { i: bloco[0], j: bloco[1], w: p.w, d: p.d })), k = K(x, y);
        if (!h && !F.duro && p.forma !== 'ondas') continue; o.alt[y][x] = lim(antes[y][x] + h, 0, MAXN); o.nat[k] = p; if (!F.duro) o.suave[k] = 1; else delete o.suave[k];
      }
    },
    cobre(o, p) {
      if (!p.pintado && !E.FORMAS[p.forma]) return antigo.cobre(o, p); const M = E.MATERIAL[p.material || (E.FORMAS[p.forma] || {}).material || 'verde'] || E.MATERIAL.verde, r = G.sorteio((p.semente || p.id) + '|relevo'), meu = []; for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) { const k = K(x, y); if (o.nat[k] === p && !o.dono[k] && o.alt[y][x] >= 0) meu.push([x, y, k]); }
      const antes = o.alt.map((l) => l.slice()), at = (x, y) => (o.dentro(x, y) ? Math.max(0, antes[y][x]) : 99); // a borda do quarto já é parede: não leva pedra
      // barranco de 2 ou mais ganha pedra; degrau de 1 fica só na grama, para se andar
      for (const [x, y, k] of meu) { const h = at(x, y), b = Math.min(at(x, y + 1), at(x + 1, y)); if (h - b < 2 || o.cheio[k] || o.livre[k]) continue; o.alt[y][x] = b; for (let z = b; z < h; z++) o.poe(p, M.pedra, x, y, z, 0, 'rocha'); }
      const vago = (x, y, z) => { const k = K(x, y); return o.dentro(x, y) && o.nat[k] === p && !o.dono[k] && !o.cheio[k] && !o.coberto[k] && o.alt[y][x] === z; }, chao = p.mobi ? E.resolver(p.mobi) : M.chao[0];
      const larg = (G.mobi(chao) || {}).w || 2; for (const [x, y] of meu) { const z = o.alt[y][x]; if (larg === 2 && vago(x, y, z) && vago(x + 1, y, z) && vago(x, y + 1, z) && vago(x + 1, y + 1, z)) o.chao(p, chao, x, y, 2, 2, z); }
      const um = M.um || UM[p.material || (E.FORMAS[p.forma] || {}).material]; if (um && !p.mobi && G.mobi(um)) for (const [x, y] of meu) if (vago(x, y, o.alt[y][x])) o.poe(p, um, x, y, o.alt[y][x], 0, 'piso');
      const dens = p.verde == null ? (p.pintado ? 0 : 0.025) : p.verde; if (dens > 0 && M.plantas.length) for (const [x, y, k] of meu) { const v = r(), q = r(); if (v > dens || o.cheio[k] || o.livre[k] || !o.coberto[k]) continue; const c = M.plantas[Math.floor(q * M.plantas.length)], m = G.mobi(c); if (!m || m.w > 2 || m.d > 2) continue; const cs = G.celulas({ c, x, y, rot: G.giro(c, 0) }); if (cs.every(([a, b]) => o.dentro(a, b) && o.nat[K(a, b)] === p && !o.cheio[K(a, b)] && !o.livre[K(a, b)] && !o.dono[K(a, b)] && o.alt[b][a] === o.alt[y][x])) o.poe(p, c, x, y, o.alt[y][x], 0, 'planta'); }
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
