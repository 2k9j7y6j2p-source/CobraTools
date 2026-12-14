/* node testes/correcao.test.js — cada regra com um defeito de propósito, 500 planos estragados, velocidade e casas de verdade */
const G = require('../base.js'), fs = require('fs'), path = require('path'), assert = require('assert');
const tenta = (f) => { try { require(f); return true; } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; return false; } };
const KIT = tenta('../kit.js'); if (!KIT) kitFalso(); tenta('../arquitetura.js'); const DECO = tenta('../decoracao.js'); require('../correcao.js');
const exemplo = require('./plano-exemplo.js'), copiar = (o) => JSON.parse(JSON.stringify(o));
// kit mínimo, só para quando o de verdade não existe
function kitFalso() {
  const M = {}, pap = {}; let id = 1000; const n = { cama: [2, 3, .8, 1.5, 'd'], criado: [1, 1, .9, 1.4], abajur: [1, 1, 1, 1.6], sofa: [3, 1, 1, 1.6, 's'], rack: [3, 1, .8, 1.3], tv: [2, 1, 1, 1.8], mesaCentro: [2, 2, .6, 1.1], estante: [2, 1, 3, 3.5], fogao: [1, 1, 1, 1.6], geladeira: [1, 1, 2, 2.8], pia: [1, 1, 1, 1.6], mesaJantar: [2, 2, .9, 1.4], cadeira: [1, 1, 1, 1.8, 's'], planta: [1, 1, 1, 1.8], tapeteG: [3, 3, .1, .5, 'p'], arvore: [1, 1, 1, 4], arbusto: [1, 1, 1, 1.4], vasoSanitario: [1, 1, 1, 1.6, 's'], poltrona: [1, 1, 1, 1.7, 's'], livros: [1, 1, .3, .8], guardaRoupa: [2, 1, 3, 3.5], estatua: [1, 1, 1, 2.2], carro: [2, 3, 1, 2] };
  for (const p in n) pap[p] = [0, 1, 2].map((k) => { const c = p + '_' + k, q = n[p]; M[c] = { id: id++, n: c, w: q[0], d: q[1], z: q[2], top: q[3], pisa: q[4] === 'p', senta: q[4] === 's', deita: q[4] === 'd', dirs: [0, 2, 4, 6], cor: ['a08060', 'a58a66', '98806a'][k] }; return c; });
  M.parede_x = { id: id++, n: 'parede', w: 1, d: 1, z: 1, top: 4.8, dirs: [0, 2, 4, 6], cor: 'cccccc' }; M.trenó_natal = { id: id++, n: 'Trenó de natal', w: 1, d: 1, z: 1, top: 1.6, dirs: [0, 2, 4, 6], cor: 'ff0000' };
  G.MOBIS = M; G.TEMAS = { moderno: { nome: 'Moderno', parede: { c: 'parede_x', frente: 4, lado: 2, w: 1, pilha: 1 }, papeis: pap }, natal: { nome: 'Natal', papeis: { enfeite: ['trenó_natal'] } } }; G.PAPEIS = {}; G.papel = (t, p) => ((G.TEMAS[t] || { papeis: {} }).papeis[p] || []);
}

