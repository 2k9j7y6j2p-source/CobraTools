/* Obras prontas: peças que ocupam um retângulo w×d do projeto (rua, praça, estátua, loja…).
   E.obra(tipo, {nome, genero:'a'|'o', palavras:/regex sem acento/, tam:[w,d], min:[w,d], grupo, opcoes, faz(k,p)})
   k é a Prancheta: coordenadas LOCAIS (0,0 = fundo à esquerda; x cresce p/ direita, y cresce p/ a frente; a câmera vê as faces +x e +y). */
(function (G) {
  'use strict';
  const E = G.Estudio, FAZ = E.FAZ;
  E.OBRAS = {};
  const COR = { creme: 1, amarelo: 2, laranja: 3, rosa: 4, vermelho: 5, marrom: 6, verde: 7, lima: 8, roxo: 9, violeta: 10, azul: 11, 'azul claro': 12, cinza: 13, branco: 14 };
  const sobe = (c) => { const m = G.mobi(c); return m ? Math.max(0, m.z || 0) : 0; };
  class Prancheta {
    constructor(o, p) { this.o = o; this.p = p; this.W = p.w; this.D = p.d; this.z = p._z || 0; this.sorte = G.sorteio((p.semente || p.id) + '|obra'); }
    tem(c) { return !!G.mobi(c); }
    cor(c) { return c === 'preto' ? 'bc_block_n' : 'bc_block_1*' + (COR[c] || 14); }
    // mobi na casa local x,y e altura z (acima do chão da obra). Fora do retângulo ou fora do catálogo: não põe e devolve null
    poe(c, x, y, z, rot, grupo, st) { if (!G.mobi(c)) return null; const g = G.pegada(c, G.giro(c, rot || 0)); if (x < 0 || y < 0 || x + g[0] > this.W || y + g[1] > this.D) return null; const d = this.o.porta; if (d && !E.raso(G.mobi(c)) && (z || 0) < 2.2 && d.x >= this.p.x + x && d.x < this.p.x + x + g[0] && d.y >= this.p.y + y && d.y < this.p.y + y + g[1]) return null; return this.o.poe(this.p, c, this.p.x + x, this.p.y + y, this.z + (z || 0), rot || 0, grupo || 'movel', st ? { st } : null); }
    // piso (cobre o retângulo com o mobi de chão)
    chao(c, x, y, w, d, rot, st) { const m = G.mobi(c); if (!m) return; const r = G.giro(c, rot == null ? m.dirs[0] : rot), [a, b] = G.pegada(c, r); for (let j = y; j + b <= y + d; j += b) for (let i = x; i + a <= x + w; i += a) this.poe(c, i, j, 0, r, 'piso', st); }
    // caixa de blocos coloridos 1×1×1, oca: só as faces que a câmera vê (+x, +y) e o topo. pinta(x,y,z) pode devolver outra cor, ou false p/ deixar aberto
    caixa(cor, x, y, z, w, d, h, pinta, semTopo) { for (let k = 0; k < h; k++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { if (!(i === w - 1 || j === d - 1 || (k === h - 1 && !semTopo))) continue; const q = pinta ? pinta(i, j, k) : null; if (q === false) continue; this.poe(this.cor(q || cor), x + i, y + j, z + k, 0, 'bloco'); } }
    // telhado de telhas. agua: 'duas' (cumeeira ao longo de x), 'uma' (cai p/ a frente)
    telhado(c, x, y, z, w, d, agua, passo) { const ps = passo || 0.5; for (let j = 0; j < d; j++) { const i = d - 1 - j, e = agua === 'uma' ? i : Math.min(i, j); for (let a = 0; a < w; a++) this.poe(c, x + a, y + j, z + e * ps, 4, 'telhado'); } }
    // coluna de apoio do chão z até a altura h
    coluna(c, x, y, z, h) { const m = G.mobi(c); if (!m) return; const alto = Math.max(0.5, m.top - 0.5), u = sobe(c) > 0.4 ? sobe(c) : alto; for (let a = 0; a + 0.3 < h; a += u) this.poe(c, x, y, z + (a + alto > h + 0.2 && a > 0 ? Math.max(0, h - alto) : a), m.dirs[0], 'coluna'); }
    sobe(c) { return sobe(c); }
  }
  E.Prancheta = Prancheta;
  E.obra = function (tipo, d) {
    E.OBRAS[tipo] = { tipo, genero: 'o', grupo: 'obra', min: d.tam, ...d }; E.NOMES[tipo] = d.nome; if (!E.ORDEM.includes(tipo)) E.ORDEM.push(tipo); E.TIPOS.push(tipo);
    FAZ[tipo] = {
      terreno(o, p) { p._z = p.nivel != null ? p.nivel : o.nivel(p.x, p.y, p.w, p.d); o.aplaina(p.x, p.y, p.w, p.d, p._z); o.marca(p, p.x, p.y, p.w, p.d); },
      obra(o, p) { d.faz(new Prancheta(o, p), p); },
    };
  };

  // ---------- rua: calçada com meio-fio, asfalto de duas faixas, faixa de pedestre, carros e tudo o que fica na calçada
  const CARROS = ['MB_g63', 'habblet_sportcar_02', 'hween_c25_retrocar1', 'MB_slr', 'habblet_sportcar_01', 'MB_pullman_s600'];
  E.obra('rua', { nome: 'Rua', genero: 'a', palavras: /\b(ruas?|avenidas?|estradas?|asfalto|calcadas?)\b/, tam: [40, 8], min: [12, 8], grupo: 'rua', opcoes: 'carros:true|false, calcada:true', faz(k, p) {
    const emX = p.w >= p.d, L = emX ? p.w : p.d, T = emX ? p.d : p.w, cal = p.calcada === false || T < 8 ? 0 : 2, pista = T - 2 * cal, meio = 2 * Math.round(L / 4);
    const em = (c, a, t, z, rot, gr, st) => (emX ? k.poe(c, a, t, z, rot, gr, st) : k.poe(c, t, a, z, rot === 4 ? 2 : rot === 0 ? 6 : rot === 2 ? 4 : rot, gr, st));
    for (let a = 0; a + 2 <= L; a += 2) {
      if (cal) { em('urban_sidewalk', a, 0, 0, 4, 'piso'); em('urban_sidewalk', a, T - 2, 0, 0, 'piso'); }
      for (let t = 0; t + 2 <= pista; t += 2) { const faixa = L >= 16 && a === meio; if (faixa) em('tokyo_c18_road', a, cal + t, 0, emX ? 0 : 2, 'piso'); else em('hween_c15_road', a, cal + t, 0, 0, 'piso', t === 2 * Math.floor(pista / 4) ? 1 : 0); }
    }
    if (p.carros !== false) for (const t of pista >= 4 ? [cal, cal + pista - 2] : [cal]) { let a = 1 + (t === cal ? 0 : 5), i = (k.sorte() * 6) | 0; while (a < L - 4) { const c = CARROS[i++ % CARROS.length], r = G.giro(c, emX ? 2 : 4), g = G.pegada(c, r), comp = emX ? g[0] : g[1]; if (L >= 16 && a < meio + 3 && a + comp > meio - 1) { a = meio + 3; continue; } if (a + comp <= L) (emX ? k.poe(c, a, t, 0.1, r, 'carro') : k.poe(c, t, a, 0.1, r, 'carro')); a += comp + 3 + ((k.sorte() * 4) | 0); } }
    if (!cal) return; const alto = 0.3, A = ['br_c25_lamppost', 'es_bench', 'Habblet_HN_16', null, 'Orelhao_Blet', 'br_c25_lamppost', 'hblooza_hotdog', null, 'busbord', 'es_bench'], B = ['br_c25_lamppost', null, 'Habblet_HN_16', 'loljohn_bicycle', null, 'br_c25_lamppost', 'br_c25_caramelodog', null, 'Habblet_HN_05', null];
    for (const [t, l, rot] of [[0, A, 4], [T - 1, B, 4]]) for (let a = 1, i = 0; a < L - 1; a += 3, i++) { const c = l[i % l.length]; if (c && Math.abs(a - meio - 0.5) > 2) em(c, a, t, alto, rot, 'rua'); }
  } });

  // ---------- estátua em pedestal com degrau
  E.ESTATUAS = { anjo: 'hp_angel', pensador: 'diamond_paint39', rei: 'Bellarose_Chase_estatua2', dragao: 'BW_DragonStatue', gargula: 'BW_GargoyleStatue', leao: 'cstm_j21_golden_lion', cavaleiro: 'hogwartsknight', bruxo: 'leheart_hogwartsestatue3', obelisco: 'anc_trophy_obsidian', hera: 'hween_c26_ivystatue', icaro: 'hp_icarus', deusa: 'greek' };
  const estatuaDe = (p) => [E.ESTATUAS[p.estatua], p.mobi && E.resolver(p.mobi), 'hp_angel'].find((c) => c && G.mobi(c));
  E.obra('estatua', { nome: 'Estátua', genero: 'a', palavras: /\b(estatuas?|monumentos?|esculturas?|obeliscos?)\b/, tam: [5, 5], min: [3, 3], grupo: 'monumento', opcoes: 'estatua:' + Object.keys(E.ESTATUAS).slice(0, 11).join('|') + ', cor', faz(k, p) {
    const cx = (p.w - 1) >> 1, cy = (p.d - 1) >> 1; const b = p.w >= 5 && p.d >= 5 ? 1 : 0; if (b) k.caixa(p.corPiso || 'creme', cx - 2, cy - 2, 0, 5, 5, 1);
    k.caixa(p.cor || 'cinza', cx - 1, cy - 1, b, 3, 3, 1); k.poe(k.cor('branco'), cx, cy, b + 1, 0, 'bloco'); k.poe(estatuaDe(p), cx, cy, b + 2, 4, 'estatua');
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
