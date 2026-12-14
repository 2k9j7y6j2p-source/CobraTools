/* Base do gerador de quartos: sorteio com semente, medidas dos mobis, ocupação e exportação. Funciona no node e no navegador. */
(function (G) {
  'use strict';
  G.ALT_ANDAR = 4;                       // altura de um andar (parede de 4, degraus de 1)
  // sorteio repetível: mesma semente = mesmo quarto
  G.semente = function (t) { let h = 2166136261; for (const c of String(t)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  G.sorteio = function (s) {
    let a = (typeof s === 'number' ? s : G.semente(s)) >>> 0;
    const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
    r.um = (l) => l[Math.floor(r() * l.length)];
    r.sim = (p) => r() < p;
    r.baralha = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    return r;
  };
  G.EXTRAS = G.EXTRAS || new Map();         // mobis do catálogo do hotel que o kit não mediu (altura desconhecida)
  G.mobi = (c) => (G.MOBIS && Object.prototype.hasOwnProperty.call(G.MOBIS, c) ? G.MOBIS[c] : null) || G.EXTRAS.get(c) || null;
  // pegada já girada: em rot 2 e 6 largura e fundo trocam
  G.pegada = (c, rot) => { const m = G.mobi(c) || { w: 1, d: 1 }; return rot % 4 === 2 ? [m.d, m.w] : [m.w, m.d]; };
  G.celulas = (it) => { const [a, b] = G.pegada(it.c, it.rot), o = []; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) o.push([it.x + i, it.y + j]); return o; };
  // giro que existe no desenho: se o mobi só tem 0/2, 4 vira 0 e 6 vira 2 (e vice-versa)
  G.giro = (c, rot) => { const m = G.mobi(c), d = (m && m.dirs && m.dirs.length) ? m.dirs : [0, 2, 4, 6]; if (d.includes(rot)) return rot; const o = (rot + 4) % 8; return d.includes(o) ? o : d[0]; };
  // altura real de empilhar (o pacote do hotel manda; aqui usamos a do desenho)
  G.altura = (c) => { const m = G.mobi(c); return m ? (m.z || 0) : 0; };
  G.chave = (x, y) => x + ',' + y;
  const COD = '0123456789abcdefghijklmnopqrstuvwxyz';
  // plano -> cópia no formato do app (aba Colar)
  G.exportar = function (p, titulo) {
    const rows = p.alt.map((l) => l.map((h) => (h < 0 ? 'x' : COD[h])).join(''));
    // um fio acima do piso: tapete por cima do piso, móvel por cima do tapete (senão o piso tapa a frente da cama no desenho)
    const SOBRE = { tapete: 0.02, movel: 0.03, luz: 0.03, planta: 0.03, enfeite: 0.03, externo: 0.03 }, cota = (i) => i.z + (SOBRE[i.grupo] && Math.abs(i.z - ((p.alt[i.y] || [])[i.x] || 0)) < 0.005 ? SOBRE[i.grupo] : 0);
    return {
      format: 'copiador-de-quarto', version: 1, exportedAt: new Date(0).toISOString(), hotel: 'www.habblet.city', title: titulo || 'Quarto gerado', ideia: titulo || 'Quarto gerado',
      room: { id: null, model: 'custom', heightmap: rows.join('\r'), floorExact: true, pisoCode: true, door: p.porta, paint: {}, wallHeight: -1 },
      floor: p.itens.map((i) => { const m = G.mobi(i.c) || {}; return { name: m.n || i.c, classname: i.c, spriteId: i.id || m.id, x: i.x, y: i.y, z: Math.round(cota(i) * 100) / 100, rot: i.rot, state: String(i.st || 0) }; }),
      wall: [],
    };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