const spec = { tema: 'moderno', tipo: 'casa', comodos: [{ tipo: 'sala', qtd: 1 }, { tipo: 'cozinha', qtd: 1 }, { tipo: 'quarto', qtd: 1 }], exterior: { jardim: true }, modo: 'aberta', limite: 1500, extras: [], sem: [] };
const um = (papel, i) => G.papel('moderno', papel)[i || 0];
const alt = (c) => G.mobi(c).z;
// casa boa feita à mão: encostada no fundo/esquerda, sala por sala
function bom() {
  const p = exemplo(); p.itens = []; const add = (c, x, y, z, rot, grupo, sala, conj) => { const it = { c, x, y, z, rot: G.giro(c, rot), st: 0, grupo, sala }; if (conj) it.conj = conj; p.itens.push(it); return it; };
  const par = G.TEMAS.moderno.parede; for (let x = 1; x < 24; x++) { add(par.c, x, 8, 0, par.frente, 'parede'); add(par.c, x, 0, 4, par.frente, 'parede'); }
  const larg = (c, rot) => G.pegada(c, G.giro(c, rot));
  // sala (1,9 11x7): rack com tv no fundo, sofá de costas para a frente
  const rk = um('rack'), tv = um('tv'); add(rk, 4, 9, 0, 4, 'movel', 's0', 'tv#1'); add(tv, 4, 9, alt(rk), 4, 'movel', 's0', 'tv#1');
  const sf = um('sofa'); add(sf, 1, 11, 0, 2, 'movel', 's0', 'sofa#1'); const mc = um('mesaCentro'); add(mc, 3 + (larg(sf, 2)[0] > 1 ? 1 : 0), 12, 0, 4, 'movel', 's0', 'sofa#1'); add(um('planta'), 1, 9, 0, 4, 'planta', 's0');
  // cozinha (13,9 10x7)
  let x = 13; for (const q of ['geladeira', 'pia', 'fogao', 'balcao', 'armarioCozinha']) { const c = um(q); add(c, x, 9, 0, 4, 'movel', 's1', 'fogao#1'); x += larg(c, 4)[0]; }
  // jantar no meio da cozinha não: fica o espaço livre. quarto (1,1 22x7, nível 4)
  const cm = um('cama'), cr = um('criado'), w = larg(cm, 4)[0]; add(cm, 5, 1, 4, 4, 'movel', 's2', 'cama#1'); add(cr, 4, 1, 4, 4, 'movel', 's2', 'cama#1'); add(cr, 5 + w, 1, 4, 4, 'movel', 's2', 'cama#1'); add(um('guardaRoupa'), 14, 1, 4, 4, 'movel', 's2');
  add(um('plantaG') || um('planta', 1), 21, 1, 4, 4, 'planta', 's2'); add(um('arvore'), 3, 19, 0, 0, 'externo', 's3'); add(um('arbusto'), 19, 20, 0, 0, 'externo', 's3'); if (um('fonte')) add(um('fonte'), 5, 20, 0, 0, 'externo', 's3');
  // piso de cima alcançável: escada de 4 degraus subindo para o fundo, na divisa das salas
  for (let i = 0; i < 4; i++) p.alt[12 - i][12] = i + 1; for (let y = 9; y < 15; y++) delete p.ocupado['12,' + y]; delete p.ocupado['12,8']; p.itens = p.itens.filter((i) => !(i.grupo === 'parede' && i.x === 12 && i.y === 8)); p.alt[8][12] = 4; for (let y = 7; y < 15; y++) p.reservado['12,' + y] = true;
  return p;
}
let feitos = 0; const ok = (nome, f) => { try { f(); feitos++; } catch (e) { console.log('FALHOU:', nome, '\n  ', e.message.split('\n').slice(0, 12).join('\n   ')); process.exitCode = 1; } };
const graves = (q) => { const m = G.conferir(q.plano, q._spec || spec, q._op); return Object.keys(m.antes).filter((k) => !/vazia|Vazia|Comodo|Entulhada|salaSemCaminho/.test(k) || k === 'comodoErrado'); };
// injeta o defeito, confere que foi visto, que sumiu e que a 2ª passada não muda nada
function defeito(nome, problema, estraga, confere, sp, op) {
  ok(nome, () => {
    const p = bom(), s = Object.assign({}, spec, sp); const it = estraga(p) || null, antes = copiar(p), q = G.corrigir(p, s, op);
    assert.deepStrictEqual(copiar(p), antes, 'mexeu no plano de entrada'); const r = q.relatorio; assert(r.antes[problema] > 0, 'não detectou ' + problema + ': ' + JSON.stringify(r.antes));
    assert(!r.depois[problema], 'sobrou ' + JSON.stringify(r.depois)); assert(r.ok, 'sobrou grave ' + JSON.stringify(r.depois)); if (confere) confere(q, it, p);
    const b = G.corrigir(q.plano, s, op); assert.deepStrictEqual(b.plano.itens, q.plano.itens, 'não é idempotente'); assert(b.relatorio.trocas.length + b.relatorio.movidos.length + b.relatorio.removidos.length === 0);
    // o resto da casa continua igual: no máximo alguns itens diferentes
    const fica = new Set(q.plano.itens.map((i) => JSON.stringify([i.c, i.x, i.y, i.z]))), some = bom().itens.filter((i) => !fica.has(JSON.stringify([i.c, i.x, i.y, i.z]))).length; assert(some <= (confere && confere.mexe || 6), 'desmanchou ' + some + ' peças boas');
  });
}
const tem = (q, c) => q.plano.itens.some((i) => i.c === c);

