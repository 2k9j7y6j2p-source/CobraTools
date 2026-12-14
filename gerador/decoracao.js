/* Decoração: enche cada sala de plano.salas com grupos funcionais (cama + criados + luz + tapete; sofá + mesa + poltrona…).
   Três partes: Canto (mapa de ocupação e encaixe), GRUPOS (monta cada conjunto em coordenadas locais) e RECEITAS (que conjuntos vão em cada cômodo).
   Todo conjunto é desenhado encostado na parede do FUNDO (y=0, virado para a frente); encostar na ESQUERDA é a mesma peça transposta (x<->y, rot 4<->2). */
(function (G) {
  'use strict';
  const K = (x, y) => x + ',' + y;
  const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const soma = (l, f) => l.reduce((a, b) => a + f(b), 0);
  const ate = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

  // ---------- papéis ----------
  const GRUPO = {};   // papel -> grupo do item
  const marca = (g, l) => l.split(' ').forEach((p) => { GRUPO[p] = g; });
  marca('luz', 'abajur luzMesa tocha poste');
  marca('planta', 'planta plantaG arvore arbusto flor');
  marca('tapete', 'tapeteG tapeteP');
  marca('enfeite', 'livros bebida louca comida estandarte estatua brinquedo computador');
  marca('externo', 'bancoExterno fonte piscina espreguicadeira guardaSol churrasqueira carro');
  const SEM_LADO = new Set('abajur luzMesa tocha poste planta plantaG arvore arbusto flor tapeteG tapeteP bebida louca comida livros barril mesaCentro mesaJantar mesaCafe fonte piscina guardaSol caldeirao brinquedo'.split(' '));
  const MIUDO = new Set('luzMesa livros bebida louca comida computador'.split(' '));
  const PINTAVEL = new Set('cama camaSolteiro criado guardaRoupa tapeteG tapeteP sofa poltrona mesaCentro rack estante mesaJantar cadeira balcao armarioCozinha banqueta escrivaninha cadeiraEscritorio mesaCafe vitrine espreguicadeira guardaSol carro'.split(' '));
  const CORES = { azul: '3a6fc4', vermelho: 'b5322c', verde: '4a8f3c', amarelo: 'e0b83a', laranja: 'd9772b', roxo: '7a4fa8', lilas: 'b79ad6', rosa: 'e08fb0', branco: 'ececec', preto: '2b2b2e', cinza: '8a8a8c', marrom: '7a5230', bege: 'd8c4a0', dourado: 'c79a3c', prata: 'b4b8bd', turquesa: '3fb5b0', ciano: '4fc3d9', vinho: '6e1f2e', creme: 'eadfc4', madeira: '8a5a33' };
  // nomes usados em "sem ..." que não batem com o nome do papel
  const SEM_SIN = { planta: 'planta plantaG', vaso: 'planta plantaG flor', televisao: 'tv', tele: 'tv', luz: 'abajur luzMesa tocha poste', luminaria: 'abajur luzMesa', lampada: 'abajur luzMesa', vela: 'luzMesa', tapete: 'tapeteG tapeteP', mesa: 'mesaCentro mesaJantar mesaCafe', livro: 'livros', pc: 'computador', palmeira: 'arvore', coqueiro: 'arvore', armario: 'guardaRoupa armarioCozinha', quadro: '', banco: 'bancoExterno banqueta', bebida: 'bebida', sombra: '', piano: 'instrumento', urso: 'brinquedo', bandeira: 'estandarte', tochas: 'tocha', poltrona: 'poltrona', cortina: '' };

  const rgb = (h) => [0, 2, 4].map((i) => parseInt((h || '808080').slice(i, i + 2), 16) || 0);
  const dCor = (a, b) => { const p = rgb(a), q = rgb(b); return Math.sqrt(2 * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + 3 * (p[2] - q[2]) ** 2) / 765; };   // 0..1
  const prefixo = (c) => { const p = c.split('*')[0].toLowerCase().split('_'); return p.length > 1 ? p.slice(0, /^\d+$/.test(p[1] || '') && p.length > 2 ? 2 : 1).join('_') : p[0].replace(/\d+$/, ''); };

  // giro real para mostrar a peça virada para `rot`; null se o desenho não tem
  function gira(c, rot, semLado) {
    const m = G.mobi(c); if (!m) return null;
    const d = m.dirs && m.dirs.length ? m.dirs : [0, 2, 4, 6], o = (rot + 4) % 8;
    if (d.includes(rot) && (rot === 4 || rot === 2 || semLado || d.includes(o))) return rot;
    if (d.includes(o) && (semLado || rot === 4 || rot === 2)) return o;      // só 0/2: o 0 é a frente
    if (semLado && m.w === m.d) return d[0];
    return null;
  }
  const VOLTA = { 4: 2, 2: 4, 0: 6, 6: 0 }, ESPELHO = { 2: 6, 6: 2, 0: 0, 4: 4 };
  const pegada4 = (c) => { const m = G.mobi(c); return [m.w, m.d]; };
  const lado = (c, rot) => { const m = G.mobi(c); return rot % 4 === 2 ? [m.d, m.w] : [m.w, m.d]; };
  const FRENTE = { 4: [0, 1], 0: [0, -1], 2: [1, 0], 6: [-1, 0] };

  // ---------- conjunto em coordenadas locais ----------
  class Conj {
    constructor(S, nome) { this.S = S; this.nome = nome; this.it = []; this.lv = []; this.ok = true; }
    // peça no chão; o = {opc:'chave' (pode faltar, junto com as da mesma chave), papel}
    poe(papel, c, x, y, rot, o) {
      o = o || {}; if (rot === undefined) rot = 4;
      if (!c) { if (!o.opc) this.ok = false; return null; }
      const sl = SEM_LADO.has(papel) || o.semLado, r = gira(c, rot, sl);
      if (r === null) { if (!o.opc) this.ok = false; return null; }
      const i = { papel, c, x, y, rot, sl, opc: o.opc, st: o.st || 0, tap: GRUPO[papel] === 'tapete', alto: o.alto };
      this.it.push(i); return i;
    }
    // miúdo em cima de outra peça; dx,dy = casa dentro da pegada
    sobre(papel, c, base, dx, dy, rot) {
      if (!c || !base) return null;
      const h = G.altura(base.c), m = G.mobi(base.c), p = G.mobi(c);
      if (h < 0.3 || h > 2.2 || m.top - h > 1.35 || m.top - h < -0.35 || p.w !== 1 || p.d !== 1) return null;
      const r = gira(c, rot === undefined ? base.rot : rot, true); if (r === null) return null;
      const i = { papel, c, x: base.x + (dx || 0), y: base.y + (dy || 0), rot: rot === undefined ? base.rot : rot, sl: true, base, z: h, st: 0 };
      this.it.push(i); return i;
    }
    livre(x, y, w, h, opc) { this.lv.push({ x, y, w, h, opc }); return this; }
    caixa() { const b = this.it.filter((i) => !i.base && !i.tap).map((i) => [i.x, i.y, ...this.S.med(i)]); if (!b.length) return this.it.filter((i) => i.tap).map((i) => [i.x, i.y, ...this.S.med(i)])[0] || [0, 0, 1, 1]; const x = Math.min(...b.map((q) => q[0])), y = Math.min(...b.map((q) => q[1])); return [x, y, Math.max(...b.map((q) => q[0] + q[2])) - x, Math.max(...b.map((q) => q[1] + q[3])) - y]; }
    espelha() {   // troca esquerda e direita
      const n = new Conj(this.S, this.nome), de = new Map(); n.ok = this.ok; n.extra = this.extra;
      for (const i of this.it) { const a = this.S.med(i)[0], k = { ...i, x: -i.x - a, rot: ESPELHO[i.rot] }; de.set(i, k); n.it.push(k); }
      for (const k of n.it) if (k.base) k.base = de.get(k.base);
      n.lv = this.lv.map((l) => ({ ...l, x: -l.x - l.w })); return n;
    }
  }

  // ---------- Canto: uma sala com seu mapa ----------
  class Canto {
    constructor(plano, sala, spec, rng, glob) {
      Object.assign(this, { plano, sala, spec, rng, glob, tema: plano.tema || spec.tema || 'moderno' });
      const r = this.r = sala.ret; this.nivel = sala.nivel || 0; this.feitos = []; this.conta = {}; this.memo = {}; this.acessos = []; this.usados = []; this.saida = 0;
      this.N = r.w * r.h; this.vale = new Uint8Array(this.N); this.res = new Uint8Array(this.N); this.blo = new Uint8Array(this.N); this.tap = new Uint8Array(this.N); this.liv = new Uint8Array(this.N); this.tamp = new Uint8Array(this.N);
      const pas = new Set((sala.passagens || []).map((p) => K(p[0], p[1])));
      for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
        const x = r.x + i, y = r.y + j, k = K(x, y), n = j * r.w + i, a = (plano.alt[y] || [])[x];
        this.vale[n] = a === undefined || a < 0 || a !== this.nivel || plano.ocupado[k] || glob.bloq[k] ? 0 : 1;
        this.res[n] = plano.reservado[k] || pas.has(k) ? 1 : 0;
        if (glob.tap[k]) this.tap[n] = 1;
      }
      this.area = soma([...this.vale.keys()], (n) => (this.vale[n] ? 1 : 0)) || 1;
      this.util = soma([...this.vale.keys()], (n) => (this.vale[n] && !this.res[n] ? 1 : 0)) || 1;
      this.entradas = (sala.passagens || []).map((p) => this.n(p[0], p[1])).filter((n) => n >= 0 && this.vale[n]);
      this.semPassagem = !this.entradas.length;
      if (this.semPassagem) { const t = []; for (let n = 0; n < this.N; n++) if (this.res[n] && this.vale[n]) t.push(n); this.entradas = t; this.semPassagem = !t.length; }
      this.alcance0 = this.anda(this.blo);
      for (const k in glob.janela) { const [x, y] = k.split(',').map(Number); if (x >= r.x && x < r.x + r.w && y < r.y && y >= r.y - 2) (this.janX = this.janX || new Set()).add(x); if (y >= r.y && y < r.y + r.h && x < r.x && x >= r.x - 2) (this.janY = this.janY || new Set()).add(y); }
    }
    n(x, y) { const r = this.r, i = x - r.x, j = y - r.y; return i < 0 || j < 0 || i >= r.w || j >= r.h ? -1 : j * r.w + i; }
    med(i) { return lado(i.c, i.rot); }
    // casas alcançáveis a pé (passagens; sem passagem, a fileira da frente)
    anda(blo) {
      const { w, h } = this.r, v = new Uint8Array(this.N), f = [];
      const entra = (n) => { if (!v[n] && this.vale[n] && !blo[n]) { v[n] = 1; f.push(n); } };
      if (this.semPassagem) { for (let j = h - 1; j >= 0 && !f.length; j--) for (let i = 0; i < w; i++) entra(j * w + i); } else entra(this.entradas[0]);
      while (f.length) { const n = f.pop(), i = n % w; if (i) entra(n - 1); if (i < w - 1) entra(n + 1); if (n >= w) entra(n - w); if (n < this.N - w) entra(n + w); }
      return v;
    }
    proibido(papel) { return this.glob.sem.has(papel); }

    // ---- paleta da sala: a mesma peça sempre que o papel repete ----
    peca(papel, o) {
      o = o || {}; if (this.proibido(papel)) return null;
      const ch = papel + (o.chave || ''), sl = SEM_LADO.has(papel), m0 = this.memo[ch];
      const serve = (c) => {
        const m = G.mobi(c); if (!m || m.w < 1 || m.d < 1) return false;
        const [w, d] = [m.w, m.d];
        if (o.um && (w !== 1 || d !== 1)) return false;
        if (w > (o.maxW || 99) || d > (o.maxD || 99) || w < (o.minW || 0)) return false;
        if (o.baixo && m.top > o.baixo) return false;
        if (GRUPO[papel] === 'tapete' && !m.pisa) return false;
        if (o.filtro && !o.filtro(m, c)) return false;
        return (o.rots || [4]).every((r) => gira(c, r, sl) !== null);
      };
      if (m0 && serve(m0) && !(o.evita && o.evita.includes(m0))) return m0;
      let l = G.papel ? G.papel(this.tema, papel) : []; const doTema = new Set((((G.TEMAS || {})[this.tema] || {}).papeis || {})[papel] || []);
      const cor = this.glob.cor && PINTAVEL.has(papel) ? this.glob.cor : null;
      if (cor) { const irm = []; for (const c of l) irm.push(...(this.glob.irmaos(c))); l = [...new Set([...l, ...irm])]; }   // outras cores do mesmo mobi
      l = l.filter((c) => serve(c) && !(o.evita && o.evita.includes(c))); if (!l.length) return null;
      const pre = this.prefs || (this.prefs = {}), base = this.corBase;
      let melhor = null, mp = -1e9;
      l.forEach((c, i) => {
        const m = G.mobi(c);
        let p = -Math.min(i, 8) * 0.3 + this.rng() * 1.5 + (pre[prefixo(c)] ? 1.1 : 0) - (this.glob.gasto[this.sala.tipo + papel + c] || 0) * 0.7;
        const ref=this.spec.referencia;
        if(ref){
          if(ref.materiais.includes(c))p+=2.5;
          if(ref.pares.some(([a,b])=>(a===c&&this.adotados?.has(b))||(b===c&&this.adotados?.has(a))))p+=3;
        }
        if (doTema.size && !doTema.has(c)) p -= 2.2;
        if(this.glob.material&&PINTAVEL.has(papel)&&G.materialCombina&&G.materialCombina(c,this.glob.material))p+=5;
        if (cor) p -= dCor(m.cor, cor) * 14; else if (base && PINTAVEL.has(papel)) p -= dCor(m.cor, base) * 1.6;
        if (p > mp) { mp = p; melhor = c; }
      });
      if (!m0) this.memo[ch] = melhor;
      return melhor;
    }
    anota(papel, c) {   // peça usada: puxa as próximas para a mesma coleção/cor
      if(this.spec.referencia)(this.adotados ||= new Set()).add(c);
      this.prefs = this.prefs || {}; this.prefs[prefixo(c)] = 1;
      if (PINTAVEL.has(papel) && GRUPO[papel] !== 'tapete' && !this.corBase) this.corBase = G.mobi(c).cor;
      const k = this.sala.tipo + papel + c; if (!this.usados.includes(k)) { this.usados.push(k); this.glob.gasto[k] = (this.glob.gasto[k] || 0) + 1; }
    }

    // ---- encaixe ----
    vira(conj, eixo) {   // eixo 'N' como foi desenhado; 'O' transposto para a parede da esquerda
      if (!conj.ok) return null;
      const T = eixo === 'O', de = new Map(), it = [], caiu = new Set();
      for (const i of conj.it) {
        const rot = T ? VOLTA[i.rot] : i.rot, g = gira(i.c, rot, i.sl);
        let mal = g === null; if (!mal) { const a = lado(i.c, g), b = lado(i.c, rot); mal = a[0] !== b[0]; }
        if (mal) { if (i.base) continue; if (!i.opc) return null; caiu.add(i.opc); continue; }
        const k = { ...i, x: T ? i.y : i.x, y: T ? i.x : i.y, olha: rot, rot: g, m: G.mobi(i.c) }; [k.w, k.h] = lado(i.c, g); de.set(i, k); it.push(k);
      }
      for (const k of it) if (k.base) k.base = de.get(k.base);
      return { it: it.filter((k) => !caiu.has(k.opc) && (!k.base || (it.includes(k.base) && !caiu.has(k.base.opc)))), lv: conj.lv.filter((l) => !caiu.has(l.opc)).map((l) => (T ? { x: l.y, y: l.x, w: l.h, h: l.w, opc: l.opc } : l)) };
    }
    // confere uma posição; devolve o que entra (sem os opcionais que não couberam) ou null
    prova(v, ox, oy) {
      const r = this.r, caiu = new Set(); let pena = 0;
      const testa = (i) => {
        const X = ox + i.x, Y = oy + i.y, alto = i.m.top > 3 && !i.tap && i.papel !== 'piscina';
        if (alto && Y - r.y > 1 && X - r.x > 1) return false;
        for (let b = 0; b < i.h; b++) for (let a = 0; a < i.w; a++) {
          const n = this.n(X + a, Y + b); if (n < 0 || !this.vale[n]) return false;
          if (i.tap) { if (this.tap[n] || this.blo[n]) return false; continue; }
          if (this.blo[n] || this.res[n] || this.liv[n]) return false;
        }
        if (i.m.top > 2.2 && !i.tap && this.sala.externo && i.papel !== 'piscina' && this.glob.tapaCasa(X + i.w - 1, Y + i.h - 1, i.m.top)) return false;
        if (i.m.senta && !i.deitado && i.papel !== 'vasoSanitario' && !this.frente(v, i, ox, oy)) return false;
        return true;
      };
      for (const i of v.it) { if (i.base || (i.opc && caiu.has(i.opc))) continue; if (!testa(i)) { if (!i.opc) return null; caiu.add(i.opc); pena += i.tap ? 0.5 : 0.8; } }
      const lv = [];
      for (const l of v.lv) {
        if (l.opc && caiu.has(l.opc)) continue; const c = [];
        for (let b = 0; b < l.h; b++) for (let a = 0; a < l.w; a++) { const n = this.n(ox + l.x + a, oy + l.y + b); if (n < 0 || !this.vale[n] || this.blo[n]) { if (l.opc) { caiu.add(l.opc); break; } return null; } c.push(n); }
        lv.push({ c, opc: l.opc });
      }
      const it = v.it.filter((i) => !caiu.has(i.opc) && !(i.base && caiu.has(i.base.opc)));
      return { it, lv: lv.filter((l) => !caiu.has(l.opc)), ox, oy, pena };
    }
    frente(v, i, ox, oy) {   // o que o assento vê: nunca parede nem móvel de outro conjunto
      const [fx, fy] = FRENTE[i.olha], X = ox + i.x, Y = oy + i.y;
      const c = fy ? ate(i.w).map((a) => [X + a, fy > 0 ? Y + i.h : Y - 1]) : ate(i.h).map((b) => [fx > 0 ? X + i.w : X - 1, Y + b]);
      i.ve = c.map(([x, y]) => this.n(x, y));
      return i.ve.every((n) => n >= 0 && this.vale[n] && !this.blo[n]);
    }
    // confere a passagem com o conjunto no lugar
    passa(p) {
      const blo = this.blo.slice(), novos = [], meu = new Uint8Array(this.N);
      for (const i of p.it) { if (i.tap || i.base) continue; for (let b = 0; b < i.h; b++) for (let a = 0; a < i.w; a++) { const n = this.n(p.ox + i.x + a, p.oy + i.y + b); if (meu[n]) return null; blo[n] = meu[n] = 1; } }
      for (const l of p.lv) for (const n of l.c) if (meu[n]) return null;
      const v = this.anda(blo);
      if (!this.semPassagem) for (const n of this.entradas) if (this.alcance0[n] && !v[n]) return null;
      for (const i of p.it) if (!i.tap && !i.base && (i.m.senta || i.m.deita || i.papel === 'cama' || i.papel === 'camaSolteiro' || i.uso)) novos.push(this.volta(p.ox + i.x, p.oy + i.y, i.w, i.h));
      for (const l of p.lv) novos.push(l.c);
      for (const a of this.acessos) if (!a.some((n) => v[n])) return null;
      for (const a of novos) if (!a.some((n) => v[n])) return null;
      let preso = 0; for (let n = 0; n < this.N; n++) if (this.alcance0[n] && !v[n] && !blo[n]) preso++;
      if (preso > 3 && preso > this.area * 0.08) return null;
      return { novos, preso, blo };
    }
    volta(x, y, w, h) { const o = []; for (let a = 0; a < w; a++) o.push(this.n(x + a, y - 1), this.n(x + a, y + h)); for (let b = 0; b < h; b++) o.push(this.n(x - 1, y + b), this.n(x + w, y + b)); return o.filter((n) => n >= 0 && this.vale[n]); }

    nota(p, pref, eixo, fn) {
      const r = this.r, b = p.it.filter((i) => !i.tap && !i.base), l = b.length ? b : p.it; let s = -p.pena + this.rng() * 0.6;
      const x0 = Math.min(...l.map((i) => i.x)) + p.ox, y0 = Math.min(...l.map((i) => i.y)) + p.oy, x1 = Math.max(...l.map((i) => i.x + i.w)) + p.ox, y1 = Math.max(...l.map((i) => i.y + i.h)) + p.oy;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; p.c = [cx, cy]; p.caixa = [x0, y0, x1, y1];
      if (pref.centro) s -= pref.centro * (eixo === 'C' ? Math.abs(cx - r.x - r.w / 2) + Math.abs(cy - r.y - r.h / 2) : eixo === 'O' ? Math.abs(cy - r.y - r.h / 2) : Math.abs(cx - r.x - r.w / 2));
      if (pref.contato) { let t = 0, q = 0; for (const i of b) for (const [x, y] of this.beira(p.ox + i.x, p.oy + i.y, i.w, i.h)) { q++; const n = this.n(x, y); if (n < 0 || !this.vale[n] || this.blo[n]) t++; } s += pref.contato * 3 * t / (q || 1); }
      if (pref.longe) { let d = 12; for (const f of this.feitos) if (pref.deTodos || f.nome === this.atual) d = Math.min(d, Math.hypot(f.c[0] - cx, f.c[1] - cy)); s += pref.longe * d; }
      if (pref.frente) s += pref.frente * (y1 - r.y) / r.h; if (pref.fundo) s -= pref.fundo * (y0 - r.y) / r.h;
      for (const i of b) {
        const fy = (p.oy + i.y - r.y) / r.h, fx = (p.ox + i.x - r.x) / r.w;
        if (i.m.top > 2.2 && i.papel !== 'piscina') { s -= 2.5 * Math.min(fy, fx); for (let k = 1; k <= Math.floor(i.m.top - 0.5); k++) { const n = this.n(p.ox + i.x - k, p.oy + i.y - k); if (n >= 0 && this.blo[n]) s -= 0.8; }
          if (i.m.top > 2.9) { if (this.janX && p.oy + i.y === r.y) for (let a = 0; a < i.w; a++) if (this.janX.has(p.ox + i.x + a)) s -= 0.7; if (this.janY && p.ox + i.x === r.x) for (let a = 0; a < i.h; a++) if (this.janY.has(p.oy + i.y + a)) s -= 0.7; } }
        for (let q = 0; q < i.h; q++) for (let a = 0; a < i.w; a++) { const n = this.n(p.ox + i.x + a, p.oy + i.y + q); if (this.tap[n]) s -= 0.6; if (this.tamp[n]) s -= 0.5; }
      }
      if (fn) s += fn(p, eixo);
      return s;
    }
    beira(x, y, w, h) { const o = []; for (let a = 0; a < w; a++) o.push([x + a, y - 1], [x + a, y + h]); for (let b = 0; b < h; b++) o.push([x - 1, y + b], [x + w, y + b]); return o; }

    // tenta as versões na ordem (da mais rica à mais simples). o = {onde:'N O C S L', pref, fn}
    tenta(versoes, o) {
      o = o || {}; versoes = (Array.isArray(versoes) ? versoes : [versoes]).filter((c) => c && c.ok && c.it.length);
      const r = this.r, onde = (o.onde || 'N O').split(' ');
      for (const conj of versoes) {
        this.atual = conj.nome; const cand = [];
        for (const c of o.espelho ? [conj, conj.espelha()] : [conj]) for (const e of onde) {
          const v = this.vira(c, e === 'O' || e === 'CO' ? 'O' : 'N'); if (!v) continue;
          const b = v.it.filter((i) => !i.tap && !i.base), l = b.length ? b : v.it; if (!l.length) continue;
          const x0 = Math.min(...l.map((i) => i.x)), y0 = Math.min(...l.map((i) => i.y)), x1 = Math.max(...l.map((i) => i.x + i.w)), y1 = Math.max(...l.map((i) => i.y + i.h));
          const xs = e === 'O' ? [r.x - x0] : e === 'L' ? [r.x + r.w - x1] : ate(r.w - (x1 - x0) + 1).map((a) => r.x - x0 + a);
          const ys = e === 'N' ? [r.y - y0] : e === 'S' ? [r.y + r.h - y1] : ate(r.h - (y1 - y0) + 1).map((a) => r.y - y0 + a);
          for (const oy of ys) for (const ox of xs) { const p = this.prova(v, ox, oy); if (p) { p.s = this.nota(p, o.pref || {}, e, o.fn) + ((o.gosto || {})[e] || 0); p.e = e; cand.push(p); } }
        }
        cand.sort((a, b) => b.s - a.s); let melhor = null, ms = -1e9;
        for (const p of cand.slice(0, o.testes || 24)) { if (melhor && p.s <= ms) break; const q = this.passa(p); if (q) { const s = p.s - q.preso * 0.9; if (s > ms) { ms = s; melhor = p; p.q = q; } } }
        if (melhor && this.grava(conj.nome, melhor)) return melhor;
      }
      return null;
    }
    grava(nome, p) {
      const plano = this.plano; if (plano.itens.length + p.it.length > this.glob.limite) { this.cheio = true; return false; }
      this.glob.num[nome] = (this.glob.num[nome] || 0) + 1; const id = nome + '#' + this.glob.num[nome];
      const meu = {}; for (const i of p.it) if (!i.tap && !i.base) for (let b = 0; b < i.h; b++) for (let a = 0; a < i.w; a++) meu[this.n(p.ox + i.x + a, p.oy + i.y + b)] = 1;
      for (const i of p.it) {
        const X = p.ox + i.x, Y = p.oy + i.y;
        const z = this.nivel + (i.base ? i.z : i.z0 || 0);
        plano.itens.push({ c: i.c, x: X, y: Y, z: Math.round(z * 100) / 100, rot: i.rot, st: i.st || 0, grupo: GRUPO[i.papel] || 'movel', sala: this.sala.id, conj: id, papel: i.papel });
        if (!MIUDO.has(i.papel) || i.base) this.anota(i.papel, i.c);
        if (i.base) continue;
        for (let b = 0; b < i.h; b++) for (let a = 0; a < i.w; a++) { const n = this.n(X + a, Y + b); if (i.tap) { this.tap[n] = 1; this.glob.tap[K(X + a, Y + b)] = 1; } else { this.blo[n] = 1; this.glob.bloq[K(X + a, Y + b)] = 1; } }
        if (i.m.senta && i.papel !== 'vasoSanitario') { const q = { ...i }; this.frente(null, q, p.ox, p.oy); for (const n of q.ve) if (n >= 0 && !meu[n]) this.liv[n] = 1; }
        if (!i.tap && i.m.top > 2.2) for (let k = 1; k <= Math.floor(i.m.top - 0.5); k++) { const n = this.n(X - k, Y - k); if (n >= 0) this.tamp[n] = 1; }
      }
      for (const l of p.lv) for (const n of l.c) this.liv[n] = 1;
      this.acessos.push(...p.q.novos); this.feitos.push({ nome, id, e: p.e, c: p.c || [0, 0], caixa: p.caixa, p }); this.conta[nome] = (this.conta[nome] || 0) + 1; this.saida += p.it.length;
      return true;
    }
    // repete o mesmo conjunto em malha regular (mesinhas, plateia, aparelhos)
    grade(conj, o) {
      o = o || {}; if (!conj || !conj.ok) return 0; const r = this.r; let melhor = null, ms = -1e9; this.atual = conj.nome;
      for (const e of o.eixos || ['N']) {
        const v = this.vira(conj, e); if (!v) continue; const b = v.it.filter((i) => !i.tap && !i.base); if (!b.length) continue;
        const x0 = Math.min(...b.map((i) => i.x)), y0 = Math.min(...b.map((i) => i.y)), w = Math.max(...b.map((i) => i.x + i.w)) - x0, h = Math.max(...b.map((i) => i.y + i.h)) - y0;
        const [g0, g1] = o.vaoX || [1, 3], [k0, k1] = o.vaoY || [1, 3], y00 = o.y0 || 0;
        const lin = [];   // guarda a prova de cada casa para não repetir
        const pr = (x, y) => { const k = y * 200 + x; if (lin[k] === undefined) lin[k] = this.prova(v, x, y); return lin[k]; };
        for (let gx = g0; gx <= g1; gx++) for (let gy = k0; gy <= k1; gy++) for (let ax = 0; ax < w + gx; ax++) for (let ay = y00; ay < y00 + h + gy; ay++) {
          const l = []; for (let y = ay; y + h <= r.h; y += h + gy) for (let x = ax; x + w <= r.w; x += w + gx) { const p = pr(r.x + x - x0, r.y + y - y0); if (p) l.push(p); }
          if (!l.length) continue; const q = Math.min(l.length, o.max || 99);
          const mx = (Math.min(...l.map((p) => p.ox)) + Math.max(...l.map((p) => p.ox)) + w) / 2 + x0 - r.x - r.w / 2, my = (Math.min(...l.map((p) => p.oy)) + Math.max(...l.map((p) => p.oy)) + h) / 2 + y0 - r.y - r.h / 2;
          const s = q * 10 - (l.length - q) * 4 - Math.abs(mx) - Math.abs(my) * 0.5 + (gx + gy) * 0.8 - soma(l, (p) => p.pena) + this.rng() * 1.5;
          if (s > ms) { ms = s; melhor = { l, e }; }
        }
      }
      if (!melhor) return 0; let k = 0;
      for (const p0 of melhor.l) { if (k >= (o.max || 99)) break; const v = { it: p0.it, lv: [] }, p = this.prova(v, p0.ox, p0.oy); if (!p) continue; p.lv = p0.lv; this.nota(p, {}, 'C'); const q = this.passa(p); if (!q) continue; p.q = q; p.e = melhor.e === 'O' ? 'CO' : 'C'; if (this.grava(conj.nome, p)) k++; }
      return k;
    }
    // uma peça por vez ao longo de um lado, no passo dado
    fila(nome, lista, o) {
      const r = this.r, L = o.lado === 'N' || o.lado === 'S' ? r.w : r.h; let k = 0;
      for (let t = o.de || 0, q = 0; t < L; t += o.passo, q++) {
        const [papel, c] = lista[q % lista.length]; if (!c) continue; const C = new Conj(this, nome), i = C.poe(papel, c, 0, 0, 4, { semLado: true }); if (!i) continue;
        const v = this.vira(C, 'N'); if (!v) continue; const [w, h] = [v.it[0].w, v.it[0].h];
        const x = o.lado === 'O' ? r.x + (o.rec || 0) : o.lado === 'L' ? r.x + r.w - w - (o.rec || 0) : r.x + t, y = o.lado === 'N' ? r.y + (o.rec || 0) : o.lado === 'S' ? r.y + r.h - h - (o.rec || 0) : r.y + t;
        if (o.se && !o.se(x, y)) continue;
        const p = this.prova(v, x, y); if (!p) continue; this.nota(p, {}, 'N'); const z = this.passa(p); if (!z || z.preso) continue; p.q = z; p.e = o.lado; if (this.grava(nome, p)) k++;
      }
      return k;
    }
    cobre() { let a = 0, b = 0; for (let n = 0; n < this.N; n++) if (this.vale[n] && !this.res[n]) { if (this.blo[n]) { b++; a++; } else if (this.tap[n]) a++; } return { tudo: a / this.util, movel: b / this.util }; }
    tem(nome) { return this.feitos.filter((f) => f.nome === nome); }
    novo(nome) { return new Conj(this, nome); }
  }

  // ---------- peças de apoio ----------
  // tapete centrado no retângulo dado (opcional); escolhe o maior que cabe
  function tapete(C, S, x, y, w, h, o) {
    o = o || {}; const cab = (p) => S.peca(p, { filtro: (m) => (m.w <= (o.maxW || w + 2) && m.d <= (o.maxH || h + 2)) && m.w * m.d >= w * h * 0.35 });
    const c = (w * h >= 6 ? cab('tapeteG') : null) || cab('tapeteP') || cab('tapeteG'); if (!c) return;
    const [a, b] = pegada4(c); C.poe('tapete' + (G.papel(S.tema, 'tapeteG').includes(c) ? 'G' : 'P'), c, x + Math.floor((w - a) / 2), o.topo !== undefined ? o.topo : y + Math.floor((h - b) / 2), 4, { opc: 'tap' });
  }
  // peças lado a lado na parede. seq = [[papel,c],…]
  function linha(C, S, seq, o) {
    o = o || {}; let x = 0, fundo = 0; const l = [];
    for (const [papel, c] of seq) { if (!c) continue; const i = C.poe(papel, c, x, 0, 4, {}); if (!i) return null; const [w, d] = pegada4(c); i.w0 = w; x += w + (o.vao || 0); fundo = Math.max(fundo, d); l.push(i); }
    if (!l.length) return null; if (!o.semLivre) for (const i of l) C.livre(i.x, pegada4(i.c)[1], i.w0, 1);
    C.comp = x - (o.vao || 0); C.fundo = fundo; return l;
  }
  const miudos = (C, S, base, papeis, p) => { if (!base) return; const [w, d] = pegada4(base.c); for (let i = 0; i < w; i++) { if (!S.rng.sim(p === undefined ? 0.6 : p)) continue; const q = S.rng.um(papeis), c = S.peca(q, { um: 1 }); C.sobre(q, c, base, i, d > 1 ? S.rng.int(0, d - 1) : 0); } };
  const versoes = (S, nome, ops, f) => ops.map((o) => { const C = S.novo(nome); f(C, o); return C; }).filter((C) => C.ok);

  // ---------- grupos ----------
  const GR = {};
  const dorme = (nome, papel) => function (S) {
    const b = S.peca(papel) || S.peca(papel === 'cama' ? 'camaSolteiro' : 'cama'); if (!b) return null; const cr = S.peca('criado', { um: 1 }), lz = S.peca('luzMesa', { um: 1 }), [w, d] = pegada4(b);
    const pap = G.papel(S.tema, 'cama').includes(b) ? 'cama' : 'camaSolteiro';
    const f = (C, n) => {
      C.poe(pap, b, 0, 0, 4); const l = n === 2 ? [-1, w] : n === 1 ? [w] : [];
      for (const x of l) { const i = C.poe('criado', cr, x, 0, 4, { opc: l.length > 1 ? 'cr' : undefined }); C.sobre('luzMesa', lz, i); }
      if (w >= 2) { const t = S.peca('tapeteG', { maxW: w + 3, maxD: d + 2 }) || S.peca('tapeteP'); if (t) { const [a, e] = pegada4(t); C.poe('tapeteG', t, Math.floor((w - a) / 2), Math.max(1, d + 1 - e), 4, { opc: 'tap' }); } } else tapete(C, S, w, 1, 2, 2);
    };
    const v = versoes(S, nome, cr ? [2, 1, 0] : [0], f);
    if (papel === 'cama') { const u = S.peca('camaSolteiro'); if (u) v.push(...versoes(S, nome, cr ? [1, 0] : [0], (C, n) => { const [a] = pegada4(u); C.poe('camaSolteiro', u, 0, 0, 4); if (n) C.sobre('luzMesa', lz, C.poe('criado', cr, a, 0, 4)); })); if (S.area <= 12) v.sort((p, q) => p.it.length - q.it.length); }
    return S.tenta(v, { onde: 'N O', pref: { centro: 0.5 }, gosto: { N: 1.2 }, espelho: true });
  };
  GR.cama = dorme('cama', 'cama'); GR.camaSolteiro = dorme('camaSolteiro', 'camaSolteiro');
  GR.camasGemeas = function (S) {
    const b = S.peca('camaSolteiro'); if (!b) return GR.cama(S); const [w, d] = pegada4(b), cr = S.peca('criado', { um: 1 }), lz = S.peca('luzMesa', { um: 1 });
    const v = versoes(S, 'camasGemeas', [1, 0], (C, t) => { C.poe('camaSolteiro', b, 0, 0, 4); C.sobre('luzMesa', lz, C.poe('criado', cr, w, 0, 4)); C.poe('camaSolteiro', b, w + 1, 0, 4); if (t) tapete(C, S, w - 1, d, 3, 2); });
    return S.tenta(v, { onde: 'N O', pref: { centro: 0.3 }, gosto: { N: 1 } }) || GR.camaSolteiro(S);
  };
  const parede = (nome, papel, ns, op) => function (S) {
    op = op || {}; const c = S.peca(papel, op.req); if (!c) return null; const [w] = pegada4(c), max = Math.max(S.r.w, S.r.h);
    return S.tenta(versoes(S, nome, ns.filter((n) => n * w <= max * 0.75 || n === 1), (C, n) => {
      const l = linha(C, S, ate(n).map(() => [papel, c])); if (l && op.miudos) l.forEach((i) => miudos(C, S, i, op.miudos, 0.5));
    }), { onde: 'N O', pref: { contato: 1.2 }, ...(op.tenta || {}) });
  };
  GR.guardaRoupa = (S) => parede('guardaRoupa', 'guardaRoupa', S.area > 45 ? [4, 3, 2, 1] : S.area > 20 ? [3, 2, 1] : [2, 1])(S);
  GR.closetParede = (S) => parede('guardaRoupa', 'guardaRoupa', [8, 6, 5, 4, 3, 2, 1])(S);
  GR.estantes = (S) => parede('estantes', 'estante', S.sala.tipo === 'biblioteca' ? [5, 4, 3, 2, 1] : S.area > 40 ? [3, 2, 1] : [2, 1])(S);
  GR.vitrines = (S) => parede('vitrines', 'vitrine', [4, 3, 2, 1])(S);
  GR.armaduras = function (S) { const a = S.peca('armadura', { um: 1 }) || S.peca('estatua', { um: 1 }), e = S.peca('estandarte', { maxD: 1 }); if (!a) return null; return S.tenta(versoes(S, 'armaduras', [4, 3, 2, 1], (C, n) => { linha(C, S, ate(n * 2 - 1).map((i) => (i % 2 && e ? ['estandarte', e] : ['armadura', a]))); }), { onde: 'N O', pref: { contato: 1 } }); };

  // sofá + mesa + poltrona + tapete (+ segundo sofá em L)
  GR.estar = function (S) {
    const sf = S.peca('sofa'), me = S.peca('mesaCentro', { maxD: 2 }), po = S.peca('poltrona'), ab = S.peca('abajur', { um: 1 }); if (!sf && !po) return null;
    const pl = S.peca('planta', { um: 1 }), [sw, sd] = sf ? pegada4(sf) : [2, 1], [mw, md] = me ? pegada4(me) : [1, 1], [pw, pd] = po ? pegada4(po) : [1, 1], mx = Math.floor((sw - mw) / 2), y1 = sd + 1;
    const ladoR = po && gira(po, 6) !== null, duo = S.area > 45 && sw < 3 ? 2 : 1, W = sw * duo;
    const base = (C, n, t) => {
      if (sf) for (const i of ate(n)) C.poe('sofa', sf, i * sw, 0, 4); else { C.poe('poltrona', po, 0, 0, 4); C.poe('poltrona', po, 1, 0, 4); }
      const w = sw * n, x = me ? Math.floor((w - mw) / 2) : 0; if (me) { const m = C.poe('mesaCentro', me, x, y1, 4); miudos(C, S, m, ['livros', 'bebida', 'louca', 'comida'], 0.55); }
      if (t) tapete(C, S, -1, sd, w + 2, md + 2, { maxW: w + 3, maxH: md + 3 }); return w;
    };
    const ops = [];
    if (S.area > 40 && sf && ladoR) ops.push('LR'); if (ladoR) ops.push('R', 'R-'); else if (po) ops.push('E'); ops.push('so', 'so-', 'min');
    const fim = versoes(S, 'estar', ops, (C, o) => {
      const n = o === 'min' || o === 'so-' ? 1 : duo, w = o === 'min' ? (sf ? C.poe('sofa', sf, 0, 0, 4) : C.poe('poltrona', po, 0, 0, 4), sw) : base(C, n, o !== 'R-' && o !== 'so-');
      const yp = y1 + Math.floor((md - pw) / 2);
      if (o[0] === 'R' || o === 'LR') C.poe('poltrona', po, w, Math.max(sd, yp), 6);
      if (o === 'LR' && gira(po, 2) !== null) C.poe('poltrona', po, -pd, Math.max(sd, yp), 2, { opc: 'p2' });
      if (o === 'E') C.poe('poltrona', po, -pd, Math.max(sd, yp), 2);
      if (o !== 'min') { if (ab) C.poe('abajur', ab, w, 0, 4, { opc: 'ab' }); if (pl && S.area > 24) C.poe('planta', pl, -1, 0, 4, { opc: 'pl' }); }
    });
    const ant = S.tem('estar').length;
    return S.tenta(fim, { onde: ant ? 'N O C' : 'N O', pref: ant ? { longe: 0.5, deTodos: 1 } : { centro: 0.45 }, gosto: { N: S.rng.sim(0.7) ? 1.5 : -0.5, C: -1.5 }, espelho: false });
  };
  // rack + TV na parede que o sofá enxerga de lado: alinhado com a mesa de centro
  GR.tv = function (S) {
    const tv = S.peca('tv', { maxW: 3, maxD: 1, baixo: 4.5 }); if (!tv) return null; const [tw] = pegada4(tv), rk = S.peca('rack', { filtro: (m) => m.w >= tw && m.d === 1 }), cx = S.peca('caixaSom', { um: 1, baixo: 2.4 }), pl = S.peca('planta', { um: 1 });
    const alvo = S.tem('estar')[0], onde = alvo && alvo.e === 'N' ? 'O' : alvo && alvo.e === 'O' ? 'N' : 'O N';
    const v = versoes(S, 'tv', [2, 0], (C, n) => {
      let w = tw; if (rk) { const r = C.poe('rack', rk, 0, 0, 4); w = pegada4(rk)[0]; const t = C.sobre('tv', tv, r, 0, 0); if (!t) { const h = G.altura(rk); C.it.push({ papel: 'tv', c: tv, x: Math.floor((w - tw) / 2), y: 0, rot: 4, base: r, z: h, st: 0 }); } } else C.poe('tv', tv, 0, 0, 4);
      C.livre(0, 1, w, 1); if (n) { const e = S.area > 50 && cx ? ['caixaSom', cx] : ['planta', pl]; if (e[1]) { C.poe(e[0], e[1], -1, 0, 4, { opc: 'l' }); C.poe(e[0], e[1], w, 0, 4, { opc: 'l' }); } }
    });
    return S.tenta(v, { onde, pref: alvo ? {} : { centro: 0.5 }, fn: alvo ? (p, e) => -1.5 * (e === 'O' ? Math.abs(p.c[1] - alvo.c[1] - 0.8) : Math.abs(p.c[0] - alvo.c[0] - 0.8)) : null }) || (alvo ? S.tenta(v, { onde: 'N O', pref: { contato: 1 } }) : null);
  };
  GR.lareira = function (S) {
    const l = S.peca('lareira'), po = S.peca('poltrona', { um: 1 }); if (!l) return null; const [w, d] = pegada4(l), dois = po && gira(po, 6) !== null;
    return S.tenta(versoes(S, 'lareira', dois ? [2, 1, 0] : [1, 0], (C, n) => { C.poe('lareira', l, 0, 0, 4); C.livre(0, d, w, 1); if (n === 2) { C.poe('poltrona', po, -1, d, 2); C.poe('poltrona', po, w, d, 6); } if (n) tapete(C, S, 0, d, w, 2, { topo: d, maxW: w + 2, maxH: 3 }); }), { onde: 'N O', pref: { centro: 0.3 } });
  };
  GR.leitura = function (S) {
    const po = S.peca('poltrona', { um: 1 }), cr = S.peca('criado', { um: 1 }), lz = S.peca('luzMesa', { um: 1 }), ab = S.peca('abajur', { um: 1 }); if (!po) return null;
    return S.tenta(versoes(S, 'leitura', [2, 1, 0], (C, n) => { C.poe('poltrona', po, 0, 0, 4); if (n) { if (ab && n === 2) C.poe('abajur', ab, 1, 0, 4); else if (cr) C.sobre('luzMesa', lz, C.poe('criado', cr, 1, 0, 4)); } if (n === 2) tapete(C, S, 0, 1, 2, 2, { topo: 1, maxW: 3, maxH: 3 }); }), { onde: 'N O', pref: { contato: 1, longe: 0.2 }, espelho: true });
  };
  GR.conversa = function (S) {   // duas poltronas com mesinha entre elas
    const po = S.peca('poltrona', { um: 1 }), me = S.peca('criado', { um: 1 }) || S.peca('mesaCafe', { um: 1 }); if (!po || !me) return null;
    return S.tenta(versoes(S, 'conversa', [1, 0], (C, t) => { C.poe('poltrona', po, 0, 0, 4); miudos(C, S, C.poe('criado', me, 1, 0, 4), ['luzMesa', 'livros', 'bebida'], 1); C.poe('poltrona', po, 2, 0, 4); if (t) tapete(C, S, 0, 1, 3, 2, { topo: 1, maxW: 4, maxH: 3 }); }), { onde: 'N O', pref: { contato: 0.6, longe: 0.3 } });
  };
  // mesa com cadeiras viradas para ela
  function mesaCadeiras(S, nome, pMesa, pCad, o) {
    o = o || {}; const ca = S.peca(pCad, { um: 1, rots: [4] }), me = S.peca(pMesa, o.req); if (!ca || !me) return []; const [w, d] = pegada4(me);
    const tem = (r) => gira(ca, r, false) !== null, ops = o.ops || (w + d > 3 ? ['tudo', 'ladosX', 'tras'] : ['quatro', 'dois', 'tras']);
    return versoes(S, nome, ops, (C, op) => {
      const m = C.poe(pMesa, me, 0, 0, 4), cad = (x, y, r) => { if (tem(r)) C.poe(pCad, ca, x, y, r); };
      if (w >= d || op === 'quatro' || op === 'tras') { for (const i of ate(w)) { cad(i, -1, 4); if (op !== 'tras') cad(i, d, 0); } if (op === 'tudo' || op === 'quatro') for (const j of ate(Math.min(d, 2))) { cad(-1, j, 2); cad(w, j, 6); } else if (op === 'tras') for (const j of ate(d)) cad(-1, j, 2); } else { for (const j of ate(d)) { cad(-1, j, 2); cad(w, j, 6); } if (op === 'tudo') for (const i of ate(w)) { cad(i, -1, 4); cad(i, d, 0); } }
      if (o.sobre) for (const i of ate(w)) for (const j of ate(d)) if (S.rng.sim(o.p || 0.6)) { const q = S.rng.um(o.sobre); C.sobre(q, S.peca(q, { um: 1 }), m, i, j); }
      if (o.tapete) tapete(C, S, -1, -1, w + 2, d + 2, { maxW: w + 4, maxH: d + 4 });
    });
  }
  GR.mesaJantar = (S) => S.tenta(mesaCadeiras(S, 'mesaJantar', 'mesaJantar', 'cadeira', { sobre: ['louca', 'comida', 'louca', 'flor'].filter((p) => p !== 'flor' || S.peca('flor', { um: 1, baixo: 1.6 })), tapete: 1 }), { onde: 'C CO', pref: S.tem('mesaJantar').length ? { longe: 0.6 } : { centro: S.sala.tipo === 'jantar' ? 1 : 0.3, frente: 1.5 } });
  GR.mesinha = (S) => S.tenta(mesaCadeiras(S, 'mesinha', 'mesaCafe', 'cadeira', { sobre: ['bebida', 'louca', 'comida'], p: 0.9 }), { onde: 'C', pref: { longe: 0.5, deTodos: 1 } });
  GR.mesinhas = function (S) { const l = mesaCadeiras(S, 'mesinha', 'mesaCafe', 'cadeira', { sobre: ['bebida', 'louca', 'comida'], p: 0.9, ops: S.area > 24 ? ['dois', 'tras'] : ['tras', 'dois'] }); for (const c of S.rng.sim(0.35) && S.area > 60 ? mesaCadeiras(S, 'mesinha', 'mesaCafe', 'cadeira', { sobre: ['bebida', 'comida'], p: 0.9, ops: ['quatro'] }).concat(l) : l) { const n = S.grade(c, { max: Math.max(1, Math.round(S.area / 16)), vaoX: [1, 3], vaoY: [1, 2] }); if (n) return n; } return null; };
  GR.mesasTaverna = function (S) { const l = mesaCadeiras(S, 'mesaTaverna', 'mesaJantar', 'cadeira', { sobre: ['bebida', 'comida', 'luzMesa'], p: 0.7, ops: ['ladosX', 'tras'] }); for (const c of l) { const n = S.grade(c, { max: Math.max(1, Math.round(S.area / 24)), vaoX: [1, 3], vaoY: [1, 2] }); if (n) return n; } return GR.mesinhas(S); };

  // cozinha: linha contínua
  GR.cozinha = function (S) {
    const p = (x, o) => S.peca(x, { maxD: 1, ...(o || {}) }), ge = p('geladeira'), ba = p('balcao', { um: 1 }), pi = p('pia', { um: 1 }), fo = p('fogao', { um: 1 }), ar = p('armarioCozinha', { um: 1 });
    const L = Math.max(S.r.w, S.r.h), B = ['balcao', ba], lista = [[['armarioCozinha', ar], ['geladeira', ge], B, ['pia', pi], B, ['fogao', fo], B, ['armarioCozinha', ar]], [['geladeira', ge], B, ['pia', pi], B, ['fogao', fo], ['armarioCozinha', ar]], [['geladeira', ge], B, ['pia', pi], B, ['fogao', fo]], [['geladeira', ge], ['pia', pi], B, ['fogao', fo]], [['geladeira', ge], ['pia', pi], ['fogao', fo]], [['pia', pi], ['fogao', fo]], [['fogao', fo]]];
    if (L >= 10) lista.unshift([['armarioCozinha', ar], ['geladeira', ge], B, B, ['pia', pi], B, ['fogao', fo], B, B, ['armarioCozinha', ar]]);
    return S.tenta(lista.map((s) => { const C = S.novo('cozinha'), l = linha(C, S, s); if (!l) C.ok = false; else for (const i of l) if (i.papel === 'balcao') miudos(C, S, i, ['louca', 'comida', 'bebida'], 0.6); return C; }), { onde: 'N O', pref: { contato: 1, centro: 0.15 }, gosto: { N: 1.5 } });
  };
  GR.balcaoL = function (S) { const ba = S.peca('balcao', { um: 1 }), ar = S.peca('armarioCozinha', { um: 1 }); if (!ba) return null; return S.tenta(versoes(S, 'balcaoL', [4, 3, 2], (C, n) => { const l = linha(C, S, [...ate(n).map(() => ['balcao', ba]), ['armarioCozinha', ar]]); for (const i of l || []) if (i.papel === 'balcao') miudos(C, S, i, ['louca', 'comida', 'bebida'], 0.6); }), { onde: 'O N', pref: { contato: 1.5 } }); };
  GR.ilha = function (S) {
    const ba = S.peca('balcao', { um: 1 }), bq = S.peca('banqueta', { um: 1 }) || S.peca('cadeira', { um: 1 }); if (!ba) return null; const fr = bq && gira(bq, 0) !== null;
    return S.tenta(versoes(S, 'ilha', [4, 3, 2], (C, n) => { for (const i of ate(n)) { const b = C.poe('balcao', ba, i, 0, 4); miudos(C, S, b, ['louca', 'comida', 'bebida'], 0.5); if (bq) C.poe('banqueta', bq, i, fr ? 1 : -1, fr ? 0 : 4); } C.livre(0, fr ? -1 : 1, n, 1); }), { onde: 'C', pref: { centro: 0.6 } });
  };
  // balcão de bar: prateleira atrás, corredor de quem atende, balcão e banquetas
  GR.bar = function (S) {
    const ba = S.peca('balcao', { um: 1 }), bq = S.peca('banqueta', { um: 1 }) || S.peca('cadeira', { um: 1 }), es = S.peca('estante', { maxD: 1 }), br = S.peca('barril', { um: 1 }); if (!ba) return null; const [ew] = es ? pegada4(es) : [1], fr = bq && gira(bq, 0) !== null;
    return S.tenta(versoes(S, 'bar', S.r.w > 9 ? [7, 6, 5, 4, 3] : [5, 4, 3, 2], (C, n) => {
      let x = 0; if (es) while (x + ew <= n) { C.poe('estante', es, x, 0, 4); x += ew; } while (br && x < n) C.poe('barril', br, x++, 0, 4);
      C.livre(0, 1, n, 1); for (const i of ate(n)) { miudos(C, S, C.poe('balcao', ba, i, 2, 4), ['bebida', 'louca', 'bebida', 'comida'], 0.65); if (bq && fr && (n < 5 || i % 2 === 0)) C.poe('banqueta', bq, i, 3, 0, { opc: 'bq' + i }); }
    }), { onde: 'N O', pref: { centro: 0.2 }, gosto: { N: 1 } }) || GR.ilha(S);
  };
  GR.caixa = function (S) {   // balcão com caixa/computador e cadeira atrás
    const ba = S.peca('balcao', { um: 1 }), pc = S.peca('computador', { um: 1 }), ca = S.peca('cadeiraEscritorio', { um: 1 }) || S.peca('cadeira', { um: 1 }), es = S.peca('estante', { maxD: 1, maxW: 2 }); if (!ba) return null;
    return S.tenta(versoes(S, 'caixa', [3, 2], (C, n) => { if (ca) C.poe('cadeiraEscritorio', ca, n === 3 ? 1 : 0, 0, 4); for (const i of ate(n)) { const b = C.poe('balcao', ba, i, 1, 4); if (i === (n === 3 ? 1 : 0)) C.sobre('computador', pc, b, 0, 0, pc && gira(pc, 0) !== null ? 0 : 4); else miudos(C, S, b, ['flor', 'livros'].filter((p) => S.peca(p, { um: 1, baixo: 1.6 })), 0.5); } C.livre(0, 2, n, 1); }), { onde: 'N O C', pref: { centro: 0.4, fundo: 1.5 } });
  };
  GR.banheiro = function (S) {
    const va = S.peca('vasoSanitario', { um: 1 }), pi = S.peca('piaBanheiro', { um: 1 }), tp = S.peca('tapeteP', { maxW: 2, maxD: 2 });
    return S.tenta(versoes(S, 'banheiro', [2, 1, 0], (C, n) => { if (!va && !pi) { C.ok = false; return; } if (va) { C.poe('vasoSanitario', va, 0, 0, 4); C.livre(0, 1, 1, 1); } if (pi) { const x = va ? (n === 2 ? 2 : 1) : 0; C.poe('piaBanheiro', pi, x, 0, 4); C.livre(x, 1, 1, 1); if (n && tp) C.poe('tapeteP', tp, x - (pegada4(tp)[0] > 1 ? 1 : 0), 1, 4, { opc: 'tap' }); } }), { onde: 'N O', pref: { contato: 1 }, espelho: true });
  };
  GR.banho = function (S) {   // banheira e chuveiro no canto
    const ba = S.peca('banheira'), ch = S.peca('chuveiro', { um: 1 }); const v = [];
    if (S.area >= 12 && ba && ch) v.push(...versoes(S, 'banho', [1], (C) => { const [w, d] = pegada4(ba); C.poe('chuveiro', ch, 0, 0, 4); C.livre(0, 1, 1, 1); C.poe('banheira', ba, 1, 0, 4); C.livre(1, d, w, 1); }));
    for (const [p, c] of S.area < 16 ? [['chuveiro', ch], ['banheira', ba]] : [['banheira', ba], ['chuveiro', ch]]) if (c) v.push(...versoes(S, 'banho', [1], (C) => { const [w, d] = pegada4(c); C.poe(p, c, 0, 0, 4); C.livre(0, d, w, 1); }));
    return S.tenta(v, { onde: 'N O', pref: { contato: 1.4 } });
  };
  // escrivaninha: encostada na parede com a cadeira de costas (aparecem tela e mesa) ou, sem giro, quem senta fica atrás
  GR.mesaTrabalho = function (S) {
    const me = S.peca('escrivaninha', { maxD: 2 }), ca = S.peca('cadeiraEscritorio', { um: 1 }) || S.peca('cadeira', { um: 1 }), pc = S.peca('computador', { um: 1 }), lz = S.peca('luzMesa', { um: 1 }), li = S.peca('livros', { um: 1 }); if (!me || !ca) return null; const [w, d] = pegada4(me), mei = Math.floor(w / 2), cos = gira(ca, 0) !== null;
    const chefe = S.sala.tipo === 'escritorio' && S.r.h >= 5 && pc && gira(pc, 0) !== null && !S.tem('mesaTrabalho').length && S.rng.sim(0.6);
    const ops = chefe ? ['atras', 'parede'] : cos ? ['parede', 'atras'] : ['atras'];
    return S.tenta(versoes(S, 'mesaTrabalho', ops, (C, o) => {
      const at = o === 'atras', y = at ? 2 : 0, m = C.poe('escrivaninha', me, 0, y, 4); C.sobre('computador', pc, m, mei, at ? 0 : d - 1, at ? 0 : 4); if (w > 1) C.sobre('luzMesa', lz, m, 0, 0); if (w > 2) C.sobre('livros', li, m, w - 1, 0);
      if (at) { C.poe('cadeiraEscritorio', ca, mei, 1, 4); if (S.r.h >= 7) tapete(C, S, -1, 0, w + 2, 4, { topo: 1 }); } else C.poe('cadeiraEscritorio', ca, mei, d, 0);
    }).map((C) => { if (C.it[0] && C.it[0].y === 2) C.recuo = 1; return C; }), { onde: chefe ? 'C' : cos ? 'N O' : 'C', pref: chefe ? { centro: 0.5, fundo: 4 } : { contato: 0.8, longe: 0.2 } }) || null;
  };
  GR.poltronasVisita = function (S) { const m = S.tem('mesaTrabalho')[0], po = S.peca('poltrona', { um: 1, rots: [0] }) || S.peca('cadeira', { um: 1, rots: [0] }); if (!m || m.e !== 'C' || !po) return null; return S.tenta(versoes(S, 'visita', [1], (C) => { C.poe('poltrona', po, 0, 0, 0); C.poe('poltrona', po, 2, 0, 0); }), { onde: 'C', fn: (p) => -2 * Math.abs(p.c[0] - m.c[0]) - 2 * Math.abs(p.caixa[1] - m.caixa[3] - 1) }); };
  GR.penteadeira = function (S) { const cr = S.peca('escrivaninha', { maxD: 1, maxW: 2 }), po = S.peca('cadeira', { um: 1, rots: [0] }), f = S.peca('flor', { um: 1, baixo: 1.5 }); if (!cr || !po) return null; return S.tenta(versoes(S, 'penteadeira', [1], (C) => { const m = C.poe('escrivaninha', cr, 0, 0, 4); C.sobre('flor', f, m); C.poe('cadeira', po, 0, 1, 0); }), { onde: 'N O', pref: { contato: 1 } }); };

  // trono no centro do fundo, passadeira até a frente, tochas e estandartes simétricos
  GR.trono = function (S) {
    const t = S.peca('trono'), to = S.peca('tocha', { um: 1 }), es = S.peca('estandarte', { maxD: 1, maxW: 2 }), ar = S.peca('armadura', { um: 1 }) || S.peca('estatua', { um: 1 }), r = S.r; if (!t) return null; const [w, d] = pegada4(t);
    const lg = w % 2 === r.w % 2 ? w : w + 1, tps = [...new Set([...G.papel(S.tema, 'tapeteP'), ...G.papel(S.tema, 'tapeteG')])].filter((c) => { const m = G.mobi(c); return m && m.pisa && !S.proibido('tapeteP') && (m.w === lg || m.w === lg + 2) && m.d <= r.h - d && gira(c, 4, true) !== null; });
    const v = versoes(S, 'trono', tps.length ? [1, 0] : [0], (C, n) => {
      C.poe('trono', t, 0, 0, 4); C.livre(0, d, w, 1); let k = 0; const par = (p, c, x, y) => { if (!c) return; const [a] = pegada4(c), o = { opc: 'par' + k++ }; C.poe(p, c, -x - a, y, 4, o); C.poe(p, c, w + x, y, 4, o); };
      par('tocha', to, 0, 0); par('estandarte', es, 1, 0); const x2 = 1 + (es ? pegada4(es)[0] : 0); if (r.w >= 11) par('armadura', ar, x2, 0); if (r.w >= 13 && to) par('tocha', to, x2 + 1, 0);
      if (n) { const c = S.rng.um(tps), [a, b] = pegada4(c), x = Math.floor((w - a) / 2); for (let y = d, q = 0; y + b <= r.h; y += b, q++) C.poe('tapeteG', c, x, y, 4, { opc: 'tp' + q }); C.lt = (a - w) / 2; }
      const q0 = Math.ceil((lg - w) / 2) + 1; for (let y = d + 1; y < r.h - 1; y += 2) { const g = (y - d) % 4 === 1 && ar ? ['armadura', ar] : ['tocha', S.peca('tocha', { um: 1, baixo: 3, chave: 'baixa' })]; const m = g[1] && G.mobi(g[1]); if (m && m.top <= 3) par(g[0], g[1], q0, y); }
    });
    return S.tenta(v, { onde: 'N', pref: { centro: 3 } }) || S.tenta(v, { onde: 'O', pref: { centro: 2 } });
  };
  // fileiras viradas para o fundo com corredor no meio
  function fileiras(S, nome, papel, c, y0, o) {
    o = o || {}; if (!c || gira(c, 0) === null) return 0; const r = S.r, [w, d] = pegada4(c), meio = r.w % 2 ? 1 : 2, lado1 = Math.floor((r.w - meio) / 2), n = Math.min(Math.floor((lado1 - (lado1 > 2 ? 1 : 0)) / w), o.max || 4); let k = 0; if (n < 1) return 0;
    for (let y = y0; y + d <= r.h - (y0 + d < r.h ? 1 : 0) || y === y0; y += d + 1) { if (y + d > r.h) break; for (const q of [-1, 1]) { const C = S.novo(nome); for (const i of ate(n)) C.poe(papel, c, q < 0 ? -(i + 1) * w : i * w, 0, 0); const v = S.vira(C, 'N'); if (!v) return k; const p = S.prova(v, r.x + (q < 0 ? lado1 : lado1 + meio), r.y + y); if (!p) { // solta as pontas que não couberam
        continue; } S.nota(p, {}, 'C'); const z = S.passa(p); if (!z) continue; p.q = z; p.e = 'C'; if (S.grava(nome, p)) k++; } }
    return k;
  }
  GR.altar = function (S) {
    const a = S.peca('altar') || S.peca('estatua'), to = S.peca('luzMesa') && S.peca('tocha', { um: 1 }), fl = S.peca('flor', { um: 1 }), es = S.peca('estandarte', { maxD: 1 }), r = S.r; if (!a) return null; const [w, d] = pegada4(a), tp = S.peca('tapeteP', { filtro: (m) => m.w === (r.w % 2 ? 1 : 2) || m.w === w }) || S.peca('tapeteG', { maxW: 3 });
    return S.tenta(versoes(S, 'altar', [1], (C) => { C.poe('altar', a, 0, 0, 4); C.livre(0, d, w, 1); let k = 0; const par = (p, c, x, y) => { if (!c) return; const [b] = pegada4(c), o = { opc: 'a' + k++ }; C.poe(p, c, -x - b, y, 4, o); C.poe(p, c, w + x, y, 4, o); }; par('flor', fl, 0, 0); par('tocha', to, 1, 0); if (r.w > 7) par('estandarte', es, 2, 0); if (tp) { const [a1, b] = pegada4(tp); for (let y = d, q = 0; y + b <= r.h; y += b, q++) C.poe('tapeteP', tp, Math.floor((w - a1) / 2), y, 4, { opc: 'tp' + q }); } }), { onde: 'N', pref: { centro: 3 } });
  };
  GR.bancos = function (S) {
    const o = { rots: [0, 4], baixo: 3 }, c = S.peca('bancoExterno', o) || S.peca('cadeira', { um: 1, ...o }); const p = G.papel(S.tema, 'cadeira').includes(c) ? 'cadeira' : 'bancoExterno';
    return fileiras(S, 'bancos', p, c, 3) || fileiras(S, 'bancos', 'cadeira', S.peca('cadeira', { um: 1, ...o }), 2);
  };
  GR.palco = function (S) {
    const r = S.r, cx = S.peca('caixaSom', { um: 1 }), ins = [], es = S.peca('estandarte', { um: 1 }); for (const i of ate(3)) { const c = S.peca('instrumento', { chave: i, evita: ins.slice() }); if (c) ins.push(c); } if (!ins.length && !cx) return null; ins.sort((a, b) => pegada4(b)[1] * 10 + pegada4(b)[0] - pegada4(a)[1] * 10 - pegada4(a)[0]);
    return S.tenta(versoes(S, 'palco', [3, 2, 1], (C, n) => { if (!ins.length) { C.poe('caixaSom', cx, 0, 0, 4); C.poe('caixaSom', cx, 2, 0, 4); return; } const l = ins.slice(0, n); if (l.length === 3) l.splice(0, 3, l[1], l[0], l[2]); let x = 0, d = 1; for (const c of l) { const [w, e] = pegada4(c); C.poe('instrumento', c, x, 0, 4); C.livre(x, e, w, 1); x += w + 1; d = Math.max(d, e); } x--; if (cx) { C.poe('caixaSom', cx, -1, 0, 4, { opc: 'c1' }); C.poe('caixaSom', cx, x, 0, 4, { opc: 'c1' }); C.poe('caixaSom', cx, -2, 0, 4, { opc: 'c2' }); C.poe('caixaSom', cx, x + 1, 0, 4, { opc: 'c2' }); } if (es && r.w > 10) { C.poe('estandarte', es, -3, 0, 4, { opc: 'e' }); C.poe('estandarte', es, x + 2, 0, 4, { opc: 'e' }); } C.ins = d; }), { onde: 'N O', gosto: { N: 3 }, pref: { centro: 2 } });
  };
  GR.plateia = function (S) { const c = S.peca('cadeira', { um: 1, rots: [0, 4], baixo: 2.6 }); const p = S.tem('palco')[0], y = p ? p.caixa[3] - S.r.y + 1 : 3; return fileiras(S, 'plateia', 'cadeira', c, y, { max: 5 }) || GR.mesinhas(S); };
  GR.aparelhos = function (S) {   // aparelhos de treino em malha, cada um com espaço em volta
    const u = []; for (const i of ate(S.area > 30 ? 3 : 2)) { const c = S.peca('esporte', { chave: i, evita: u.slice(), baixo: 3 }); if (c) u.push(c); } let t = 0;
    for (const c of u) { const C = S.novo('aparelhos'); C.poe('esporte', c, 0, 0, 4); if (!C.ok) continue; const [w, d] = pegada4(c); C.it[0].uso = 1; if (!G.mobi(c).senta) C.livre(0, d, w, 1); t += S.grade(C, { max: Math.max(1, Math.round(S.area / 24)), vaoX: [1, 2], vaoY: [1, 2] }); } return t;
  };
  GR.jogos = function (S) { const u = []; let t = 0; for (const i of ate(3)) { const c = S.peca('jogo', { chave: i, evita: u.slice() }); if (!c) break; u.push(c); const alto = G.mobi(c).top > 3, C = S.novo('jogos'), [w, d] = pegada4(c); const n = w === 1 && S.area > 24 ? 3 : 1; for (const k of ate(n)) C.poe('jogo', c, k, 0, 4); C.it.forEach((q) => { q.uso = 1; }); C.livre(0, d, w * n, 1); if (S.tenta(C, { onde: alto || w === 1 ? 'N O' : 'C CO N O', pref: alto ? { contato: 1 } : { centro: 0.5 } })) t++; } return t; };

  GR.bancada = function (S) { const ba = S.peca('balcao', { um: 1 }) || S.peca('escrivaninha', { maxD: 1 }); if (!ba) return null; return S.tenta(versoes(S, 'bancada', [4, 3, 2, 1], (C, n) => { const l = linha(C, S, ate(n).map(() => ['balcao', ba])); for (const i of l || []) miudos(C, S, i, ['bebida', 'livros', 'luzMesa', 'bebida'], 0.85); }), { onde: 'N O', pref: { contato: 1 } }); };
  GR.caldeirao = function (S) { const c = S.peca('caldeirao'), to = S.peca('luzMesa', { um: 1 }); if (!c) return null; const [w, d] = pegada4(c); return S.tenta(versoes(S, 'caldeirao', [1, 0], (C, t) => { C.poe('caldeirao', c, 0, 0, 4); C.livre(0, d, w, 1); if (t) tapete(C, S, -1, -1, w + 2, d + 2); }), { onde: 'C N', pref: { centro: 1 } }); };
  GR.entulho = function (S) {   // baús e barris agrupados no canto
    const ba = S.peca('bau'), br = S.peca('barril', { um: 1 }); if (!ba && !br) return null; const [w, d] = ba ? pegada4(ba) : [0, 1];
    return S.tenta(versoes(S, 'guardados', S.area > 30 ? [3, 2, 1] : [1, 2], (C, n) => { let x = 0; if (br) { C.poe('barril', br, 0, 0, 4); x = 1; if (n === 3) C.poe('barril', br, 0, 1, 4); } if (ba && n > 1) { C.poe('bau', ba, x, 0, 4); C.livre(x, d, w, 1); x += w; } else if (ba && !br) C.poe('bau', ba, 0, 0, 4); if (br && n === 3) C.poe('barril', br, x, 0, 4); }), { onde: 'N O', pref: { contato: 1.4, longe: 0.15 } });
  };
  GR.pilhas = function (S) { const br = S.peca('barril', { um: 1 }), ba = S.peca('bau'); if (!br && !ba) return null; return S.grade(versoes(S, 'pilhas', [1], (C) => { if (br) { C.poe('barril', br, 0, 0, 4); C.poe('barril', br, 1, 0, 4); C.poe('barril', br, 0, 1, 4); if (!ba) C.poe('barril', br, 1, 1, 4); } if (ba) C.poe('bau', ba, br ? 2 : 0, 0, 4); })[0], { max: Math.max(1, Math.round(S.area / 26)), vaoX: [1, 2], vaoY: [1, 2] }); };
  GR.bau = (S) => parede('bau', 'bau', [2, 1])(S);

  const solto = (nome, papeis, o) => function (S) { for (const p of S.rng.baralha(papeis)) { const c = S.peca(p, { um: 1, ...(o && o.req) }); if (!c) continue; const C = S.novo(nome); C.poe(p, c, 0, 0, 4); const r = S.tenta(C, { onde: 'N O', pref: { contato: 1.6, longe: 0.25 }, ...(o && o.tenta) }); if (r) return r; } return null; };
  GR.planta = solto('planta', ['planta', 'plantaG']); GR.abajur = solto('abajur', ['abajur']); GR.tocha = solto('tocha', ['tocha']); GR.estatua = solto('estatua', ['estatua']); GR.flor = solto('flor', ['flor', 'planta']);
  GR.parTocha = function (S) { const c = S.peca('tocha', { um: 1 }); if (!c) return null; const m = S.r.w - 2; return S.tenta(versoes(S, 'parTocha', [m, m - 2, m - 4].filter((x) => x >= 2), (C, n) => { C.poe('tocha', c, 0, 0, 4); C.poe('tocha', c, n, 0, 4); }), { onde: 'N', pref: { centro: 2 } }); };
  GR.plantaFrente = solto('plantaFrente', ['planta', 'flor'], { req: { baixo: 2 }, tenta: { onde: 'S L', pref: { contato: 1.2, longe: 0.4 } } });
  GR.aparador = function (S) { const c = S.peca('criado', { um: 1 }), lz = S.rng.um(['luzMesa', 'flor', 'livros']); if (!c) return null; return S.tenta(versoes(S, 'aparador', [2, 1], (C, n) => { for (const i of ate(n)) C.sobre(i ? 'livros' : lz, S.peca(i ? 'livros' : lz, { um: 1, baixo: 2 }), C.poe('criado', c, i, 0, 4)); }), { onde: 'N O', pref: { contato: 1, longe: 0.3 } }); };
  GR.tapetao = function (S) { const C = S.novo('tapetao'); tapete(C, S, 0, 0, Math.min(5, S.r.w - 2), Math.min(4, S.r.h - 2), { maxW: S.r.w, maxH: S.r.h }); return S.tenta(C, { onde: 'C CO', pref: { centro: 1, longe: 0.3 } }); };
  GR.passadeira = function (S) {   // tapetes em linha no sentido mais comprido
    const r = S.r, l = r.w >= r.h, m = Math.min(r.w, r.h), c = S.peca('tapeteP', { maxW: m, maxD: m }); if (!c) return null; let k = 0;
    const C = S.novo('passadeira'), [w, d] = pegada4(c); C.poe('tapeteP', c, 0, 0, 4); const v = S.vira(C, 'N'); if (!v) return null;
    const L = l ? r.w : r.h, p = l ? w : d, n = Math.floor(L / p), s = Math.floor((L - n * p) / 2);
    for (const i of ate(n)) { const t = S.prova(v, r.x + (l ? s + i * p : Math.floor((r.w - w) / 2)), r.y + (l ? Math.floor((r.h - d) / 2) : s + i * p)); if (!t) continue; S.nota(t, {}, 'C'); t.q = S.passa(t); t.e = 'C'; if (t.q && S.grava('passadeira', t)) k++; }
    return k;
  };
  GR.brinquedos = function (S) { const u = []; for (const i of ate(3)) { const c = S.peca('brinquedo', { um: 1, chave: i, evita: u.slice(), filtro: (m) => m.top <= 3 }); if (c) u.push(c); } if (!u.length) return null; return S.tenta(versoes(S, 'brinquedos', [1, 0], (C, t) => { u.forEach((c, i) => C.poe('brinquedo', c, i, 0, 4)); if (t) tapete(C, S, 0, 1, Math.max(2, u.length), 2, { topo: 1, maxW: 4, maxH: 3 }); }), { onde: 'N O', pref: { contato: 1 } }); };
  GR.danca = function (S) { const cx = S.peca('caixaSom', { um: 1 }); if (!cx) return GR.tapetao(S); const m = Math.min(S.r.w - 2, 9); S.tenta(versoes(S, 'som', [m, m - 2, m - 4].filter((x) => x > 1), (C, n) => { C.poe('caixaSom', cx, 0, 0, 4); C.poe('caixaSom', cx, n, 0, 4); }), { onde: 'N', pref: { centro: 2 } }); return GR.tapetao(S); };
  GR.bufe = function (S) { const me = S.peca('mesaJantar') || S.peca('balcao'); if (!me) return null; const p = G.papel(S.tema, 'mesaJantar').includes(me) ? 'mesaJantar' : 'balcao', [w, d] = pegada4(me); return S.tenta(versoes(S, 'bufe', [3, 2, 1], (C, n) => { for (const i of ate(n)) miudos(C, S, C.poe(p, me, i * w, 0, 4), ['comida', 'bebida', 'louca'], 0.9); C.livre(0, d, w * n, 1); }), { onde: 'N O', pref: { centro: 0.4 } }); };
  GR.sofaEspera = function (S) { const s = S.peca('sofa') || S.peca('poltrona'), pl = S.peca('planta', { um: 1 }); if (!s) return null; const [w] = pegada4(s), p = G.papel(S.tema, 'sofa').includes(s) ? 'sofa' : 'poltrona'; return S.tenta(versoes(S, 'espera', [2, 1], (C, n) => { for (const i of ate(n)) C.poe(p, s, i * w, 0, 4); if (pl) C.poe('planta', pl, n * w, 0, 4, { opc: 'p' }); }), { onde: 'O N', pref: { contato: 1, longe: 0.3 } }); };
  GR.ofuro = function (S) { const b = S.peca('piscina') || S.peca('banheira'); if (!b) return null; const p = G.papel(S.tema, 'piscina').includes(b) ? 'piscina' : 'banheira', [w, d] = pegada4(b), nx = p === 'piscina' && S.r.w >= 8 ? 2 : 1, ny = p === 'piscina' && S.r.h >= 8 ? 2 : 1; return S.tenta(versoes(S, 'ofuro', [1], (C) => { for (const i of ate(nx)) for (const j of ate(ny)) C.poe(p, b, i * w, j * d, 4); }), { onde: 'C', pref: { centro: 1 } }); };
  GR.deitar = function (S) { const e = S.peca('espreguicadeira') || S.peca('poltrona'), cr = S.peca('criado', { um: 1 }); if (!e) return null; const p = G.papel(S.tema, 'espreguicadeira').includes(e) ? 'espreguicadeira' : 'poltrona', [w] = pegada4(e); return S.tenta(versoes(S, 'deitar', [2, 1], (C, n) => { C.poe(p, e, 0, 0, 4); if (cr) miudos(C, S, C.poe('criado', cr, w, 0, 4), ['bebida', 'luzMesa', 'flor'], 1); if (n > 1) C.poe(p, e, w + (cr ? 1 : 0), 0, 4); }), { onde: 'N O', pref: { centro: 0.3 } }); };
  GR.vitrineCentro = function (S) { const v = S.peca('vitrine', { baixo: 2.6, chave: 'baixa' }) || S.peca('mesaCentro'); if (!v) return null; const C = S.novo('vitrineCentro'), p = 'vitrine', [w, d] = pegada4(v); C.poe(p, v, 0, 0, 4); C.livre(0, d, w, 1); return S.grade(C, { max: Math.max(1, Math.round(S.area / 20)), vaoX: [1, 2], vaoY: [1, 2], y0: 2 }); };

  // ---- fora de casa ----
  GR.bosque = function (S) {   // árvores e arbustos alternados nas bordas do fundo e da esquerda
    const a = S.peca('arvore', { um: 1 }), b = S.peca('arbusto', { um: 1, baixo: 2 }), a2 = S.peca('arvore', { um: 1, chave: 2, evita: a ? [a] : [] }) || a, p = S.area > 120 ? 2 : 2; let k = 0;
    const l = [['arvore', a], ['arbusto', b], ['arvore', S.rng.sim(0.5) ? a2 : a], ['arbusto', b]], d = S.rng.int(0, 1);
    for (const lado of ['O', 'N']) k += S.fila('bosque', l, { lado, passo: p, de: d }); return k;
  };
  GR.cercaViva = function (S) {   // arbusto baixo contornando frente e direita, com vão de passagem
    const b = S.peca('arbusto', { um: 1, baixo: 1.8 }) || S.peca('flor', { um: 1, baixo: 1.6 }), r = S.r; if (!b) return null; const m = r.x + Math.floor(r.w / 2); let k = 0; const p = S.area > 200 ? 2 : S.area > 60 ? 1 : 2;
    for (const lado of ['S', 'L']) k += S.fila('cercaViva', [['arbusto', b]], { lado, passo: p, se: (x) => lado === 'L' || !S.semPassagem || Math.abs(x - m) > 1 }); return k;
  };
  GR.beiraCaminho = function (S) {   // flores e postes ao longo do caminho reservado
    const f = S.peca('flor', { um: 1, baixo: 1.8 }) || S.peca('arbusto', { um: 1, baixo: 1.8 }), po = S.peca('poste', { um: 1, baixo: 3 }), r = S.r; if (!f) return null; let k = 0; const fei = [];
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const n = y * r.w + x; if (!this_ok(S, n)) continue; const viz = [x && S.res[n - 1], x < r.w - 1 && S.res[n + 1], y && S.res[n - r.w], y < r.h - 1 && S.res[n + r.w]]; if (!viz.some(Boolean) || (viz[0] || viz[1] ? y : x) % 2) continue; const C = S.novo('beiraCaminho'); C.poe(po && fei.length % 4 === 0 ? 'poste' : 'flor', po && fei.length % 4 === 0 ? po : f, 0, 0, 4); const v = S.vira(C, 'N'), p = v && S.prova(v, r.x + x, r.y + y); if (!p) continue; S.nota(p, {}, 'C'); p.q = S.passa(p); p.e = 'C'; if (p.q && !p.q.preso && S.grava('beiraCaminho', p)) { k++; fei.push(1); } }
    return k;
  };
  const this_ok = (S, n) => S.vale[n] && !S.res[n] && !S.blo[n] && !S.liv[n];
  GR.canteiro = function (S) {   // retângulo de flores com arbusto no miolo
    const f = S.peca('flor', { um: 1, baixo: 2 }), b = S.peca('arbusto', { um: 1, baixo: 2 }), f2 = S.peca('flor', { um: 1, baixo: 2, chave: 2, evita: f ? [f] : [] }) || b || f; if (!f && !b) return null;
    const t = S.area > 220 ? [[6, 3], [5, 3], [4, 2], [3, 2]] : S.area > 70 ? [[4, 3], [4, 2], [3, 2], [2, 2]] : [[3, 2], [3, 1], [2, 1]], m = S.rng.int(0, 2);
    return S.tenta(versoes(S, 'canteiro', t, (C, [w, h]) => { for (const j of ate(h)) for (const i of ate(w)) { const beira = !i || !j || i === w - 1 || j === h - 1, c = m === 0 ? (beira ? f : b || f) : m === 1 ? ((i + j) % 2 ? f2 : f || b) : (h > 1 ? j % 2 : i % 2) ? b || f : f || b; C.poe(G.papel(S.tema, 'arbusto').includes(c) ? 'arbusto' : 'flor', c, i, j, 4); } }), { onde: 'C CO', pref: { longe: 0.35, contato: 0.6 } });
  };
  GR.fonte = function (S) {
    const f = S.peca('fonte', { baixo: 3.9 }) || S.peca('fonte'), fl = S.peca('flor', { um: 1, baixo: 1.8 }) || S.peca('arbusto', { um: 1, baixo: 1.8 }); if (!f) return null; const m = G.mobi(f), [w, d] = [m.w, m.d];
    const mk = (n) => { const C = S.novo('fonte'), i = C.poe('fonte', f, 0, 0, 4); if (!i) return C; if (n && fl) for (const [x, y] of [[-1, -1], [w, -1], [-1, d], [w, d]]) C.poe('flor', fl, x, y, 4); C.livre(0, d, w, 1); return C; };
    return S.tenta([mk(1), mk(0)], { onde: m.top > 3 ? 'C N O' : 'C', pref: { centro: 0.8 } });
  };
  GR.bancoPoste = function (S) {
    const b = S.peca('bancoExterno'), p = S.peca('poste', { um: 1 }), a = S.peca('arbusto', { um: 1, baixo: 2 }) || S.peca('flor', { um: 1 }); if (!b) return null; const [w] = pegada4(b);
    const v = versoes(S, 'bancoPoste', p ? [2, 1, 0] : [1, 0], (C, n) => { C.poe('bancoExterno', b, 0, 0, 4); if (n === 2) C.poe('poste', p, -1, 0, 4); if (n && a) C.poe('arbusto', a, w, 0, 4); });
    return S.tenta(v, { onde: 'N O C CO', pref: { longe: 0.4 }, gosto: { C: -0.5, CO: -0.5 }, espelho: true });
  };
  GR.arvoreSolta = function (S) { const a = S.peca('arvore', { um: 1 }), b = S.peca('arbusto', { um: 1, baixo: 2 }) || S.peca('flor', { um: 1 }); if (!a) return null; return S.tenta(versoes(S, 'arvore', [1, 0], (C, n) => { C.poe('arvore', a, 0, 0, 4); if (n && b) { C.poe('arbusto', b, 1, 0, 4); C.poe('arbusto', b, 0, 1, 4); } }), { onde: 'O N', pref: { longe: 0.5 } }); };
  GR.mesaFora = function (S) { return S.tenta(mesaCadeiras(S, 'mesaFora', 'mesaCafe', 'cadeira', { sobre: ['bebida', 'comida'], p: 1 }), { onde: 'C', pref: { longe: 0.4, deTodos: 1 } }); };
  // lâmina de água única, com a borda livre em volta
  GR.agua = function (S) {
    const c = S.peca('piscina'), r = S.r; if (!c) return null; const [w, d] = pegada4(c), e = S.peca('espreguicadeira'), [ew, ed] = e ? pegada4(e) : [1, 3];
    const fundo = r.h >= d * 2 + ed + 2 && r.w >= 4 ? ed + 1 : 1, esq = fundo === 1 && r.w >= w * 2 + ed + 2 ? ed + 1 : 1, dir = r.w >= 5 ? 1 : 0, fr = 1; let nx = Math.floor((r.w - esq - dir) / w), ny = Math.floor((r.h - fundo - fr) / d); nx = Math.min(nx, Math.floor(14 / w)); ny = Math.min(ny, Math.floor(10 / d));
    const t = []; for (let a = nx; a >= 1; a--) for (let b = ny; b >= 1; b--) t.push([a, b]); t.sort((p, q) => q[0] * q[1] - p[0] * p[1]);
    for (const [a, b] of t.slice(0, 40)) { const C = S.novo('agua'); for (const j of ate(b)) for (const i of ate(a)) C.poe('piscina', c, i * w, j * d, 4); const p = S.tenta(C, { onde: 'C', pref: {}, fn: (q) => -Math.abs(q.caixa[0] - r.x - esq) - Math.abs(q.caixa[1] - r.y - fundo) }); if (p) return p; } return null;
  };
  GR.solario = function (S) {   // espreguiçadeiras viradas para a água, guarda-sol entre elas
    const e = S.peca('espreguicadeira'), g = S.peca('guardaSol', { um: 1 }), a = S.tem('agua')[0] || S.tem('mar')[0], r = S.r; if (!e) return null; const [w, d] = pegada4(e);
    const mk = (n) => { const C = S.novo('solario'); if (n === 2) { C.poe('espreguicadeira', e, 0, 0, 4); C.poe('guardaSol', g, w, 0, 4); C.poe('espreguicadeira', e, w + 1, 0, 4); } else if (n === 1) { C.poe('espreguicadeira', e, 0, 0, 4); C.poe('guardaSol', g, w, 0, 4); } else C.poe('espreguicadeira', e, 0, 0, 4); return C; };
    const max = Math.max(1, Math.round((a ? Math.max(a.caixa[2] - a.caixa[0], a.caixa[3] - a.caixa[1]) : r.w) / 4)); let k = 0;
    const perto = (p, x) => { if (!a) return 0; const [x0, y0, x1, y1] = a.caixa; return x === 'O' || x === 'CO' ? (p.caixa[2] <= x0 ? -0.4 * (x0 - p.caixa[2]) : -50) - 0.25 * Math.max(0, y0 - p.caixa[1], p.caixa[3] - y1) : (p.caixa[3] <= y0 ? -0.4 * (y0 - p.caixa[3]) : -50) - 0.25 * Math.max(0, x0 - p.caixa[0], p.caixa[2] - x1); };
    for (let i = 0; i < max; i++) { if (S.tenta([mk(2), mk(1), mk(0)].filter((c) => c.ok), { onde: 'C CO', pref: { contato: 0.4 }, fn: (p, x) => { const q = perto(p, x); return q < -40 ? -50 : q; } })) { k++; const f = S.feitos[S.feitos.length - 1]; if (a && perto({ caixa: f.caixa }, f.e) < -40) { S.desfaz(); k--; break; } } else break; }
    return k;
  };
  Canto.prototype.desfaz = function () {   // tira o último conjunto gravado
    const f = this.feitos.pop(); if (!f) return; const p = f.p; this.plano.itens.splice(this.plano.itens.length - p.it.length, p.it.length); this.conta[f.nome]--;
    for (const i of p.it) if (!i.base) for (let b = 0; b < i.h; b++) for (let a = 0; a < i.w; a++) { const X = p.ox + i.x + a, Y = p.oy + i.y + b, n = this.n(X, Y); if (i.tap) { this.tap[n] = 0; delete this.glob.tap[K(X, Y)]; } else { this.blo[n] = 0; delete this.glob.bloq[K(X, Y)]; } }
    this.acessos.splice(this.acessos.length - p.q.novos.length, p.q.novos.length);
  };
  GR.mar = function (S) {   // faixa de água na frente ou na direita, do lado sem passagem
    const c = S.peca('piscina'), r = S.r; if (!c) return null; const [w, d] = pegada4(c), op = [];
    const fx = r.h >= 14 ? 2 : 1, fy = r.w >= 14 ? 2 : 1;
    if (r.h >= 6) { const C = S.novo('mar'); for (const j of ate(fx)) for (const i of ate(Math.floor(r.w / w))) C.poe('piscina', c, i * w, j * d, 4); op.push([C, 'S']); }
    if (r.w >= 6) { const C = S.novo('mar'); for (const j of ate(Math.floor(r.h / d))) for (const i of ate(fy)) C.poe('piscina', c, i * w, j * d, 4); op.push([C, 'L']); }
    for (const [C, l] of op) { const p = S.tenta(C, { onde: l, pref: { centro: 1 } }); if (p) return p; } return null;
  };
  GR.carros = function (S) { const t = []; for (const i of ate(2)) { const c = S.peca('carro', { chave: i ? 2 : '', evita: t.slice() }); if (c) t.push(c); } if (!t.length) return null; let k = 0; const max = Math.max(1, Math.min(6, Math.floor(S.area / 26))); for (const c of t) { if (k >= max) break; const C = S.novo('carro'); C.poe('carro', c, 0, 0, 4); C.it.forEach((i) => { i.uso = 1; }); k += S.grade(C, { max: Math.ceil((max - k) / (t.length - t.indexOf(c))), eixos: S.r.w > S.r.h ? ['N', 'O'] : ['O', 'N'], vaoX: [1, 2], vaoY: [1, 2] }); } return k; };
  GR.oficina = function (S) { const e = S.peca('estante', { maxD: 1 }), ba = S.peca('bau'), br = S.peca('barril', { um: 1 }); return S.tenta(versoes(S, 'oficina', [2, 1], (C, n) => { linha(C, S, n === 2 ? [['estante', e], ['bau', ba], ['barril', br]] : [['barril', br], ['bau', ba]]); }), { onde: 'N O', pref: { contato: 1 } }); };
  GR.churrasco = function (S) { const c = S.peca('churrasqueira', { maxD: 1 }), ba = S.peca('balcao', { um: 1 }), br = S.peca('barril', { um: 1 }); if (!c) return null; return S.tenta(versoes(S, 'churrasqueira', [2, 1, 0], (C, n) => { const l = linha(C, S, n === 2 ? [['balcao', ba], ['churrasqueira', c], ['balcao', ba], ['barril', br]] : n ? [['churrasqueira', c], ['balcao', ba]] : [['churrasqueira', c]]); for (const i of l || []) if (i.papel === 'balcao') miudos(C, S, i, ['comida', 'bebida', 'louca'], 0.9); }), { onde: 'N O', pref: { centro: 0.4 } }); };
  GR.mesaChurrasco = function (S) {   // mesa comprida com bancos dos dois lados
    const me = S.peca('mesaJantar'), b = S.peca('bancoExterno', { maxD: 1 }), g = S.peca('guardaSol', { um: 1 }); if (!me || !b) return GR.mesaJantar(S); const [w, d] = pegada4(me), [bw] = pegada4(b), n = Math.max(1, Math.floor(w / bw)), x = Math.floor((w - n * bw) / 2), fr = gira(b, 0) !== null;
    if (bw > w) return GR.mesaJantar(S);
    return S.tenta(versoes(S, 'mesaChurrasco', [1], (C) => { miudos(C, S, C.poe('mesaJantar', me, 0, 0, 4), ['comida', 'bebida', 'louca'], 0.9); for (const i of ate(n)) { C.poe('bancoExterno', b, x + i * bw, -1, 4); if (fr) C.poe('bancoExterno', b, x + i * bw, d, 0); } }), { onde: 'C CO', pref: { centro: 0.5, longe: 0.4 } }) || GR.mesaJantar(S);
  };
  GR.ladeia = function (S) {   // pares iguais dos dois lados do caminho de entrada
    const r = S.r, xs = []; for (let n = 0; n < S.N; n++) if (S.res[n]) xs.push(n % r.w); const e = xs.length ? (Math.min(...xs) + Math.max(...xs) + 1) / 2 : r.w / 2, meia = xs.length ? (Math.max(...xs) + 1 - Math.min(...xs)) / 2 : 1; let k = 0;
    const l = [['poste', S.peca('poste', { um: 1, baixo: 3 })], ['arbusto', S.peca('arbusto', { um: 1, baixo: 2.6 })], ['flor', S.peca('flor', { um: 1, baixo: 2 })], ['estatua', S.peca('estatua', { um: 1, baixo: 2.8 })]].filter((q) => q[1]); if (!l.length) return null;
    for (const c of [0, 2]) for (let y = c ? 1 : 0, q = c ? 1 : 0; y < r.h; y += 2, q++) { const [p, m] = l[q % l.length], a = Math.round(e - meia - 1 - c), b = Math.round(e + meia + c); if (a < 0 || b >= r.w) continue; const C = S.novo('ladeia'); C.poe(p, m, a, 0, 4); C.poe(p, m, b, 0, 4); const v = S.vira(C, 'N'), t = v && S.prova(v, r.x, r.y + y); if (!t) continue; S.nota(t, {}, 'C'); t.q = S.passa(t); t.e = 'C'; if (t.q && S.grava('ladeia', t)) k++; } return k;
  };

  // ---------- receitas: p = principais (nesta ordem), c = complementares "nome*máximo" ou "nome/áreaPorUnidade", ">" = área mínima ----------
  const R = (p, c, alvo) => ({ p: p.split(' '), c: (c || '').split(' ').filter(Boolean).map((t) => { const m = t.match(/^(\w+)(?:\*(\d+))?(?:\/(\d+))?(?:>(\d+))?$/); return { g: m[1], max: m[2] ? +m[2] : null, por: m[3] ? +m[3] : null, min: m[4] ? +m[4] : 0 }; }), alvo: alvo || [0.38, 0.48] });
  const RECEITAS = {
    cinema: R('tv estar', 'sofaEspera*2>36 mesinha/50 abajur*1'),
    sala: R('estar tv', 'lareira*1>30 estantes*1>24 planta*2/30 leitura/50>30 aparador/40 estar/70>80 mesaJantar*1>90 conversa/60>50 plantaFrente/30 abajur*1'),
    quarto: R('cama guardaRoupa', 'mesaTrabalho*1>24 leitura*1>30 planta/24 estantes*1>30 bau*1>20 tv*1>40 penteadeira*1>20 conversa*1>60 guardaRoupa/60 tapetao*1>50 aparador/40 plantaFrente/40 cama/90>100'),
    quartoInfantil: R('camasGemeas brinquedos', 'guardaRoupa*1 mesaTrabalho*1>20 estantes*1>24 brinquedos/30 tapetao*1>24 planta/30 leitura*1>40 camaSolteiro/60>60 plantaFrente/40'),
    cozinha: R('cozinha ilha', 'balcaoL*1>16 mesaJantar*1>30 planta/30 estantes*1>45 mesinha/50>50 barrilDespensa*1>40 plantaFrente/40 flor*1'),
    jantar: R('mesaJantar', 'bufe*1>20 planta/16 aparador/24 estantes*1>30 lareira*1>40 mesaJantar/50>60 conversa*1>50 bar*1>90 plantaFrente/30 abajur*1'),
    banheiro: R('banheiro banho', 'planta/14 aparador*1>14 guardaRoupa*1>24 banho/40>30 leitura*1>40 deitar*1>50 flor*1 banheiro/40>40 plantaFrente/40'),
    escritorio: R('mesaTrabalho estantes', 'poltronasVisita*1>24 planta/20 sofaEspera*1>25 estantes/30 mesaTrabalho/30>35 conversa*1>50 aparador/40 leitura*1>30 plantaFrente/40 abajur*1 estar*1>90'),
    biblioteca: R('estantes leitura', 'estantes/12 mesaTrabalho*1>24 lareira*1>30 conversa/40>30 leitura/30 mesaJantar*1>50 tapetao*1>40 planta/30 plantaFrente/40 estatua/60'),
    closet: R('closetParede', 'closetParede/14 penteadeira*1>12 vitrineCentro*1>25 conversa*1>20 tapetao*1>12 planta/20 leitura*1 flor*1'),
    corredor: R('passadeira planta', 'aparador/12 planta/12 estatua/16 flor/16 abajur/30 tapetao*1'),
    varanda: R('conversa', 'planta/8 bancoPoste*1>14 mesinha/24>16 deitar*1>24 flor/14 plantaFrente/14 conversa/30>30 tapetao*1>16'),
    salaTrono: R('trono', 'armaduras/40 tocha/24 estandartes/30 bancosTrono*1>60 bau*1 estatua/40 entulho*1>50 sofaEspera*1>70 planta/50 armaduras/30 tocha/30'),
    salao: R('danca bufe', 'sofaEspera/40 mesinhas*1>50 conversa/40 planta/20 estatua/40 bar*1>80 instrumentos*1>60 estar/90>90 flor/30 plantaFrente/30'),
    taverna: R('bar mesasTaverna', 'entulho/30 lareira*1>35 tocha/30 mesinha/40 bau*1 estandartes*1>50 conversa*1>60 planta*1'),
    masmorra: R('entulho parTocha', 'celas/30 caldeirao*1>20 armaduras/40 pilhas*1>30 tocha/16 entulho/20 bau/20 estatua/30'),
    arsenal: R('armaduras vitrines', 'armaduras/16 entulho/24 estandartes/24 vitrineCentro*1>30 pilhas*1>40 tocha/24 bau/20 mesaTrabalho*1>40 vitrines/30'),
    laboratorio: R('caldeirao bancada', 'bancada/20 estantes/20 mesaTrabalho*1>24 entulho/40 tocha*2 planta/30 vitrines/30 leitura*1>40 caldeirao/50 pilhas*1>80'),
    loja: R('caixa vitrines', 'vitrineCentro*1>20 vitrines/18 estantes/30 planta/20 sofaEspera*1>50 tapetao*1>40 estatua*1>40 plantaFrente/30'),
    cafe: R('bar mesinhas', 'planta/16 sofaEspera*1>30 estantes*1>50 estar*1>80 flor/24 mesinha/30 plantaFrente/24'),
    bar: R('bar mesinhas', 'entulho/50 jogos*1>50 sofaEspera/50 instrumentos*1>60 planta/30 caixas*1>30 mesinha/30 plantaFrente/30'),
    palco: R('palco plateia', 'caixas*2>30 planta/24 bar*1>90 estandartes*1>40 sofaEspera/60 flor/30 plantaFrente/30'),
    academia: R('aparelhos', 'tapetesTreino*1>16 sofaEspera*1>30 tv*1>24 planta/24 aparelhos/60 caixas*1>30 estantes*1>60 plantaFrente/30'),
    jogos: R('jogos estar', 'tv*1 mesinha/40 planta/24 bar*1>70 jogos/70 caixas*1>30 estantes*1>50 sofaEspera/60 plantaFrente/30'),
    recepcao: R('caixa sofaEspera', 'planta/12 sofaEspera/30 estar*1>50 estatua*1>30 aparador/30 tapetao*1>24 flor/20 plantaFrente/20 estantes*1>50'),
    capela: R('altar bancos', 'tocha/24 estatua/30 planta/30 flor/20 estandartes/40 aparador*1>40 plantaFrente/30'),
    deposito: R('entulho estantes', 'entulho/12 pilhas*1>14 estantes/14 bau/14 tocha*1 mesaTrabalho*1>50 entulho/14'),
    spa: R('ofuro deitar', 'banho*1 planta/10 deitar/25 flor/16 aparador/24 tapetao*1>30 leitura/40 plantaFrente/16 estatua/40'),
    jardim: R('fonteGrande bosque beiraCaminho bancoPoste', 'canteiro/24 bancoPoste/60 cercaViva*1 mesaFora/110>60 arvoreSolta/50 canteiro/18 estatua*1>80 canteiro/12', [0.26, 0.32]),
    piscina: R('agua solario', 'arvoreSolta/24 mesaFora*1>90 canteiro/40 plantaFrente/24 flor/24 cercaViva*1 solario*1>60', [0.45, 0.6]),
    praia: R('mar solario', 'arvoreSolta/24 mesaFora/60 solario/60 solario/60 brinquedos*1 canteiro/80 cercaVivaN*1 arvoreSolta/20', [0.34, 0.44]),
    garagem: R('carros', 'oficina*1 entulho/30 planta/40 poste*1 pilhas*1>40 canteiro/60 plantaFrente/40 arvoreSolta/40', [0.35, 0.45]),
    churrasco: R('churrasco mesaChurrasco', 'planta/30 arvoreSolta/30 guardaSolSo/40 mesaChurrasco/50 mesaFora/40 canteiro/30 entulho*1 flor/24 cercaViva*1>40', [0.32, 0.42]),
    entrada: R('ladeia', 'bancoPoste/40 canteiro/20 arvoreSolta/30 cercaViva*1>30 canteiro/14 flor/16', [0.25, 0.35]),
  };
  // A composição muda com a posição do jardim, mantendo o verificador de circulação existente.
  const JARDINS = {
    japones: R('arvoreSolta fonteGrande bancoPoste', 'beiraCaminho flor/60 canteiro/60', [0.18,0.24]),
    frances: R('fonteGrande cercaViva canteiro', 'estatua*2>50 canteiro/30 bancoPoste/65', [0.28,0.36]),
    tropical: R('bosque arvoreSolta canteiro', 'flor/20 mesaFora*1>65 bancoPoste/60', [0.30,0.38]),
    medieval: R('estatua bancoPoste cercaViva', 'bosque/60 fonteGrande*1>60', [0.24,0.30]),
    moderno: R('beiraCaminho bancoPoste', 'arvoreSolta/60 mesaFora*1>80', [0.16,0.22]),
    patio: R('fonteGrande canteiro beiraCaminho bancoPoste', 'canteiro/35 bancoPoste/55 mesaFora*1>60 arvoreSolta/65 cercaViva*1 estatua*1>80', [0.26,0.32]),
    conexao: R('beiraCaminho bancoPoste bosque fonteGrande', 'canteiro/35 arvoreSolta/55 bancoPoste/70 flor/25', [0.20,0.27]),
    linear: R('bosque beiraCaminho bancoPoste fonteGrande', 'cercaViva*1 canteiro/30 arvoreSolta/45 bancoPoste/65 flor/25', [0.24,0.30]),
    frontal: R('fonteGrande beiraCaminho canteiro bancoPoste', 'canteiro/30 cercaViva*1 bancoPoste/60 mesaFora*1>90 arvoreSolta/55', [0.25,0.32]),
  };
  const receita = S => ['jardim','varanda'].includes(S.sala.tipo) && JARDINS[S.sala.paisagem] || RECEITAS[S.sala.tipo];
  GR.fonteGrande = (S) => (S.area >= 60 || (S.spec.exterior || {}).fonte ? GR.fonte(S) : null);
  GR.estandartes = function (S) { const c = S.peca('estandarte', { maxW: 2, maxD: 2 }); if (!c) return null; const C = S.novo('estandartes'), [w] = pegada4(c); C.poe('estandarte', c, 0, 0, 4); return S.tenta(C, { onde: 'N O', pref: { longe: 0.5, contato: 0.8 } }); };
  GR.barrilDespensa = (S) => GR.entulho(S); GR.caixas = solto('caixaSom', ['caixaSom']); GR.poste = solto('poste', ['poste']);
  GR.instrumentos = function (S) { const c = S.peca('instrumento'); if (!c) return null; const [w, d] = pegada4(c), C = S.novo('instrumento'); C.poe('instrumento', c, 0, 0, 4); C.livre(0, d, w, 1); return S.tenta(C, { onde: 'N O', pref: { contato: 1 } }); };
  GR.bancosTrono = GR.bancos; GR.guardaSolSo = solto('guardaSol', ['guardaSol']);
  GR.tapetesTreino = function (S) { const c = S.peca('tapeteP'); if (!c) return null; const C = S.novo('tapetesTreino'); C.poe('tapeteP', c, 0, 0, 4); return S.grade(C, { max: Math.max(1, Math.round(S.area / 24)) }); };
  GR.celas = function (S) { const u = S.peca('camaSolteiro'), br = S.peca('barril', { um: 1 }); if (!u) return GR.entulho(S); const [w] = pegada4(u); return S.tenta(versoes(S, 'cela', [1, 0], (C, n) => { C.poe('camaSolteiro', u, 0, 0, 4); if (n && br) C.poe('barril', br, w, 0, 4); }), { onde: 'N O', pref: { contato: 1 } }); };
  G.RECEITAS = RECEITAS; G.GRUPOS_DECOR = GR;

  // onde cada papel fica melhor, para os pedidos por nome
  const LUGAR = { cama: 'quarto', camaSolteiro: 'quartoInfantil quarto', criado: 'quarto', guardaRoupa: 'closet quarto', sofa: 'sala salao', poltrona: 'sala biblioteca', mesaCentro: 'sala', tv: 'sala jogos quarto', rack: 'sala', estante: 'biblioteca escritorio sala', lareira: 'sala taverna', mesaJantar: 'jantar cozinha', cadeira: 'jantar cozinha', balcao: 'cozinha bar loja', pia: 'cozinha', fogao: 'cozinha', geladeira: 'cozinha', armarioCozinha: 'cozinha', banqueta: 'bar cozinha', vasoSanitario: 'banheiro', piaBanheiro: 'banheiro', banheira: 'banheiro spa', chuveiro: 'banheiro spa', escrivaninha: 'escritorio quarto', computador: 'escritorio quarto', cadeiraEscritorio: 'escritorio', trono: 'salaTrono salao', tocha: 'salaTrono masmorra taverna', estandarte: 'salaTrono arsenal', estatua: 'salaTrono salao jardim', armadura: 'arsenal salaTrono', bau: 'deposito masmorra quarto', barril: 'taverna deposito', planta: 'sala varanda', plantaG: 'sala varanda', arvore: 'jardim entrada', arbusto: 'jardim entrada', flor: 'jardim varanda', poste: 'jardim entrada', bancoExterno: 'jardim varanda', fonte: 'jardim entrada', piscina: 'piscina praia spa', espreguicadeira: 'piscina praia', guardaSol: 'piscina praia churrasco', churrasqueira: 'churrasco varanda jardim', carro: 'garagem entrada jardim', instrumento: 'palco salao sala', caixaSom: 'palco salao sala', mesaCafe: 'cafe varanda', vitrine: 'loja closet', brinquedo: 'quartoInfantil quarto', esporte: 'academia jardim', jogo: 'jogos sala', altar: 'capela salaTrono', caldeirao: 'laboratorio masmorra', livros: 'biblioteca', bebida: 'bar cozinha', louca: 'cozinha jantar', comida: 'cozinha jantar' };
  const papelDe = (c, tema) => { const m = G.mobi(c); if (m && m.p && m.p.length) return m.p.find((p) => LUGAR[p]) || null; for (const p in LUGAR) if (G.papel(tema, p).includes(c)) return p; return null; };

  function poeExtra(cantos, e, plano) {
    const c = e.c, m = G.mobi(c); if (!m) return 0; const papel = papelDe(c, plano.tema), pede = e.comodo ? norm(e.comodo) : null, bons = (LUGAR[papel] || 'sala salao jogos escritorio quarto').split(' ');
    const ordem = cantos.map((S) => { const t = S.sala.tipo; return [S, (pede && (norm(t) === pede || S.sala.id === e.comodo) ? 100 : 0) + (bons.includes(t) ? 20 - bons.indexOf(t) * 3 : 0) + (S.sala.externo ? -8 : 0) - S.cobre().movel * 6 + Math.min(S.area, 60) / 30]; }).sort((a, b) => b[1] - a[1]).map((q) => q[0]);
    let n = 0; const p = papel || (m.pisa && m.top < 0.8 ? 'tapeteG' : 'movel'), miudo = m.w === 1 && m.d === 1 && (MIUDO.has(p) || (m.top < 1.2 && !m.pisa && !papel));
    for (let k = 0; k < (e.qtd || 1); k++) {
      let ok = false;
      for (const S of ordem) {
        if (miudo && S.poeSobre(p, c)) { ok = true; break; }
        const C = S.novo('pedido'), i = C.poe(p, c, 0, 0, 4, { semLado: !papel }), [w, d] = pegada4(c); if (!i) { const r = m.dirs[0]; C.ok = true; C.poe(p, c, 0, 0, r, { semLado: true }); } if (!C.it.length) continue;
        if (!C.it[0].tap && !m.senta && !SEM_LADO.has(p) && S.area > 12) C.livre(0, d, w, 1);
        if (S.tenta(C, { onde: C.it[0].tap ? 'C CO' : m.top > 3 ? 'N O' : S.sala.externo ? 'C CO' : 'N O C', gosto: { C: -2 }, pref: { contato: 0.6, centro: 0.15, longe: 0.15 }, testes: 60 }) || (C.lv.length && ((C.lv = []), S.tenta(C, { onde: 'N O C CO', testes: 60 })))) { ok = true; break; }
      }
      if (ok) n++; else break;
    }
    return n;
  }
  Canto.prototype.poeSobre = function (papel, c) {   // miúdo em cima de um móvel já posto
    const cheias = new Set(this.plano.itens.filter((i) => i.sala === this.sala.id && i.z > this.nivel + 0.05).map((i) => K(i.x, i.y)));
    for (const f of this.feitos) for (const i of f.p.it) {
      if (i.base || i.tap || !/^(criado|mesa|balcao|rack|escrivaninha|bancada)/.test(i.papel)) continue; const h = G.altura(i.c); if (h < 0.3 || h > 2.2 || i.m.top - h > 1.35) continue;
      for (const [x, y] of G.celulas({ c: i.c, rot: i.rot, x: f.p.ox + i.x, y: f.p.oy + i.y })) if (!cheias.has(K(x, y)) && this.plano.itens.length < this.glob.limite) { this.plano.itens.push({ c, x, y, z: Math.round((this.nivel + h) * 100) / 100, rot: gira(c, i.olha, true) === null ? G.mobi(c).dirs[0] : gira(c, i.olha, true), st: 0, grupo: GRUPO[papel] || 'enfeite', sala: this.sala.id, conj: f.id, papel }); return true; }
    }
    return false;
  };

  // papéis e cômodos negados em spec.sem
  function negados(sem) {
    const s = new Set(), todos = new Set([...Object.keys(GRUPO), ...Object.keys(LUGAR), ...Object.keys(G.PAPEIS || {})]);
    for (const t of sem || []) { const b = norm(t), u = b.replace(/s$/, ''); for (const k of [b, u]) if (SEM_SIN[k] !== undefined) SEM_SIN[k].split(' ').filter(Boolean).forEach((p) => s.add(p)); for (const p of todos) { const q = norm(p); if (q === b || q === u || (u.length > 3 && q.startsWith(u) && !/^(piscina|banheir|cama$)/.test(u)) || (q.startsWith(u) && /[A-Z]/.test(p[u.length] || ''))) s.add(p); } }
    return s;
  }

  G.decorar = function (plano, spec, rng) {
    spec = spec || {}; rng = rng || G.sorteio(spec.texto || 'decor'); plano.avisos = plano.avisos || [];
    const tema = plano.tema || spec.tema || 'moderno', dentro = {}, janela = {}, bloq = {}, tap = {};
    for (const s of plano.salas) if (!s.externo) for (let j = 0; j < s.ret.h; j++) for (let i = 0; i < s.ret.w; i++) dentro[K(s.ret.x + i, s.ret.y + j)] = 1;
    for (const i of plano.itens) {   // o que a arquitetura já pôs
      const cs = G.celulas(i); if (i.grupo === 'janela' || i.grupo === 'porta') { cs.forEach(([x, y]) => { janela[K(x, y)] = 1; }); continue; }
      if (i.grupo === 'piso' || i.grupo === 'telhado') continue; if (i.grupo === 'tapete') { cs.forEach(([x, y]) => { tap[K(x, y)] = 1; }); continue; }
      cs.forEach(([x, y]) => { const a = (plano.alt[y] || [])[x]; if (a !== undefined && i.z < a + 2.5) bloq[K(x, y)] = 1; });
    }
    const familias = {}; let prontas = false;
    const glob = {
      bloq, tap, janela, sem: negados(spec.sem), gasto: {}, num: {}, limite: spec.limite || 4000, material: spec.materiais?.moveis, cor: CORES[norm((spec.cores || {}).moveis)] || null,
      irmaos(c) { if (!prontas) { prontas = true; for (const k in G.MOBIS) if (k.includes('*')) (familias[k.split('*')[0]] = familias[k.split('*')[0]] || []).push(k); } const m = G.mobi(c); return !m || !c.includes('*') ? [] : (familias[c.split('*')[0]] || []).filter((k) => { const q = G.mobi(k); return q.w === m.w && q.d === m.d && q.senta === m.senta; }); },
      tapaCasa(x, y, top) { for (let k = 1; k <= Math.floor(top - 0.4); k++) if (dentro[K(x - k, y - k)] || plano.ocupado[K(x - k, y - k)]) return true; return false; },
    };
    const semSala = new Set((spec.sem || []).map(norm)), cantos = plano.salas.filter((s) => RECEITAS[s.tipo] && !semSala.has(norm(s.tipo))).map((s) => new Canto(plano, s, { ...spec, tema: s.tema || tema }, rng, glob));
    for (const S of cantos) S.tema = S.sala.tema || tema;
    // pedido que é de um papel da sala vira a peça daquela sala (sofá pedido = o sofá do conjunto)
    const pedidos = (spec.extras || []).filter((e) => e && e.c && G.mobi(e.c)), sobram = new Map();
    for (const e of pedidos) {
      const p = papelDe(e.c, tema), q = norm(e.comodo); sobram.set(e, e.qtd || 1); if (!p || glob.sem.has(p) || GRUPO[p] === 'enfeite') continue;
      const S = cantos.find((s) => q && norm(s.sala.tipo) === q) || (!q && (LUGAR[p] || '').split(' ').map((t) => cantos.find((s) => s.sala.tipo === t)).find(Boolean)); if (S && !S.memo[p] && gira(e.c, 4, SEM_LADO.has(p)) !== null) S.memo[p] = e.c;
    }
    for (const e of spec.extras || []) if (e && !(e.c && G.mobi(e.c))) plano.avisos.push(`não achei no catálogo: ${e.texto}`);
    const faz = (S, g) => { if (S.cheio || !GR[g]) return null; try { return GR[g](S); } catch (er) { if (G.DEPURA) throw er; return null; } };
    for (const S of cantos) { const rc = receita(S); faz(S, rc.p[0]); }
    for (const e of pedidos) { const ja = plano.itens.filter((i) => i.c === e.c && i.conj).length, falta = (e.qtd || 1) - ja, n = falta > 0 ? poeExtra(cantos, { ...e, qtd: falta }, plano) : 0; if (n < falta) plano.avisos.push(`não coube: ${falta - n}x ${e.texto || G.mobi(e.c).n}`); }
    for (const S of cantos) for (const g of receita(S).p.slice(1)) faz(S, g);
    // Preserva arquitetura, pedidos explícitos e receitas principais.
    const fator = ({minimal:0.45,equilibrado:1,detalhado:1.25,ultra:1.6})[spec.perfil] || 1;
    const saldo = Math.max(0,glob.limite-plano.itens.length);
    glob.limite = plano.itens.length + Math.floor(saldo*Math.min(1,fator));
    // Pontos de luz decorativos, usando apenas papéis do catálogo e o colocador existente.
    if(spec.iluminacao){
      const perfil=spec.iluminacao.perfil;
      const medidor=()=>new Map(plano.itens.filter(i=>i.grupo==='luz').reduce((a,i)=>a.set(i.sala,(a.get(i.sala)||0)+1),new Map()));
      const cont=medidor(), metas=[];
      for(const S of cantos){
        const ext=S.sala.externo;
        if(ext?!spec.iluminacao.exterior:!perfil)continue;
        if(glob.sem.has('abajur')&&glob.sem.has('tocha')&&glob.sem.has('poste')&&glob.sem.has('luzMesa'))continue;
        const alvo=Math.min(5,Math.max(1,Math.ceil(S.area/(ext?24:perfil==='intensa'?15:perfil==='cinematografica'?25:40))));
        metas.push({sala:S.sala.id,alvo});
      }
      for(let rodada=0;rodada<5;rodada++)for(const meta of metas){
        const S=cantos.find(s=>s.sala.id===meta.sala);
        if((cont.get(meta.sala)||0)>=meta.alvo||S.cheio||S.cobre().tudo>=0.58)continue;
        const antigo=plano.itens.length;
        const grupos=S.sala.externo?['poste']:['medieval','gotico','magia','pirata'].includes(S.tema)?['tocha','abajur']:['abajur','tocha'];
        for(const g of grupos)if(faz(S,g))break;
        const novos=plano.itens.slice(antigo).filter(i=>i.grupo==='luz').length;
        cont.set(meta.sala,(cont.get(meta.sala)||0)+novos);
      }
      plano.metasIluminacao=metas;
    }
    // complementares em rodadas: uma peça por sala de cada vez, até encher na medida
    let vivos = cantos.map((S) => { const rc = receita(S), cs = rc.c.filter((q) => S.area >= q.min).map((q, i) => ({ ...q, k: i + rng() * 2.2, resta: (q.max || 0) || (q.por ? Math.max(1, Math.round(S.area / q.por)) : 1) })).sort((a, b) => a.k - b.k); return { S, cs, alvo: Math.min(0.78, (rc.alvo[0] + rng() * (rc.alvo[1] - rc.alvo[0])) * fator) }; });
    while (vivos.length) {
      vivos = vivos.filter((v) => {
        const { S, cs, alvo } = v, t = S.cobre(); if (S.cheio || t.tudo >= alvo || t.movel >= alvo || !cs.length) return false;
        const q = cs[0]; if (faz(S, q.g) && --q.resta > 0) { cs.push(cs.shift()); } else cs.shift();
        return true;
      });
    }
    plano.decor = cantos.map((S) => ({ sala: S.sala.id, tipo: S.sala.tipo, ...S.cobre(), grupos: S.feitos.map((f) => f.id) }));
    return plano;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
