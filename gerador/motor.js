/* Motor: junta tudo. Texto -> entendimento -> arquitetura -> decoração -> correção -> cópia pronta para o app. */
(function (G) {
  'use strict';
  const K = G.chave;
  // coloca os mobis pedidos pelo nome no catálogo do jogo
  function resolverExtras(spec, catalogo, rng) {
    const avisos = [];
    for (const e of spec.extras || []) {
      if (e.c) continue;
      const m = G.acharMobi ? G.acharMobi(e.texto, catalogo || [], rng) : null;
      if (!m) { avisos.push('Não achei "' + e.texto + '" entre os mobis do hotel.'); continue; }
      e.c = m.classname || m.c; e.id = m.id; e.nome = m.name || m.n; e.w = m.xdim || m.w || 1; e.d = m.ydim || m.d || 1;
      if (!G.MOBIS[e.c]) G.MOBIS[e.c] = { id: e.id, n: e.nome, w: e.w, d: e.d, z: 1, top: 2, pisa: !!m.canstandon, senta: !!m.cansiton, deita: !!m.canlayon, dirs: [0, 2, 4, 6], cor: 'a0a0a0', est: 1, p: [], novo: true };
    }
    return avisos;
  }
  function titulo(spec) {
    const t = (spec.titulo || '').trim(); if (t) return t;
    const T = G.TEMAS[spec.tema] || { nome: spec.tema }, tp = String((G.TIPOS || {})[spec.tipo] || spec.tipo || 'casa');
    return tp[0].toUpperCase() + tp.slice(1)  + ' · ' + (Array.isArray(spec.temas)&&spec.temas.length>1?spec.temas.map(k=>G.TEMAS[k]?.nome||k).join(' + '):T.nome) + (spec.andares > 1 ? ' · ' + spec.andares + ' andares' : '');
  }
  G.nomeArquetipo = { retangulo: 'casa comprida', L: 'planta em L', abraco: 'andar de cima abraça a frente', degraus: 'terraços em degraus', U: 'planta em U', patio: 'pátio no meio', torres: 'com torres', T: 'corpo central e alas', mezanino: 'mezanino', pavilhoes: 'anexos separados' };

  function montar(spec, semente, op) {
    const rng = G.sorteio(semente), avisos = resolverExtras(spec, op.catalogo, rng);
    const plano = G.planta(spec, rng); plano.avisos = avisos.concat(plano.avisos || []);
    if (G.decorar) G.decorar(plano, spec, rng);
    if (!G.corrigir) return { plano, relatorio: null };
    const r = G.corrigir(plano, spec, { catalogo: op.catalogo, aVenda: op.aVenda });
    r.relatorio.avisos = (r.plano.avisos || plano.avisos || []).concat(r.relatorio.avisos || []);
    return r;
  }
  // Nova semente por pedido, inclusive entre navegadores; semente explícita continua repetível.
  let contadorSemente = 0;
  G.sementeNova = function (texto) {
    const c = globalThis.crypto;
    if (c && typeof c.getRandomValues === 'function') {
      const n = new Uint32Array(1); c.getRandomValues(n); return n[0];
    }
    const tempo = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
    return G.semente([texto || '', Date.now(), tempo, ++contadorSemente].join('|'));
  };
  // um pedido -> um quarto. Monta até 3 vezes e fica com a melhor nota.
  G.gerar = function (texto, op) {
    op = op || {}; const base = op.spec ? JSON.parse(JSON.stringify(op.spec)) : G.interpretar(texto || '', { catalogo: op.catalogo });
    if (op.limite) base.limite = Math.min(Number(base.limite) || 1500, Number(op.limite) || 1500); if (op.arquetipo) base.arquetipo = op.arquetipo;
    // O jogo aceita no máximo 1500 mobis. A nota não pode escolher uma opção que não cabe.
    const limite = Math.max(1, Math.min(1500, Math.floor(Number(base.limite) || 1500))); base.limite = limite;
    const s0 = op.semente == null ? G.sementeNova(texto) : op.semente; let melhor = null, erro = null;
    const normais = Math.max(1,Math.min(8,Math.floor(Number(op.tentativas)||3)));
    const extras = op.tentativas == null ? (base.tamanho === 'p' ? 3 : 6) : 0;
    for (let i = 0; i < normais + extras; i++) {
      if(i >= normais && melhor && melhor.cabe) break;
      const spec = JSON.parse(JSON.stringify(base)), semente = (s0 + i * 7919) >>> 0;
      if(i >= normais){
        // Rebuild at a smaller scale; never trim structural pieces from a completed plan.
        spec.tamanho = base.tamanho === 'g' && i < normais+3 ? 'm' : 'p';
      }
      try {
        const r = montar(spec, semente, op), nota = r.relatorio ? r.relatorio.nota : 50;
        const total = r.plano.itens.length, cabe = total > 0 && total <= limite;
        // Entre opções válidas, preserva a qualidade; entre excedentes, procura a menor.
        const melhorOpcao = !melhor || (cabe !== melhor.cabe ? cabe :
          cabe ? nota > melhor.nota : total < melhor.total || (total === melhor.total && nota > melhor.nota));
        if (melhorOpcao) melhor = { nota, total, cabe, semente, spec, plano: r.plano, relatorio: r.relatorio };
        if (cabe && nota >= 92) break;
      } catch (e) { erro = e; }
    }
    if (!melhor) throw erro || new Error('Não consegui montar esse pedido.');
    const erroLimite = () => Object.assign(new Error('Não foi possível montar uma construção completa dentro do limite de '+limite+' mobis. Reduza o tamanho, os andares ou os cômodos.'),{code:'GQ_LIMITE'});
    if(!melhor.cabe) throw erroLimite();
    const t = op.titulo || titulo(melhor.spec), copia = G.exportar(melhor.plano, t);
    if(!copia || !Array.isArray(copia.floor) || copia.floor.length < 1 || copia.floor.length > limite) throw erroLimite();
    if(melhor.spec.tamanho !== base.tamanho && melhor.relatorio) melhor.relatorio.avisos.push('Escala reduzida para respeitar o limite de mobis.');
    return { titulo: t, texto, semente: melhor.semente, spec: melhor.spec, plano: melhor.plano, relatorio: melhor.relatorio, copia, total: copia.floor.length, arquitetura: G.nomeArquetipo[melhor.plano.arquetipo] || melhor.plano.arquetipo };
  };
  // o mesmo pedido em n arquiteturas diferentes
  G.variantes = function (texto, n, op) {
    op = op || {}; const base = op.spec || G.interpretar(texto || '', { catalogo: op.catalogo }), s = op.semente == null ? G.sementeNova(texto) : op.semente, rng = G.sorteio(s + 77);
    let arq = rng.baralha(G.ARQUETIPOS.filter((a) => (base.andares || 1) > 1 || (a !== 'mezanino' && a !== 'abraco')));
    if (op.arquetipo || base.arquetipo) arq = [op.arquetipo || base.arquetipo];
    const saida = [], vistas = new Set(); let falha = null;
    for (let i = 0; saida.length < n && i < n * 4; i++) {
      let r; try { r = G.gerar(texto, { ...op, spec: base, arquetipo: arq[i % arq.length], semente: s + i * 101 }); }
      catch(e) { if(e.code !== 'GQ_LIMITE') throw e; falha=e; continue; }
      if(vistas.has(r.plano.assinatura)) continue; vistas.add(r.plano.assinatura); saida.push(r);
    }
    if(!saida.length && falha) throw falha;
    return saida;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