ok('plano bom fica intacto', () => { const p = bom(), q = G.corrigir(p, spec), r = q.relatorio; assert.deepStrictEqual(q.plano.itens, p.itens, JSON.stringify([r.antes, r.trocas, r.movidos, r.removidos])); assert.deepStrictEqual(r.antes, {}, JSON.stringify(r.antes) + JSON.stringify(r.avisos)); assert.strictEqual(r.nota, 100); });
const E = (c, x, y, z, rot, grupo, sala, mais) => Object.assign({ c, x, y, z, rot, st: 0, grupo, sala }, mais);
const põe = (...a) => (p) => { const i = E(...a); p.itens.push(i); return i; };
// 1. catálogo
const catal = () => Object.keys(G.MOBIS).map((c) => { const m = G.MOBIS[c]; return { id: m.id, classname: c, name: m.n, xdim: m.w, ydim: m.d }; });
defeito('mobi que não existe', 'numeroInexistente', põe('nao_existe_xyz', 8, 12, 0, 4, 'enfeite', 's0'), (q) => assert(!tem(q, 'nao_existe_xyz')));
defeito('número trocado', 'numeroTrocado', (p) => { p.itens.find((i) => i.sala === 's0').id = 999; }, (q) => assert(q.plano.itens.every((i) => i.id !== 999)));
{ const c = um('sofa'), l = catal(); l.find((i) => i.classname === c).xdim = 9; defeito('medida diferente do hotel', 'medidaErrada', () => {}, (q) => { assert(!tem(q, c)); assert(q.plano.itens.some((i) => G.papel('moderno', 'sofa').includes(i.c)), 'devia trocar por outro sofá'); }, {}, { catalogo: l }); }
{ const c = um('cama'), v = new Set(catal().filter((i) => i.classname !== c).map((i) => i.id)); defeito('fora da venda', 'foraDaVenda', () => {}, (q) => assert(!tem(q, c)), {}, { aVenda: v }); }
ok('wired e mobi técnico', () => { const l = catal().concat([{ id: 5, classname: 'wf_trg_enter_room', name: 'ATIVADOR WIRED', xdim: 1, ydim: 1 }]), p = bom(); p.itens.push(E('wf_trg_enter_room', 8, 13, 0, 0, 'enfeite', 's0')); const q = G.corrigir(p, spec, { catalogo: { roomitemtypes: { furnitype: l } } }); assert(q.relatorio.antes.mobiTecnico === 1 && !tem(q, 'wf_trg_enter_room')); });
// 2. espaço
defeito('fora do quarto', 'foraDoQuarto', põe(um('planta', 1), 40, 12, 0, 4, 'planta', 's0'), (q) => assert(tem(q, um('planta', 1)), 'devia trazer de volta'));
defeito('casa vazia', 'foraDoQuarto', (p) => { p.alt[13][8] = -1; p.itens.push(E(um('planta', 1), 8, 13, 0, 4, 'planta', 's0')); }, null);
defeito('níveis diferentes', 'niveisDiferentes', (p) => { const i = p.itens.find((i) => i.c === um('cama')); i.y = 6; }, (q) => assert(tem(q, um('cama'))));
defeito('colisão', 'colisao', põe(um('poltrona'), 4, 9, 0, 4, 'movel', 's0'), (q) => assert(tem(q, um('poltrona')) && tem(q, um('rack')), 'devia mover'));
defeito('dentro da parede', 'colisao', põe(um('poltrona'), 6, 8, 0, 4, 'movel', 's0'), null);
defeito('flutuando', 'flutuando', põe(um('poltrona'), 8, 12, 2.3, 4, 'movel', 's0'), (q) => assert.strictEqual(q.plano.itens.find((i) => i.c === um('poltrona')).z, 0));
defeito('altura absurda', 'alturaInvalida', põe(um('poltrona'), 8, 12, 99, 4, 'movel', 's0'), (q) => assert.strictEqual(q.plano.itens.find((i) => i.c === um('poltrona')).z, 0));
// 3. circulação
defeito('porta bloqueada', 'portaBloqueada', põe(um('estatua'), 12, 23, 0, 4, 'enfeite', 's3'), null);
defeito('passagem bloqueada', 'passagemBloqueada', põe(um('poltrona'), 11, 15, 0, 4, 'movel', 's0'), null);
defeito('sala fechada', 'salaBloqueada', (p) => { for (let x = 0; x < 24; x++) if (x !== 12) p.itens.push(E(um('estante'), x, 16, 0, 4, 'movel')); delete p.reservado['12,16']; p.itens.push(E(um('estante'), 12, 16, 0, 4, 'movel')); p.itens = p.itens.filter((i) => !(i.c === um('estante') && G.celulas(i).length > 1 && i.x % G.celulas(i).length)); for (let x = 0; x < 24; x++) if (!p.itens.some((i) => G.celulas(i).some(([a, b]) => a === x && b === 16))) p.itens.push(E(um('arbusto'), x, 16, 0, 0, 'externo')); }, Object.assign(() => {}, { mexe: 9 }));
defeito('assento preso', 'assentoPreso', (p) => { const c = um('poltrona'), b = um('estante'); p.ocupado['9,9'] = 0; p.itens.push(E(c, 11, 9, 0, 4, 'movel', 's0'), E(um('geladeira'), 10, 9, 0, 4, 'movel', 's0'), E(um('geladeira'), 11, 10, 0, 4, 'movel', 's0')); for (let y = 9; y < 12; y++) p.ocupado['12,' + y] = true; }, null);
// 4. repetição
defeito('planta repetida', 'repetido', (p) => { for (const [x, y] of [[3, 14], [6, 14], [8, 12], [9, 9], [9, 14]]) p.itens.push(E(um('planta'), x, y, 0, 4, 'planta', 's0')); }, (q) => { const n = q.plano.itens.filter((i) => i.c === um('planta')).length; assert(n <= 3, 'sobraram ' + n); assert(q.relatorio.trocas.length > 0, 'devia trocar alguma'); });
defeito('mesmo mobi duas vezes no lugar', 'duplicado', (p) => { p.itens.push(Object.assign({}, p.itens.find((i) => i.c === um('mesaCentro')))); }, (q) => assert.strictEqual(q.plano.itens.filter((i) => i.c === um('mesaCentro')).length, 1));
defeito('conjuntos iguais sobrepostos', 'duplicado', (p) => { for (const i of p.itens.filter((i) => i.conj === 'cama#1')) p.itens.push(Object.assign({}, i, { y: i.y + 1, conj: 'cama#2' })); }, (q) => assert(!q.plano.itens.some((i) => i.conj === 'cama#2')));
ok('cadeiras em volta da mesa não são repetição', () => { const p = bom(), m = um('mesaJantar'), c = um('cadeira'), [w, d] = G.pegada(m, 0), x = 16, y = 12; p.itens.push(E(m, x, y, 0, 0, 'movel', 's1', { conj: 'mesaJantar#1' })); for (let i = 0; i < w; i++) p.itens.push(E(c, x + i, y - 1, 0, 4, 'movel', 's1', { conj: 'mesaJantar#1' }), E(c, x + i, y + d, 0, 0, 'movel', 's1', { conj: 'mesaJantar#1' })); const r = G.corrigir(p, spec).relatorio; assert(!r.antes.repetido && !r.antes.vizinhosIguais && r.removidos.length === 0, JSON.stringify([r.antes, r.removidos])); });
// 5. compatibilidade
defeito('vaso sanitário na sala', 'comodoErrado', põe(um('vasoSanitario'), 8, 12, 0, 4, 'movel', 's0'), (q) => assert(!tem(q, um('vasoSanitario'))));
defeito('fogão no quarto', 'comodoErrado', põe(um('fogao'), 18, 1, 4, 4, 'movel', 's2'), (q) => assert(!q.plano.itens.some((i) => i.c === um('fogao') && i.sala === 's2')));
defeito('cama na cozinha', 'comodoErrado', põe(um('cama'), 19, 11, 0, 4, 'movel', 's1'), null);
defeito('carro dentro de casa', 'comodoErrado', põe(um('carro'), 8, 11, 0, 4, 'movel', 's0'), (q) => assert(!q.plano.itens.some((i) => i.c === um('carro') && i.sala === 's0')));
defeito('árvore na cozinha', 'comodoErrado', põe(um('arvore', 1), 20, 13, 0, 4, 'planta', 's1', { papel: 'arvore' }), null);
if (KIT) {
  const so = (tema, papel) => G.TEMAS[tema].papeis[papel] && G.TEMAS[tema].papeis[papel].find((c) => !G.PAPEIS[papel].includes(c) && !Object.keys(G.TEMAS).some((t) => t !== tema && Object.values(G.TEMAS[t].papeis).some((l) => l.includes(c))));
  const gt = ['cadeira', 'sofa', 'estante', 'bau', 'trono', 'poltrona', 'estatua'].map((p) => so('gotico', p)).find(Boolean), nt = Object.keys(G.TEMAS.natal.papeis).map((p) => so('natal', p)).find(Boolean);
  if (gt) defeito('gótico no moderno', 'temaErrado', põe(gt, 8, 12, 0, G.mobi(gt).dirs[0], 'movel', 's0'), (q) => assert(!tem(q, gt)));
  if (nt) defeito('natal no moderno', 'temaErrado', põe(nt, 8, 12, 0, G.mobi(nt).dirs[0], 'movel', 's0'), (q) => assert(!tem(q, nt)));
} else defeito('natal no moderno', 'temaErrado', põe('trenó_natal', 8, 12, 0, 4, 'enfeite', 's0'), (q) => assert(!tem(q, 'trenó_natal')));
// 6. visual
defeito('assento virado para a parede', 'assentoParaParede', põe(um('poltrona'), 8, 9, 0, 0, 'movel', 's0'), (q) => assert(tem(q, um('poltrona'))));
defeito('escondido atrás da parede', 'escondido', (p) => { const par = G.TEMAS.moderno.parede; for (let x = 13; x < 23; x++) { p.itens.push(E(par.c, x, 16, 0, 4, 'parede')); p.ocupado[x + ',16'] = true; } p.itens.push(E(um('planta'), 18, 15, 0, 4, 'planta', 's1')); }, null);
ok('sala vazia e cômodo faltando viram aviso', () => { const p = bom(); p.itens = p.itens.filter((i) => i.sala !== 's1'); const r = G.corrigir(p, Object.assign({}, spec, { comodos: spec.comodos.concat({ tipo: 'banheiro', qtd: 1 }) })).relatorio; assert(r.antes.salaVazia === 1 && r.antes.faltaComodo === 1 && r.avisos.length >= 2 && r.complementos[0].sala === 's1' && r.complementos[0].falta.includes('fogao'), JSON.stringify(r)); });
defeito('luz demais', 'luzDemais', (p) => { const L = [...new Set([...G.papel('moderno', 'abajur'), ...G.papel('moderno', 'luzMesa'), um('planta')])]; let k = 0; for (let y = 11; y < 16; y += 2) for (let x = 6; x < 11; x++) p.itens.push(E(L[k++ % L.length], x, y, 0, 4, 'luz', 's0')); }, (q) => assert(q.plano.itens.filter((i) => i.grupo === 'luz').length <= 9));
// 7. limite
defeito('limite de mobis', 'acimaDoLimite', () => {}, Object.assign((q) => { assert(q.plano.itens.length <= 58); assert(tem(q, um('cama')) && tem(q, um('sofa')), 'cortou o principal'); assert.strictEqual(q.plano.itens.filter((i) => i.grupo === 'parede').length, 45, 'cortou estrutura'); }, { mexe: 12 }), { limite: 58 });
// 8. negações
defeito('sem plantas', 'negado', () => {}, (q) => { const l = new Set([...G.papel('moderno', 'planta'), ...G.papel('moderno', 'plantaG'), ...G.papel('moderno', 'arvore'), ...G.papel('moderno', 'arbusto')]); assert(!q.plano.itens.some((i) => l.has(i.c))); }, { sem: ['planta'] });
defeito('sem tv', 'negado', () => {}, (q) => assert(!tem(q, um('tv'))), { sem: ['tv'] });

