/* Obras de cidade: comércio e serviços de rua. Todas usam a mesma função de fachada (fachada) e são prédios FECHADOS
   (paredes inteiras na frente e na lateral direita, porta, janelas, beiral de telha em cada andar, telhado cobrindo tudo, empena preenchida).
   Só o posto e o estacionamento são abertos, como na vida real. */
(function (G) {
  'use strict';
  const E = G.Estudio;
  if (!E || !E.obra) return;
  const COR = ['creme', 'amarelo', 'laranja', 'rosa', 'vermelho', 'marrom', 'verde', 'lima', 'roxo', 'violeta', 'azul', 'azul claro', 'cinza', 'branco'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const corDe = (p, padrao) => (p.cor && (COR.includes(p.cor) || p.cor === 'preto') ? p.cor : padrao);
  // posições das colunas ao longo de um comprimento n (0..n), vãos de ~4 casas
  const vaos = (n) => { const nb = Math.max(1, Math.round(n / 4)), r = []; for (let i = 0; i <= nb; i++) { const v = Math.round((i * n) / nb); if (!r.includes(v)) r.push(v); } return r; };

  /* ---------- fachada comum ----------
     c: {cor, base, andares, h0, hf, telhado (mobi do telhado) | 'laje', tel (beiral), toldos[], col, colTodos, janela, porta,
         cruz:{cor,z,arm,lado}, pinta(ctx), ox, oy, w, rua, calcada:true|false, topo(g) }
     Cobre o retângulo [ox..ox+w) × [oy..oy+d): caixa de blocos + camada de mobis planos na casa à frente da parede (y=db) e à direita (x=wb). */
  function fachada(k, p, c) {
    const ox = c.ox || 0, oy = c.oy || 0, W = c.w || p.w, D = c.d || p.d, rua = c.rua || 0;
    const nf = c.andares, h0 = c.h0 || 4, hf = c.hf || 4, H = h0 + (nf - 1) * hf;
    const db = Math.max(3, c.db != null ? c.db : D - rua - 4), wb = W - 1, cor = c.cor;
    const tel = c.tel || 'br_c25_telhabaixa', janela = c.janela || 'Habblet_MR_06', portaC = c.porta || 'br_c25_portabrasileira';
    const poe = (m, x, y, z, rot, gr) => k.poe(m, ox + x, oy + y, z, rot, gr);
    const zf = (f) => (f === 0 ? 0 : h0 + (f - 1) * hf);
    const cx = Math.round(wb / 2), cy = Math.round(db / 2), cr = c.cruz;
    const naCruz = (eixo, pos, z0, z1) => { if (!cr) return false; const ctr = eixo === 'f' ? cx : cy; if (eixo === 's' && !cr.lado) return false; return Math.abs(pos - ctr) <= cr.arm && z1 > cr.z - cr.arm && z0 < cr.z + cr.arm + 1; };
    // paredes
    const pinta = (i, j, kk) => {
      const front = j === db - 1, side = i === wb - 1;
      if (cr) {
        if (front && kk >= cr.z - cr.arm && kk <= cr.z + cr.arm && ((i === cx && true) || kk === cr.z) && Math.abs(i - cx) <= cr.arm && (i === cx || kk === cr.z)) return cr.cor;
        if (side && cr.lado && kk >= cr.z - cr.arm && kk <= cr.z + cr.arm && Math.abs(j - cy) <= cr.arm && (j === cy || kk === cr.z)) return cr.cor;
      }
      if (c.pinta) { const q = c.pinta({ i, j, kk, front, side, wb, db, H, topo: kk === H - 1 && i < wb - 1 && j < db - 1 }); if (q) return q; }
      if (kk === 0 && c.base) return c.base;
      return null;
    };
    const laje = c.telhado === 'laje';
    k.caixa(cor, ox, oy, 0, wb, db, H, pinta, !laje);
    // colunas (aparentes) nos limites dos vãos, na camada da frente e da lateral
    const fc = vaos(wb), sc = vaos(db), colH = c.colTodos ? H : h0;
    // uma coluna por andar (nunca passa do topo); c.colCanto: só nos cantos da frente
    const pilar = (x, y) => { if (c.colTodos) for (let f = 0; f < nf; f++) k.poe(c.col, ox + x, oy + y, zf(f), G.giro(c.col, 4), 'coluna'); else k.coluna(c.col, ox + x, oy + y, 0, colH); };
    if (c.col) { for (const x of fc) if (!c.colCanto || x === 0 || x === wb) pilar(x, db); for (const y of sc) if (y < db && !c.colCanto) pilar(wb, y); }
    const ehCol = (arr, v) => arr.includes(v);
    // porta no vão central da frente
    let bays = []; for (let i = 0; i + 1 < fc.length; i++) bays.push([fc[i], fc[i + 1]]);
    const mid = bays.reduce((a, b) => (Math.abs((a[0] + a[1]) / 2 - wb / 2) <= Math.abs((b[0] + b[1]) / 2 - wb / 2) ? a : b));
    const porta = c.portaX != null ? c.portaX : Math.floor((mid[0] + mid[1]) / 2);
    if (c.porta !== false) poe(portaC, porta, db, 0, 4, 'porta');
    // janelas
    for (let f = 0; f < nf; f++) {
      const z = zf(f) + 1, zt = zf(f) + h0 - 0.3;
      // uma janela por vão (a esquadria ocupa duas casas na tela): nunca encosta na coluna, na porta nem na quina
      for (const [a, b] of bays) { const x = a + 1; if (b - a < 2 || x > wb - 2 || (f === 0 && c.porta !== false && porta >= a && porta < b) || naCruz('f', x, z, zt) || naCruz('f', x + 1, z, zt)) continue; poe(janela, x, db, z, 4, 'janela'); }
      for (let i = 0; i + 1 < sc.length; i++) { const y = sc[i] + 1; if (sc[i + 1] - sc[i] < 2 || y > db - 3 || naCruz('s', y, z, zt) || naCruz('s', y + 1, z, zt)) continue; poe(janela, wb, y, z, 2, 'janela'); }
    }
    // beiral de telha entre os andares (frente e lateral) e no alto
    for (let f = 1; f <= nf; f++) {
      const z = f < nf ? zf(f) : H; if (f === nf && laje === false) continue;
      for (let x = 0; x <= wb; x++) poe(tel, x, db, z, 4, 'beiral');
      for (let y = 0; y < db; y++) poe(tel, wb, y, z, 2, 'beiral');
    }
    // toldos no térreo, em pares nos vãos
    if (c.toldos && c.toldos.length) { let n = 0; for (const [a, b] of bays) for (let x = a + 1; x + 1 < b; x += 2) poe(c.toldos[n++ % c.toldos.length], x, db, 3, 4, 'toldo'); }
    // telhado de duas águas com empena preenchida
    if (!laje) {
      const ps = 0.5, d = db + 1; k.telhado(c.telhado, ox, oy, H, wb + 1, d, 'duas', ps);
      for (let j = 0; j < d; j++) { const e = Math.min(d - 1 - j, j), n = Math.floor(e * ps + 1e-6); for (let z = 0; z < n; z++) k.poe(k.cor(cor), ox + wb, oy + j, H + z, 0, 'bloco'); }
    }
    // calçada em frente (até 4 fileiras a partir da camada da frente)
    if (c.calcada !== false) k.chao('urban_sidewalk', ox, oy + db, W, 4, 4);
    if (rua) k.chao('hween_c15_road', ox, oy + D - rua, W, rua, 0);
    return { ox, oy, W, D, wb, db, H, porta, fc, sc, h0, hf, nf, y1: db + 1, yk: db + 3, poe };
  }

  // linha de produtos/objetos encostados na parede da frente, deixando livre a porta e a fileira do meio da calçada
  function exibe(k, g, lista, o) {
    o = o || {}; const y = g.db + 1 + (o.y || 0); let i = 0, x = o.ini != null ? o.ini : 1;
    while (x < g.W - 1 && lista.length) {
      const c = lista[i++ % lista.length]; if (!c) { x += 1; continue; }
      const m = G.mobi(c); if (!m) continue; const r = G.giro(c, 4), pg = G.pegada(c, r);
      if (Math.abs(x - g.porta) <= 1 || (x < g.porta && x + pg[0] > g.porta - 1)) { x = g.porta + 2; continue; }
      if (x + pg[0] <= g.W) k.poe(c, g.ox + x, g.oy + y, o.z || 0, r, 'produto');
      x += pg[0] + (o.vao != null ? o.vao : 1);
    }
  }
  // mobiliário de meio-fio (poste, lixeira, banco) na última fileira da calçada
  function meiofio(k, g, itens) {
    const y = g.db + 3; let i = 0; for (let x = 1; x < g.W - 1; x += 5) { const c = itens[i++ % itens.length]; if (c) k.poe(c, g.ox + x, g.oy + y, 0.3, G.giro(c, 4), 'rua'); }
  }
  const nAnd = (p, a, b, pad) => clamp(Math.round(+p.andares || pad), a, b);
  const loja = (tipo, d) => E.obra(tipo, { grupo: 'comercio', tam: [12, 10], min: [8, 8], opcoes: 'andares:1|2, cor', ...d });

  // ---------- comércio de 1–2 andares
  loja('padaria', { nome: 'Padaria', genero: 'a', palavras: /\b(padarias?|confeitarias?|panificadoras?)\b/, faz(k, p) {
    const g = fachada(k, p, { cor: corDe(p, 'amarelo'), base: 'marrom', andares: nAnd(p, 1, 2, 2), telhado: 'cutiezor_roof_recolor_2', toldos: ['bobbassa_swd_redtarpaulin', 'bobbassa_swd_whitetarpaulin'], col: 'Bletween26_36' });
    exibe(k, g, ['cstm_cait_broodmandje', null, 'Hellsinore_Culinaria_03', 'Isa_thegala_boloniver_02', null, 'stark_lost_town_caja', 'Hellsinore_Culinaria_02'], { z: 0 }); meiofio(k, g, ['br_c25_lamppost', 'es_bench', 'isa_lixeira_grande']);
  } });
  loja('farmacia', { nome: 'Farmácia', genero: 'a', palavras: /\b(farmacias?|drogarias?|boticas?)\b/, faz(k, p) {
    const n = nAnd(p, 1, 2, 2);
    const g = fachada(k, p, { cor: corDe(p, 'branco'), base: 'verde', andares: n, telhado: 'nify_toit_vert_chalet', toldos: ['bobbassa_swd_greentarpaulin', 'bobbassa_swd_whitetarpaulin'], col: 'Habblet_haaziq_146', cruz: n > 1 ? { cor: 'verde', z: 6, arm: 2 } : null });
    exibe(k, g, ['br_c25_vasogrande', null, 'habbox_finley_nyc_open', null, 'br_c25_vasogrande'], {}); meiofio(k, g, ['br_c25_lamppost', 'es_bench', 'Habblet_HN_16']);
    if (n === 1) { k.poe('Hellsinore_HospitalModerno_55', g.ox + g.porta + 2, g.oy + g.db + 1, 1.5, 4, 'placa'); }
  } });
  loja('mercado', { nome: 'Mercado', genero: 'o', palavras: /\b(mercados?|mercearias?|supermercados?|quitandas?|hortifruti)\b/, tam: [14, 10], faz(k, p) {
    const g = fachada(k, p, { cor: corDe(p, 'branco'), base: 'verde', andares: nAnd(p, 1, 2, 1), telhado: 'nify_toit_marron_chalet', toldos: ['bobbassa_swd_greentarpaulin', 'bobbassa_swd_whitetarpaulin'], col: 'Habblet_natal26_05', pinta: (q) => (q.front && q.kk === 3 ? 'verde' : null) });
    exibe(k, g, ['br_c25_fruitstore', 'habbox_finley_marchandise', 'ranch_c26_basket_tomatoes', 'ranch_c26_carrotsack', 'stark_lost_town_verduras', 'kasja_a_tpumpkins', 'ranch_c26_tomatosack', 'br_c25_fruitstore'], {});
    k.poe('Habblet_HN_05', g.ox + g.W - 2, g.oy + g.db + 1, 0, 4, 'produto'); k.poe('brouette_yvess', g.ox + 2, g.oy + g.db + 3, 0, 4, 'produto'); meiofio(k, g, ['br_c25_lamppost', 'isa_lixeira_grande']);
  } });
  loja('sorveteria', { nome: 'Sorveteria', genero: 'a', palavras: /\b(sorveterias?|gelaterias?|picoles?|sorvetes?)\b/, faz(k, p) {
    const g = fachada(k, p, { cor: corDe(p, 'rosa'), base: 'branco', andares: nAnd(p, 1, 2, 1), telhado: 'xmas_pink_roof', toldos: ['bobbassa_swd_whitetarpaulin', 'bobbassa_swd_yellowtarpaulin'], col: 'Habblet_natal26_05', pinta: (q) => (q.front && q.kk === 3 ? 'branco' : null) });
    exibe(k, g, ['hblooza_icecream', null, 'bobbassa_swd_plastictable', 'bobbassa_swd_whitechair', null, 'Habblet_HN_17'], {}); exibe(k, g, ['habbox_finley_parasol'], { ini: 3, y: 2, vao: 5 }); meiofio(k, g, ['br_c25_lamppost', 'es_bench']);
  } });
  loja('lanchonete', { nome: 'Lanchonete', genero: 'a', palavras: /\b(lanchonetes?|hamburguerias?|pastelarias?|cachorro quente|cantinas?)\b/, faz(k, p) {
    const g = fachada(k, p, { cor: corDe(p, 'vermelho'), base: 'amarelo', andares: nAnd(p, 1, 2, 1), telhado: 'nify_toit_noir_chalet', toldos: ['bobbassa_swd_yellowtarpaulin', 'bobbassa_swd_redtarpaulin'], col: 'Bletween26_36', pinta: (q) => (q.front && q.kk === 3 ? 'amarelo' : null) });
    exibe(k, g, ['hblooza_hotdog', null, 'bobbassa_swd_plastictable', 'bobbassa_swd_redchair', 'Habblet_HN_05', 'bobbassa_swd_beermenu', 'bobbassa_swd_redstockbeer'], {}); meiofio(k, g, ['br_c25_lamppost', 'Habblet_HN_16', 'es_bench']);
  } });

  // ---------- serviços
  E.obra('hospital', { nome: 'Hospital', genero: 'o', palavras: /\b(hospitais|hospital|pronto socorro|pronto atendimento|upa)\b/, grupo: 'servico', tam: [14, 14], min: [11, 12], opcoes: 'andares:2|3, cor', faz(k, p) {
    const n = nAnd(p, 2, 3, 2);
    const g = fachada(k, p, { cor: corDe(p, 'branco'), base: 'cinza', andares: n, hf: 5, h0: 4, telhado: 'laje', col: 'olympus_c25_pillar', cruz: { cor: 'vermelho', z: 6, arm: 2, lado: true }, rua: 3,
      pinta: (q) => (q.topo ? 'cinza' : q.front && q.kk === 3 ? 'azul claro' : null), toldos: ['bobbassa_swd_whitetarpaulin'] });
    k.poe('br_c25_caixadeagua', g.ox + 2, g.oy + 2, g.H, 4, 'topo'); k.poe('Ld_antena_parabolica_1', g.ox + g.wb - 3, g.oy + 2, g.H, 4, 'topo');
    const rua = p.d - 3, a = 'Hellsinore_HospitalModerno_02'; k.poe(a, g.ox + 3, g.oy + rua + 0, 0.1, G.giro(a, 4), 'carro');
    exibe(k, g, ['br_c25_vasogrande', null, 'es_bench', null, 'Hellsinore_HospitalModerno_28'], {}); meiofio(k, g, ['br_c25_lamppost', 'isa_lixeira_grande']);
  } });
  E.obra('delegacia', { nome: 'Delegacia', genero: 'a', palavras: /\b(delegacias?|policia|batalhao|distrito policial)\b/, grupo: 'servico', tam: [12, 12], min: [9, 10], opcoes: 'andares:1|2, cor', faz(k, p) {
    const g = fachada(k, p, { cor: corDe(p, 'azul'), base: 'cinza', andares: nAnd(p, 1, 2, 2), telhado: 'nify_toit_noir_chalet', toldos: ['bobbassa_swd_whitetarpaulin'], col: 'Habblet_haaziq_146', rua: 2, pinta: (q) => (q.front && q.kk === 3 ? 'branco' : null) });
    const y = p.d - 2; k.poe('Chase_omerta_harleyCarvao', g.ox + 3, g.oy + y, 0.1, 4, 'moto'); k.poe('Chase_omerta_harleyCarvao', g.ox + 6, g.oy + y, 0.1, 4, 'moto'); k.poe('barriere_yvess', g.ox + g.W - 3, g.oy + g.db + 1, 0, 4, 'barreira'); k.poe('bump_tottero', g.ox + g.W - 5, g.oy + y - 0, 0, 0, 'cone');
    exibe(k, g, ['es_bench', null, 'isa_lixeira_grande'], { ini: 1 }); meiofio(k, g, ['br_c25_lamppost', 'Habblet_HN_16']);
  } });
  E.obra('correio', { nome: 'Correio', genero: 'o', palavras: /\b(correios?|agencia dos correios|posto de correio)\b/, grupo: 'servico', tam: [12, 10], min: [8, 8], opcoes: 'andares:1|2, cor', faz(k, p) {
    const g = fachada(k, p, { cor: corDe(p, 'amarelo'), base: 'azul', andares: nAnd(p, 1, 2, 1), telhado: 'nify_toit_bleu_chalet', toldos: ['bobbassa_swd_yellowtarpaulin'], col: 'Habblet_natal26_05', pinta: (q) => (q.front && q.kk === 3 ? 'azul' : null) });
    // caixa de correio de blocos: azul com tampa cinza
    const cxm = g.ox + 2, cym = g.oy + g.db + 1; k.poe(k.cor('azul'), cxm, cym, 0, 0, 'bloco'); k.poe(k.cor('azul'), cxm, cym, 1, 0, 'bloco'); k.poe(k.cor('cinza'), cxm, cym, 2, 0, 'bloco');
    exibe(k, g, [null, null, 'br_c25_bikes', null, 'Habblet_Luandaa_18', 'stark_lost_town_caja', 'habbox_telephone_fabien'], { ini: 4 }); meiofio(k, g, ['br_c25_lamppost', 'es_bench', 'isa_lixeira_grande']);
  } });
  E.obra('agencia', { nome: 'Agência bancária', genero: 'a', palavras: /\b(agencias?|bancos? (?:financeiro|bancario)|agencias? bancarias?|bancarias?|caixas? eletronicos?)\b/, grupo: 'servico', tam: [14, 11], min: [10, 9], opcoes: 'andares:1|2, cor', faz(k, p) {
    const g = fachada(k, p, { cor: corDe(p, 'creme'), base: 'cinza', andares: nAnd(p, 1, 2, 2), telhado: 'nify_toit_marron_chalet', toldos: ['bobbassa_swd_whitetarpaulin'], col: 'olympus_c25_pillar', colTodos: true, pinta: (q) => (q.front && q.kk === 3 ? 'marrom' : null) });
    k.poe('Hellsinore_CasaBergstrom_06', g.ox + 1, g.oy + g.db + 1, 0, 4, 'caixa'); k.poe('Hellsinore_CasaBergstrom_06', g.ox + g.W - 3, g.oy + g.db + 1, 0, 4, 'caixa');
    exibe(k, g, [null, 'br_c25_vasogrande', null, null, 'br_c25_vasogrande'], { ini: 3 }); meiofio(k, g, ['br_c25_lamppost', 'es_bench', 'Habblet_HN_16']);
  } });
  E.obra('apartamentos', { nome: 'Edifício de apartamentos', genero: 'o', palavras: /\b(apartamentos?|edificios? (?:residencia(?:l|is)|de apartamentos?)|condominios?|predios? de apartamentos?|torres? residenciais?)\b/, grupo: 'residencial', tam: [8, 9], min: [6, 8], opcoes: 'andares:3..8, cor', faz(k, p) {
    const n = nAnd(p, 3, 8, 5);
    const g = fachada(k, p, { cor: corDe(p, 'creme'), base: 'cinza', andares: n, telhado: 'laje', col: 'Bletween26_36', colTodos: true, colCanto: true, pinta: (q) => (q.topo ? 'cinza' : null) });
    k.poe('br_c25_caixadeagua', g.ox + 1, g.oy + 1, g.H, 4, 'topo'); k.poe('Ld_antena_parabolica_1', g.ox + g.wb - 2, g.oy + 1, g.H, 4, 'topo');
    exibe(k, g, ['br_c25_arbusto', null, 'br_c25_vasogrande'], { ini: 1 }); meiofio(k, g, ['br_c25_lamppost', 'isa_lixeira_grande']);
  } });

  // ---------- posto de gasolina (aberto: cobertura sobre colunas)
  E.obra('posto', { nome: 'Posto de gasolina', genero: 'o', palavras: /\b(postos? de gasolina|postos? de combustivel|postos?|bombas? de gasolina)\b/, grupo: 'servico', tam: [22, 17], min: [18, 16], opcoes: 'cor', faz(k, p) {
    const W = p.w, D = p.d, corp = corDe(p, 'vermelho');
    // loja de conveniência ao fundo
    const lw = Math.min(12, W - 8), g = fachada(k, p, { w: lw, d: 6, db: 4, cor: 'branco', base: 'cinza', andares: 1, telhado: 'nify_toit_noir_chalet', toldos: ['bobbassa_swd_redtarpaulin', 'bobbassa_swd_whitetarpaulin'], col: 'Habblet_natal26_05', calcada: false, pinta: (q) => (q.front && q.kk === 3 ? corp : null) });
    // pátio de concreto
    k.chao('urban_sidewalk', 0, 5, W, 6, 4); k.chao('hween_c15_road', 0, 11, W, D - 11, 0);
    // cobertura
    const cy0 = 11, cd = 3, cx0 = 3, cw = Math.min(W - 6, 14), zc = 4;
    k.caixa('branco', cx0, cy0, zc, cw, cd, 1, (i, j, kk) => (j === cd - 1 || i === cw - 1 ? corp : null));
    for (const x of [cx0, cx0 + (cw >> 1), cx0 + cw - 1]) for (const y of [cy0, cy0 + cd - 1]) k.coluna('Habblet_haaziq_146', x, y, 0, zc);
    // bombas de blocos
    const pump = (x, y) => { k.poe(k.cor('cinza'), x, y, 0, 0, 'bloco'); k.poe(k.cor(corp), x, y, 1, 0, 'bloco'); k.poe(k.cor('preto'), x, y, 2, 0, 'bloco'); };
    const ilhas = [cx0 + 3, cx0 + cw - 5]; for (const x of ilhas) { pump(x, cy0 + cd - 1); pump(x + 1, cy0 + cd - 1); }
    // carros abastecendo e vaga
    const c1 = 'habblet_sportcar_01', c2 = 'habblet_sportcar_02'; k.poe(c1, ilhas[0] - 1, cy0 + cd, 0.1, G.giro(c1, 2), 'carro'); k.poe(c2, ilhas[1] - 1, cy0 + cd, 0.1, G.giro(c2, 2), 'carro');
    k.poe('W2_Barril_de_oleo', 1, 6, 0.3, 4, 'posto'); k.poe('Habblet_isakwouto_01', lw - 1, 5, 0, 4, 'posto'); k.poe('br_c25_lamppost', W - 2, 6, 0.3, 4, 'rua'); k.poe('habbox_finley_nyc_open', 2, 5, 0, 4, 'placa');
  } });

  // ---------- estacionamento (aberto): pisos de asfalto com faixas, vagas e carros
  E.obra('estacionamento', { nome: 'Estacionamento', genero: 'o', palavras: /\b(estacionamentos?|garagens?|parking)\b/, grupo: 'servico', tam: [20, 14], min: [10, 8], opcoes: 'carros:true|false', faz(k, p) {
    const W = p.w, D = p.d, carros = ['habblet_sportcar_01', 'habblet_sportcar_02', 'hween_c25_retrocar1', 'habblet_sportcar_01', 'habblet_sportcar_02'];
    for (let y = 0; y + 2 <= D; y += 2) for (let x = 0; x + 2 <= W; x += 2) k.poe('sporttrack1*2', x, y, 0, G.giro('sporttrack1*2', 4), 'piso');
    let i = (k.sorte() * 5) | 0;
    // fileiras de vagas de 2 casas (carro de 4 de comprimento ao longo de y), corredor no meio
    for (const y of [0, D - 4]) if (y + 4 <= D) for (let x = 0; x + 2 <= W; x += 2) { if (p.carros === false || k.sorte() < 0.25) continue; const c = carros[i++ % carros.length], r = G.giro(c, 4), pg = G.pegada(c, r); if (c === 'hween_c25_retrocar1' || (pg[0] <= 2 && pg[1] <= 4)) k.poe(c, x, y + (pg[1] < 4 ? 1 : 0), 0.1, r, 'carro'); }
    k.poe('br_c25_lamppost', 0, D >> 1, 0.1, 4, 'rua'); k.poe('br_c25_lamppost', W - 1, D >> 1, 0.1, 4, 'rua');
    k.poe('barriere_yvess', 0, (D >> 1) + 2, 0, 4, 'cancela'); k.poe('bump_tottero', W - 1, 4, 0, 0, 'cone'); k.poe('Habblet_HN_16', W - 1, D - 5, 0, 4, 'rua');
  } });

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
