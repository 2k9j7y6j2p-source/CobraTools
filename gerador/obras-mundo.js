(function (G) {
  'use strict';
  const E = G.Estudio;
  const C = (p, d) => p.cor || d;
  const R = Math.round, cl = (a, b, c) => Math.max(b, Math.min(c, a));
  // voxels de blocos coloridos: só as faces visíveis viram mobis
  function Vox(k) {
    const m = new Map(), id = (x, y, z) => z * 65536 + y * 256 + x;
    const v = {
      set(x, y, z, c) { x = R(x); y = R(y); z = R(z); if (x < 0 || y < 0 || z < 0 || x >= k.W || y >= k.D) return; m.set(id(x, y, z), c); },
      del(x, y, z) { m.delete(id(R(x), R(y), R(z))); },
      has(x, y, z) { return m.has(id(x, y, z)); },
      box(x, y, z, w, d, h, c) { for (let a = 0; a < h; a++) for (let b = 0; b < d; b++) for (let i = 0; i < w; i++) v.set(x + i, y + b, z + a, typeof c === 'function' ? c(i, b, a) : c); },
      disc(cx, cy, z, r2, c) { const r = Math.ceil(Math.sqrt(r2)); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r2) v.set(cx + dx, cy + dy, z, typeof c === 'function' ? c(dx, dy) : c); },
      flush() { for (const [key, c] of m) { const x = key & 255, y = (key >> 8) & 255, z = key >> 16, vx = m.has(id(x + 1, y, z)), vy = m.has(id(x, y + 1, z)), vz = m.has(id(x, y, z + 1)); if (vx && vy && (vz || m.has(id(x + 1, y + 1, z + 1)))) continue; k.poe(k.cor(c), x, y, z, 0, 'bloco'); } },
    };
    return v;
  }
  E.Vox = Vox;
  const acha = (k, l) => l.find((c) => k.tem(c));
  const TELHAS = ['nify_toit_marron_chalet', 'br_c25_telhabaixa', 'cutiezor_roof_recolor_2', 'nify_toit_noir_chalet'];
  const pegaCor = (p, d) => p.cor || d;
  // telhado com cumeeira ao longo de y (empena para a frente); duas águas
  function telhadoY(k, tile, x0, x1, y0, y1, z, pula) { for (let x = x0; x <= x1; x++) { const e = Math.min(x - x0, x1 - x); for (let y = y0; y <= y1; y++) { if (pula && pula(x, y)) continue; k.poe(tile, x, y, z + e * 0.5, 2, 'telhado'); } } }
  const empena = (v, x0, x1, y, z, cor, cor2) => { for (let x = x0; x <= x1; x++) { const e = Math.min(x - x0, x1 - x), n = Math.floor((e + 1) * 0.5 + 0.0); for (let a = 0; a < n; a++) v.set(x, y, z + a, a === n - 1 && cor2 ? cor2 : cor); } };

  // ---------------- igreja
  E.obra('igreja', { nome: 'Igreja', genero: 'a', palavras: /\b(igrejas?|capelas?|catedrais?|matriz)\b/, tam: [15, 20], min: [13, 16], grupo: 'monumento', opcoes: 'cor, altura (da torre)', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cx = W >> 1, par = C(p, 'branco'), hn = W >= 19 ? 5 : 4, nx0 = cx - hn, nx1 = cx + hn, wallH = 5, ny0 = 1, nfy = D - 3, ty0 = D - 6, ty1 = D - 2, Ht = cl(p.altura || 10, 9, 20), tile = acha(k, TELHAS);
    v.box(nx0, ny0, 0, 2 * hn + 1, nfy - ny0 + 1, wallH, (i, b, a) => (a === 0 ? 'cinza' : a === wallH - 1 ? 'creme' : par));
    v.box(cx - 2, ty0, 0, 5, 5, Ht, (i, b, a) => (a === 0 || a === Ht - 1 ? 'cinza' : par));
    // campanário fechado: 3 faces cheias com janelas escuras pintadas
    v.box(cx - 1, ty1 - 3, Ht, 3, 3, 3, (i, b, a) => (a === 1 && ((b === 2 && i === 1) || (i === 2 && b === 1)) ? 'preto' : a === 1 && ((i + b) % 2 === 0) ? 'creme' : par));
    v.box(cx - 2, ty1 - 4, Ht + 3, 5, 5, 1, 'marrom'); v.box(cx - 1, ty1 - 3, Ht + 4, 3, 3, 2, 'marrom'); v.box(cx, ty1 - 2, Ht + 6, 1, 1, 3, 'marrom');
    for (let a = 0; a < 3; a++) v.set(cx, ty1 - 2, Ht + 9 + a, 'amarelo'); v.set(cx - 1, ty1 - 2, Ht + 10, 'amarelo'); v.set(cx + 1, ty1 - 2, Ht + 10, 'amarelo');
    empena(v, nx0, nx1, nfy, wallH, par); empena(v, nx0, nx1, ny0, wallH, par);
    if (tile) telhadoY(k, tile, nx0 - 1, nx1 + 1, 0, nfy, wallH, (x, y) => x >= cx - 2 && x <= cx + 2 && y >= ty0);
    // pilastras e janelas na lateral direita
    for (let y = ny0 + 1; y < nfy; y++) { const t = (y - ny0) % 3; if (t === 0) v.box(nx1 + 1, y, 0, 1, 1, wallH - 1, (i, b, a) => (a === 0 ? 'cinza' : 'creme')); else if (y < nfy - 1) k.poe('Habblet_MR_06', nx1 + 1, y, 1, 2, 'janela'); }
    k.poe('br_c25_portabrasileira', cx, D - 1, 0, 4, 'porta'); k.poe('Habblet_MR_06', cx, D - 1, 3.5, 4, 'janela');
    k.poe('Habblet_MR_06', cx - 3, D - 2, 1, 4, 'janela'); k.poe('Habblet_MR_06', cx + 3, D - 2, 1, 4, 'janela');
    k.poe('Habblet_MR_06', cx + 3, ty0 + 2, 7, 2, 'janela'); v.flush();
  } });

  // ---------------- farol
  E.obra('farol', { nome: 'Farol', genero: 'o', palavras: /\b(far[oó]is|farol|farois|faroletes?)\b/, tam: [9, 9], min: [7, 7], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cx = W >> 1, cy = D >> 1, H = Math.max(13, p.altura || 18), base = 3, zs = H - 7, big = W >= 9 && D >= 9, rb = big ? 11 : 8;
    for (let z = 0; z < base; z++) v.disc(cx, cy, z, rb, 'cinza');
    for (let z = base; z < zs; z++) { const t = (z - base) / (zs - base), r2 = t < 0.5 ? 5 : t < 0.8 ? 4 : 2, Rm = Math.floor(Math.sqrt(r2)), banda = Math.floor((z - base) / 3) % 2 ? 'vermelho' : C(p, 'branco'), jan = (z - base) % 5 === 2 && z > base + 1;
      v.disc(cx, cy, z, r2, (dx, dy) => (jan && ((dx === 0 && dy === Rm) || (dx === Rm && dy === 0)) ? 'preto' : banda)); }
    v.disc(cx, cy, zs, 5, 'preto'); v.disc(cx, cy, zs + 1, 5, (dx, dy) => (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? 'cinza' : 'preto'));
    v.disc(cx, cy, zs + 2, 2, (dx, dy) => (dx && dy ? 'cinza' : 'amarelo')); v.disc(cx, cy, zs + 3, 2, (dx, dy) => (dx && dy ? 'cinza' : 'amarelo'));
    v.disc(cx, cy, zs + 4, 2, 'vermelho'); v.set(cx, cy, zs + 5, 'vermelho'); v.set(cx, cy, zs + 6, 'preto');
    k.poe('br_c25_portabrasileira', cx, cy + (big ? 4 : 3), 0, 4, 'porta'); v.flush();
  } });

  // ---------------- moinho
  E.obra('moinho', { nome: 'Moinho', genero: 'o', palavras: /\b(moinhos?|cata-?vento)\b/, tam: [11, 11], min: [9, 9], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cx = W >> 1, cy = D - 5, H = Math.max(9, p.altura || 11), par = C(p, 'branco');
    for (let z = 0; z < 3; z++) v.disc(cx, cy, z, 11, 'cinza');
    for (let z = 3; z < H; z++) v.disc(cx, cy, z, 5, (dx, dy) => ((z === 6 || z === 9) && ((dx === 0 && dy === 2) || (dx === 2 && dy === 0)) ? 'preto' : z === H - 1 ? 'marrom' : par));
    v.disc(cx, cy, H, 8, 'marrom'); v.disc(cx, cy, H + 1, 2, 'marrom'); v.disc(cx, cy, H + 2, 2, 'marrom'); v.set(cx, cy, H + 3, 'marrom'); v.set(cx, cy, H + 4, 'preto');
    const hy = cy + 3, hz = H - 2, L = Math.min((W - 1) >> 1, hz - 3);
    v.set(cx, hy, hz, 'preto');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 1; i <= L; i++) { v.set(cx + sx * i, hy, hz + sz * i, 'marrom'); if (i >= 2) v.set(cx + sx * i - sx, hy, hz + sz * i, 'creme'); }
    k.poe('br_c25_portabrasileira', cx, cy + 4, 0, 4, 'porta'); v.flush();
  } });

  // ---------------- ponte
  E.obra('ponte', { nome: 'Ponte', genero: 'a', palavras: /\b(pontes?|viadutos?|passarelas?)\b/, tam: [26, 8], min: [16, 5], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), bl = Math.max(2, R(W / 9)), xs = bl, xe = W - 1 - bl, S = xe - xs + 1, y0 = 1, y1 = D - 2, hm = cl(p.altura || 4, 3, 5), corpo = C(p, 'cinza');
    const h = (x) => (x < xs || x > xe ? 1 : Math.min(hm, x - xs + 2, xe - x + 2));
    const n = Math.max(1, Math.floor((S - 2) / 8)), aw = Math.floor((S - 2 * (n + 1)) / n), off = 2 + ((S - 2 * (n + 1) - aw * n) >> 1), ah = hm - 1;
    for (let x = 0; x < W; x++) { const banco = x < xs || x > xe; for (let y = 0; y < D; y++) { if (banco) { const dentro = y >= y0 && y <= y1; v.box(x, y, 0, 1, 1, 1, (x === xs - 1 || x === xe + 1) && !dentro ? 'cinza' : dentro ? 'creme' : 'verde'); } else if (y >= y0 && y <= y1) v.box(x, y, 0, 1, 1, h(x), (i, b, a) => (a === h(x) - 1 ? 'creme' : corpo)); } }
    for (let i = 0; i < n; i++) { const a0 = xs + off + i * (aw + 2); for (let z = 0; z < ah; z++) { const ins = z === ah - 1 ? Math.min(2, (aw - 1) >> 1) : z === ah - 2 && ah > 2 ? 1 : 0; for (let x = a0 + ins; x < a0 + aw - ins; x++) for (let y = y0; y <= y1; y++) v.del(x, y, z); } }
    for (let x = xs; x <= xe; x++) for (let y = 0; y < D; y++) if (!v.has(x, y, 0)) k.poe('hbt_clearwater_summer', x, y, 0, 4, 'agua');
    for (let x = xs; x <= xe; x++) for (const y of [y0, y1]) k.poe('Timeturnerbalustrade', x, y, h(x), 4, 'corrimao');
    v.flush();
  } });

  // ---------------- pirâmide
  E.obra('piramide', { nome: 'Pirâmide', genero: 'a', palavras: /\b(piramides?|egito|egipcia)\b/, tam: [21, 23], min: [11, 13], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k); let S = Math.min(W, D - 2); if (S % 2 === 0) S--; const x0 = (W - S) >> 1, y0 = D - 2 - S, nl = (S + 1) >> 1, hs = Math.max(1, p.altura ? R(p.altura / nl) : 1), cor = C(p, 'creme');
    for (let l = 0; l < nl; l++) v.box(x0 + l, y0 + l, l * hs, S - 2 * l, S - 2 * l, hs, (i, b, a) => (l >= nl - 3 ? 'amarelo' : l === 0 ? 'marrom' : cor));
    const cx = x0 + (S >> 1); k.poe('door_neat_02', cx, y0 + S, 0, 4, 'porta'); v.flush();
  } });

  // ---------------- Cristo Redentor
  E.obra('cristo', { nome: 'Cristo Redentor', genero: 'o', palavras: /\b(cristo|redentor)\b/, tam: [25, 17], min: [17, 11], grupo: 'monumento', opcoes: 'altura (da estátua)', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cx = W >> 1, cy = D >> 1, Hs = Math.max(14, p.altura || R((Math.min(W - 3, 25)) / 0.93)), A = Math.min((W - 1) >> 1, R(Hs * 0.46)), ARM = R(Hs * 0.74), Pd = R(Hs * 0.27);
    for (let t = 0; t < 3; t++) { const ix = 1 + 2 * t, iy = Math.min(1 + 2 * t, (D - 7) >> 1); v.box(ix, iy, t, W - 2 * ix, D - 2 * iy, 1, (i, b, a) => (t === 2 ? 'creme' : 'cinza')); }
    v.box(cx - 3, cy - 2, 3, 7, 5, Pd, (i, b, a) => (a === Pd - 1 ? 'cinza' : 'creme'));
    const z0 = 3 + Pd, wd = (z) => (z < 5 ? 5 : z >= ARM - 4 ? 5 : 3);
    for (let z = 0; z <= ARM; z++) { const w = wd(z) >> 1; for (let dx = -w; dx <= w; dx++) for (let dy = -1; dy <= 1; dy++) v.set(cx + dx, cy + dy, z0 + z, 'branco'); }
    for (let dx = 3; dx <= A; dx++) for (const s of [-1, 1]) { for (let dy = 0; dy <= 1; dy++) { v.set(cx + s * dx, cy + dy, z0 + ARM, 'branco'); if (dx <= A * 0.65) v.set(cx + s * dx, cy + dy, z0 + ARM - 1, 'branco'); } }
    v.set(cx, cy, z0 + ARM + 1, 'branco'); v.set(cx, cy + 1, z0 + ARM + 1, 'branco'); const hh = 5;
    for (let a = 0; a < hh; a++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (a === 0 || a === hh - 1 ? !(dx && dy) : true) v.set(cx + dx, cy + dy, z0 + ARM + 1 + a, 'branco');
    k.poe('door_neat_02', cx, cy + 3, 3, 4, 'porta'); v.flush();
  } });

  // ---------------- Torre Eiffel
  E.obra('torreeiffel', { nome: 'Torre Eiffel', genero: 'a', palavras: /\b(torres? eiffel|eiffel|torre (de )?paris)\b/, tam: [17, 17], min: [11, 11], grupo: 'monumento', opcoes: 'altura', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cx = W >> 1, cy = D >> 1, w0 = Math.min(cx, cy) - 1, H = Math.max(24, p.altura || R(W * 2.3)), zm = 0.6 * H, M = 'marrom';
    const w = (z) => (z >= zm ? 0 : w0 * Math.pow(1 - z / zm, 1.8)), th = (z) => (z < 0.3 * H ? 2 : z < 0.78 * H ? 2 : 1);
    for (let z = 0; z < H; z++) { const t = th(z), hi = Math.max(R(w(z)), R(w(z + 1))), lo = Math.max(0, Math.min(R(w(z)), R(w(z + 1))) - (t - 1)); if (z >= 0.78 * H) { v.set(cx, cy, z, M); continue; }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let a = lo; a <= hi; a++) for (let b = lo; b <= hi; b++) v.set(cx + sx * a, cy + sy * b, z, M); }
    const z1 = R(0.17 * H), z2 = R(0.36 * H), z3 = R(0.78 * H), beams = [z1, z2], ex = Math.max(3, R(H / 8)); for (let z = ex; z < zm; z += ex) beams.push(z);
    const wr = (z) => R(w(z));
    for (const z of beams) { const o = wr(z); for (let a = -o; a <= o; a++) { v.set(cx + a, cy + o, z, M); v.set(cx + o, cy + a, z, M); } }
    const bs = [...new Set(beams)].sort((a, b) => a - b);
    for (let i = 0; i + 1 < bs.length; i++) { const a = bs[i], b = bs[i + 1]; if (a < z1 - 1 && false) continue; for (let z = a; z <= b; z++) { const f = (z - a) / (b - a), o = wr(z), o1 = wr(a), o2 = wr(b), x1 = R(-o1 + (o2 + o1) * f), x2 = R(o1 - (o1 + o2) * f); if (Math.abs(x1) <= o) { v.set(cx + x1, cy + o, z, M); v.set(cx + o, cy + x1, z, M); } if (Math.abs(x2) <= o) { v.set(cx + x2, cy + o, z, M); v.set(cx + o, cy + x2, z, M); } } }
    for (const z of [z1, z2]) { const o = wr(z) + 1; for (let a = -o; a <= o; a++) for (const e of [o, -o]) { v.set(cx + a, cy + e, z, 'cinza'); v.set(cx + e, cy + a, z, 'cinza'); } }
    // arcos entre as pernas
    const wA = Math.max(2, w0 - 2), zA = Math.max(2, R(z1 * 0.85)); for (let x = -wA; x <= wA; x++) { const z = R(zA * Math.sqrt(1 - (x / wA) * (x / wA))), o = wr(z); v.set(cx + x, cy + o, z, M); v.set(cx + x, cy + o, z + 1, M); v.set(cx + o, cy + x, z, M); v.set(cx + o, cy + x, z + 1, M); }
    v.box(cx - 1, cy - 1, z3, 3, 3, 2, 'cinza'); for (let z = z3 + 2; z < H; z++) v.set(cx, cy, z, 'cinza'); v.flush();
  } });

  // ---------------- arco do triunfo
  E.obra('arco', { nome: 'Arco do Triunfo', genero: 'o', palavras: /\b(arcos? (do |de )?triunfo|arcos? triunfal|triunfo)\b/, tam: [19, 11], min: [13, 9], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cx = W >> 1, cy = D >> 1, bx = 1, by = 1, Wb = W - 2, Db = D - 2, H = Math.max(12, p.altura || R(Wb * 1.05)), cor = C(p, 'creme'), yf = D - 2, xr = W - 2;
    v.box(bx, by, 0, Wb, Db, H - 5, (i, b, a) => (a === 0 ? 'cinza' : cor));
    v.box(0, 0, H - 5, W, D, 1, 'branco');
    v.box(bx, by, H - 4, Wb, Db, 4, (i, b, a) => (a === 3 ? 'branco' : ((i % 3 === 1) && a >= 1 && a <= 2 ? 'cinza' : cor)));
    const aw = (R(Wb * 0.4) | 1), hw = aw >> 1, ah = R(H * 0.55);
    for (let z = 0; z < ah; z++) { const zc = ah - 1 - hw; let half = hw; if (z > zc) half = Math.floor(Math.sqrt(hw * hw + 0.5 - (z - zc) * (z - zc))); for (let x = -half; x <= half; x++) for (let y = 0; y < D; y++) v.del(cx + x, y, z); }
    const sh = Math.max(4, R(ah * 0.6)), sw = 1;
    for (let z = 0; z < sh; z++) { const half = z === sh - 1 ? 0 : sw; for (let y = -half; y <= half; y++) for (let x = 0; x < W; x++) v.del(x, cy + y, z); }
    // arquivolta clara no vão da frente e da direita
    const rim = (fix, eixoX) => { for (let z = 0; z < H - 5; z++) for (let t = 1; t < (eixoX ? W - 1 : D - 1); t++) { const x = eixoX ? t : fix, y = eixoX ? fix : t; if (!v.has(x, y, z)) continue; const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const tt = t + a, zz = z + b; const xx = eixoX ? tt : fix, yy = eixoX ? fix : tt; return zz >= 0 && tt > 0 && tt < (eixoX ? W - 1 : D - 1) && !v.has(xx, yy, zz) && zz < H - 5; }); if (viz) v.set(x, y, z, 'branco'); } };
    rim(yf, true); rim(xr, false); v.flush();
  } });

  // ---------------- coliseu
  E.obra('coliseu', { nome: 'Coliseu', genero: 'o', palavras: /\b(coliseus?|colosseum|colosseu|anfiteatros?)\b/, tam: [23, 19], min: [17, 13], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cxm = (W - 1) / 2, cym = (D - 1) / 2, a = (W - 1) / 2 - 1, b = (D - 1) / 2 - 1, H = Math.max(7, p.altura || 10), cor = C(p, 'creme');
    const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < D && Math.hypot((x - cxm) / (a + 0.5), (y - cym) / (b + 0.5)) <= 1;
    const dist = Array.from({ length: D }, () => Array(W).fill(0)), fila = [];
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (dentro(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !dentro(x + i, y + j))) { dist[y][x] = 1; fila.push([x, y]); }
    for (let q = 0; q < fila.length; q++) { const [x, y] = fila[q]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (dentro(x + i, y + j) && !dist[y + j][x + i]) { dist[y + j][x + i] = dist[y][x] + 1; fila.push([x + i, y + j]); } }
    let dm = 0; for (const l of dist) for (const d of l) dm = Math.max(dm, d);
    const dA = Math.max(5, Math.round(dm * 0.62)), bord = []; for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (dist[y][x] === 1) bord.push([x, y]);
    bord.sort((s, t) => Math.atan2((s[1] - cym) / b, (s[0] - cxm) / a) - Math.atan2((t[1] - cym) / b, (t[0] - cxm) / a));
    const bay = new Map(); bord.forEach(([x, y], i) => bay.set(x + ',' + y, i)); const nt = Math.floor((H - 1) / 3), arco = (x, y) => bay.has(x + ',' + y) && bay.get(x + ',' + y) % 2 === 1;
    const eixo = (x, y) => Math.abs(x - cxm) < 1.6 || Math.abs(y - cym) < 1.6;
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const d = dist[y][x]; if (!d) continue;
      if (d >= dA) { v.set(x, y, 0, 'amarelo'); continue; }
      const hh = d <= 2 ? H : Math.max(2, H - 1 - (d - 3) * 2), pier = bay.has(x + ',' + y) && !arco(x, y);
      for (let z = 0; z < hh; z++) { if (d <= 2 && z < 3 && eixo(x, y) && (Math.abs(x - cxm) < 1.6) === (y > cym) !== false && ((Math.abs(x - cxm) < 1.6 && y > cym) || (Math.abs(y - cym) < 1.6 && x > cxm))) continue;
        let c = d <= 2 ? (z % 3 === 2 ? 'branco' : cor) : (d % 2 ? cor : 'marrom'); if (d === 1 && arco(x, y) && z < H - 1 && z % 3 !== 2) continue; if (d === 2 && z < H - 1 && z % 3 !== 2 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => arco(x + i, y + j) && dist[y + j] && dist[y + j][x + i] === 1)) c = 'cinza'; v.set(x, y, z, c); } }
    // colunas aparentes diante dos pilares (frente e direita)
    const pil = acha(k, ['olympus_c25_pillar']);
    if (pil) for (const [x, y] of bord) { if (arco(x, y)) continue; for (const [i, j] of [[1, 0], [0, 1]]) if (!dentro(x + i, y + j) && x + i < W && y + j < D && !eixo(x, y)) k.poe(pil, x + i, y + j, 0, 0, 'coluna'); }
    v.flush();
  } });

  // ---------------- templo de colunas (panteão/partenon)
  E.obra('panteao', { nome: 'Panteão', genero: 'o', palavras: /\b(panteoes|panteao|panteon|partenon|acropoles?|colunatas?)\b/, tam: [19, 15], min: [13, 11], grupo: 'monumento', opcoes: 'altura (colunas, em peças), cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), par = C(p, 'branco'), np = cl(p.altura || 2, 1, 3), colH = R(np * 3), zb = 3, zc = zb + colH, tile = acha(k, TELHAS), pil = 'olympus_c25_pillar';
    for (let t = 0; t < 3; t++) v.box(t, t, t, W - 2 * t, D - 2 * t, 1, par);
    const xs = [], ys = []; const nx = Math.max(2, Math.floor((W - 5) / 2)), ny = Math.max(2, Math.floor((D - 5) / 2));
    for (let i = 0; i <= nx; i++) xs.push(R(2 + (i * (W - 5)) / nx)); for (let i = 0; i <= ny; i++) ys.push(R(2 + (i * (D - 5)) / ny));
    const col = (x, y) => k.coluna(pil, x, y, zb, colH);
    for (const x of xs) { col(x, 2); col(x, D - 3); } for (const y of ys.slice(1, -1)) { col(2, y); col(W - 3, y); }
    // cela fechada atrás das colunas
    v.box(4, 4, zb, W - 8, D - 8, colH + 1, (i, b, a) => (a === 0 ? 'cinza' : par));
    for (let x = 2; x <= W - 3; x++) for (const y of [2, D - 3]) { v.set(x, y, zc, 'creme'); v.set(x, y, zc + 1, x % 2 ? 'cinza' : par); }
    for (let y = 2; y <= D - 3; y++) for (const x of [2, W - 3]) { v.set(x, y, zc, 'creme'); v.set(x, y, zc + 1, y % 2 ? 'cinza' : par); }
    for (let x = 1; x <= W - 2; x++) for (const y of [1, D - 2]) v.set(x, y, zc + 2, par); for (let y = 1; y <= D - 2; y++) for (const x of [1, W - 2]) v.set(x, y, zc + 2, par);
    const e0 = 1, e1 = W - 2; empena(v, e0, e1, D - 2, zc + 3, par, 'cinza'); empena(v, e0, e1, 1, zc + 3, par);
    if (tile) telhadoY(k, tile, e0, e1, 1, D - 2, zc + 3);
    k.poe('greek_gate_realm', (W >> 1) - 1, D - 4, zb, 0, 'porta'); v.flush();
  } });

  // ---------------- muralha
  E.obra('muralha', { nome: 'Muralha', genero: 'a', palavras: /\b(muralhas?|ameias?)\b/, tam: [30, 7], min: [16, 5], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cor = C(p, 'cinza'), Hw = Math.max(5, p.altura || 7), Ht = Hw + 3, T = Math.min(D - 1, 7), fy = D - 2, Dw = Math.min(T, 4), cx = W >> 1;
    const pedra = () => (k.sorte() < 0.12 ? 'creme' : cor);
    v.box(0, fy - Dw + 1, 0, W, Dw, Hw, (i, b, a) => (a === 0 ? 'cinza' : a === Hw - 1 ? 'creme' : pedra()));
    for (let x = 0; x < W; x++) { if (x % 2 === 0) { v.set(x, fy, Hw, cor); v.set(x, fy - Dw + 1, Hw, cor); } }
    for (const tx of [0, W - T]) { v.box(tx, fy - T + 1, 0, T, T, Ht, (i, b, a) => (a === 0 ? 'cinza' : a === Ht - 1 ? 'creme' : (a === Ht - 3 && ((i === T >> 1 && b === T - 1) || (b === T >> 1 && i === T - 1))) ? 'preto' : pedra()));
      for (let i = 0; i < T; i++) for (let b = 0; b < T; b++) if ((i === 0 || b === 0 || i === T - 1 || b === T - 1) && (i + b) % 2 === 0) v.set(tx + i, fy - T + 1 + b, Ht, cor); }
    k.poe('BW_MarbleCastleDoor', cx - 1, D - 1, 0, 4, 'porta'); v.box(cx - 2, fy, Hw - 1, 5, 1, 1, 'branco'); v.flush();
  } });

  // ---------------- caixa d'água
  E.obra('caixadagua', { nome: "Caixa d'água", genero: 'a', palavras: /\b(caixas? ?d['’ ]?agua|reservatorios?)\b/, tam: [7, 7], min: [5, 5], grupo: 'monumento', opcoes: 'altura, cor', faz(k, p) {
    const W = k.W, D = k.D, v = Vox(k), cx = W >> 1, cy = D >> 1, o = W >= 7 && D >= 7 ? 2 : 1, Hc = Math.max(6, p.altura || 9), par = C(p, 'branco');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let z = 0; z < Hc; z++) v.set(cx + sx * o, cy + sy * o, z, 'cinza');
    for (const z of [R(Hc / 2) , Hc - 1]) for (let a = -o; a <= o; a++) for (const e of [o, -o]) { v.set(cx + a, cy + e, z, 'cinza'); v.set(cx + e, cy + a, z, 'cinza'); }
    const r2 = o === 2 ? 8 : 2; v.disc(cx, cy, Hc, r2, 'cinza');
    for (let z = 1; z <= 4; z++) v.disc(cx, cy, Hc + z, r2, z === 2 ? 'azul' : par);
    v.disc(cx, cy, Hc + 5, o === 2 ? 2 : 0, 'cinza'); v.set(cx, cy, Hc + 6, 'cinza'); v.set(cx, cy, Hc + 7, 'preto');
    for (let z = 0; z < Hc; z++) v.set(cx + o + 1, cy + o, z, 'marrom');
    k.poe('br_c25_portabrasileira', cx, cy + o + 1, 0, 4, 'porta'); v.flush();
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