// ---- 500 planos estragados ----
const GRAVE = ['numeroInexistente', 'numeroTrocado', 'medidaErrada', 'mobiTecnico', 'foraDaVenda', 'foraDoQuarto', 'niveisDiferentes', 'alturaInvalida', 'colisao', 'flutuando', 'duplicado', 'portaBloqueada', 'passagemBloqueada', 'salaBloqueada', 'assentoPreso', 'negado', 'acimaDoLimite'];
function estraga(p, r, forca) {
  const cs = Object.keys(G.MOBIS).sort(), gr = ['movel', 'planta', 'enfeite', 'luz', 'externo', 'tapete'];
  for (let k = 0; k < forca; k++) {
    const i = r.um(p.itens), t = r.int(0, 9); if (!i) break; if (t < 5 && !['movel', 'planta', 'enfeite', 'luz', 'externo', 'tapete'].includes(i.grupo)) { k -= 0.5; continue; }
    if (t === 0) i.x += r.int(-6, 6); else if (t === 1) i.y += r.int(-6, 6); else if (t === 2) i.z += r.int(-3, 9) / 2; else if (t === 3) i.rot = r.int(0, 7); else if (t === 4) i.c = r.um(cs);
    else if (t === 5) p.itens.push(Object.assign({}, i, { x: i.x + r.int(0, 1) })); else if (t === 6) p.itens.push({ c: 'inventado_' + k, x: r.int(0, p.W), y: r.int(0, p.H), z: 0, rot: 0, st: 0, grupo: 'enfeite' });
    else { const s = r.um(p.salas); p.itens.push({ c: r.um(cs), x: s.ret.x + r.int(0, s.ret.w), y: s.ret.y + r.int(0, s.ret.h), z: s.nivel + (r.sim(.2) ? r.int(1, 8) : 0), rot: r.um([0, 2, 4, 6]), st: 0, grupo: r.um(gr), sala: s.id }); }
  }
}
ok('fuzz de 500 planos', () => {
  let removidos = 0, pior = 0, t = 0, rod = 0, notas = 0;
  for (let n = 0; n < 500; n++) {
    const r = G.sorteio('fuzz' + n), p = bom(); estraga(p, r, r.int(5, 120)); const s = Object.assign({}, spec, { sem: r.sim(.2) ? ['planta'] : [], limite: r.sim(.2) ? 70 : 1500 }), t0 = process.hrtime.bigint(), q = G.corrigir(p, s); const ms = Number(process.hrtime.bigint() - t0) / 1e6; t += ms; pior = Math.max(pior, ms); rod = Math.max(rod, q.relatorio.rodadas);
    const d = q.relatorio.depois, g = GRAVE.filter((k) => d[k]); assert(!g.length, 'plano ' + n + ' sobrou ' + JSON.stringify(d)); assert(q.relatorio.ok && q.relatorio.rodadas <= 6); notas += q.relatorio.nota; removidos += q.relatorio.removidos.length;
    const b = G.corrigir(q.plano, s); assert.deepStrictEqual(b.plano.itens, q.plano.itens, 'plano ' + n + ' não é idempotente ' + JSON.stringify([b.relatorio.trocas, b.relatorio.movidos, b.relatorio.removidos]).slice(0, 300)); assert.deepStrictEqual(G.corrigir(p, s).plano.itens, q.plano.itens, 'não é determinístico');
  }
  console.log('fuzz: 500 planos, média ' + (t / 500).toFixed(1) + ' ms, pior ' + pior.toFixed(0) + ' ms, até ' + rod + ' rodadas, nota média ' + (notas / 500).toFixed(1));
});
ok('3.000 mobis em menos de 1 s', () => {
  const r = G.sorteio(5), W = 60, H = 60, p = { W, H, alt: Array.from({ length: H }, () => Array(W).fill(0)), porta: { x: 30, y: 59, dir: 0 }, tema: 'moderno', ocupado: {}, reservado: {}, itens: [], salas: [] }, cs = Object.keys(G.MOBIS).sort();
  for (let i = 0; i < 9; i++) p.salas.push({ id: 's' + i, tipo: ['sala', 'quarto', 'cozinha', 'jardim', 'biblioteca', 'loja', 'jantar', 'salao', 'escritorio'][i], externo: i === 3, nivel: 0, andar: 0, ret: { x: (i % 3) * 20, y: ((i / 3) | 0) * 20, w: 19, h: 19 }, parede: {}, passagens: [] });
  for (let i = 0; i < 1500; i++) p.itens.push({ c: G.TEMAS.moderno.parede.c, x: i % 60, y: ((i / 60) | 0) * 2 % 58, z: 4 + (i % 5), rot: 4, st: 0, grupo: 'telhado' });
  while (p.itens.length < 3000) { const s = r.um(p.salas); p.itens.push({ c: r.um(cs), x: s.ret.x + r.int(0, 18), y: s.ret.y + r.int(0, 18), z: 0, rot: r.um([0, 2, 4, 6]), st: 0, grupo: r.um(['movel', 'planta', 'enfeite']), sala: s.id }); }
  G.corrigir(copiar(p), spec); const t = Date.now(), q = G.corrigir(p, Object.assign({}, spec, { limite: 4000 })), ms = Date.now() - t; console.log('3.000 mobis: ' + ms + ' ms, ' + q.relatorio.rodadas + ' rodadas, sobraram ' + q.plano.itens.length); assert(ms < 1000); assert(q.relatorio.ok, JSON.stringify(q.relatorio.depois));
});

// ---- cópias prontas ----
ok('conferirCopia', () => {
  const j = G.exportar(bom(), 'teste'), l = catal(), r = G.conferirCopia(j, { catalogo: l }); assert(r.ok, JSON.stringify(r.antes)); const k = copiar(j); k.floor[60 % k.floor.length].spriteId = 1; k.floor[50].x = 99; k.floor.push(copiar(k.floor[49])); k.floor[48].classname = 'sumiu';
  const q = G.conferirCopia(JSON.stringify(k), { catalogo: l }); assert(!q.ok && q.antes.foraDoQuarto && q.antes.numeroInexistente && q.antes.duplicado, JSON.stringify(q.antes));
});
// ---- casas de verdade: a decoração boa não pode ser desmanchada ----
if (KIT && G.planta) ok('casas de verdade', () => {
  const fd = path.join(__dirname, '../../FurnitureData-habblet.json'), cat = fs.existsSync(fd) ? JSON.parse(fs.readFileSync(fd)) : null, soma = {}, TIP = ['sala', 'cozinha', 'jantar', 'quarto', 'banheiro', 'escritorio', 'biblioteca', 'salaTrono', 'loja', 'closet', 'varanda', 'spa']; let n = 0, itens = 0, mov = 0, perd = 0, trocado = 0;
  for (const tema of Object.keys(G.TEMAS)) for (let s = 0; s < 6; s++) {
    const r = G.sorteio(tema + s), sp = { tema, tipo: 'casa', tamanho: r.um(['p', 'm', 'g']), andares: r.int(1, 3), comodos: r.baralha(TIP).slice(0, r.int(2, 7)).map((tipo) => ({ tipo, qtd: 1 })), exterior: { jardim: true, piscina: r.sim(.3) }, cores: {}, telhado: r.um(['detalhado', 'plano', 'nenhum']), modo: 'aberta', arquetipo: r.um(G.ARQUETIPOS), limite: 3000, extras: [], sem: [] };
    const p = G.planta(sp, r); if (DECO) G.decorar(p, sp, r); const fixo = (i) => !['movel', 'planta', 'enfeite', 'luz', 'externo', 'tapete'].includes(i.grupo), q = G.corrigir(p, sp, { catalogo: cat, semMobilia: !DECO }), d = q.relatorio; assert(d.ok, tema + s + JSON.stringify(d.depois)); const b = G.corrigir(q.plano, sp, { catalogo: cat, semMobilia: !DECO }); assert.deepStrictEqual(b.plano.itens, q.plano.itens, 'não é idempotente');
    n++; itens += p.itens.filter((i) => !fixo(i)).length; mov += d.movidos.length; trocado += d.trocas.length; perd += d.removidos.length; for (const k in d.antes) soma[k] = (soma[k] || 0) + d.antes[k];
  }
  console.log(n + ' casas (' + (DECO ? 'decoradas' : 'só arquitetura') + '): ' + itens + ' móveis, movidos ' + mov + ', trocados ' + trocado + ', removidos ' + perd, soma); if (DECO) assert(perd < itens * 0.08, 'está desmanchando a decoração');
});
console.log(process.exitCode ? 'COM FALHAS' : 'tudo certo', feitos, 'testes', KIT ? '(kit real)' : '(kit falso)');
