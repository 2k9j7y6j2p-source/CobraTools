const G = require('../base.js'); require('../kit.js'); require('../arquitetura.js'); const assert = require('assert');
const K = G.chave, TIP = ['sala', 'cozinha', 'jantar', 'quarto', 'banheiro', 'escritorio', 'biblioteca', 'salaTrono', 'loja', 'closet', 'varanda', 'spa'];
let n = 0, alc = 0, tot = 0, erros = {}, ass = new Set(); const err = (k, d) => { (erros[k] = erros[k] || []).push(d); };
for (const arq of G.ARQUETIPOS) for (let and = 1; and <= 4; and++) for (let s = 0; s < 12; s++) {
  const r = G.sorteio(arq + and + s), temas = Object.keys(G.TEMAS), tema = r.um(temas), com = r.baralha(TIP).slice(0, r.int(1, 9)).map((tipo) => ({ tipo, qtd: r.int(1, 2) }));
  const spec = { tema, tipo: 'casa', tamanho: r.um(['p', 'm', 'g']), andares: and, comodos: com, exterior: { jardim: r.sim(.6), piscina: r.sim(.4), garagem: r.sim(.2), churrasqueira: r.sim(.2) }, cores: {}, telhado: r.um(['detalhado', 'detalhado', 'plano', 'nenhum']), modo: 'aberta', arquetipo: arq };
  const id = [arq, and, s, tema, spec.telhado].join('/'); let p; try { p = G.planta(spec, r); } catch (e) { err('quebrou', id + ' ' + e.stack.split('\n').slice(0, 3).join('|')); continue; }
  n++; ass.add(p.assinatura);
  if (p.W > 64 || p.H > 64) err('tamanho', id);
  for (const i of p.itens) { if (!G.mobi(i.c)) err('mobi', id + i.c); for (const [x, y] of G.celulas(i)) { if (x < 0 || y < 0 || x >= p.W || y >= p.H) err('fora', id + ' ' + i.grupo + ' ' + i.c); else if (p.alt[y][x] < 0) err('vazio', id + ' ' + i.grupo); } if (i.z > 60) err('alto', id); }
  for (const c of com) { const q = p.salas.filter((z) => z.tipo === c.tipo || (z.junto || []).includes(c.tipo)).length; if (q < c.qtd) err('faltou comodo', id + ' ' + c.tipo); }
  for (const z of p.salas) if (z.ret.w < 2 || z.ret.h < 2) err('sala minuscula', id + ' ' + z.tipo + z.ret.w + 'x' + z.ret.h);
  // caminhada: da porta até cada sala
  const alt = {}; for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; x++) if (p.alt[y][x] >= 0) alt[K(x, y)] = p.alt[y][x];
  const bloq = {}; for (const i of p.itens) if (/parede|divisoria|janela/.test(i.grupo)) G.celulas(i).forEach(([x, y]) => { if (i.grupo !== 'janela') bloq[K(x, y)] = 1; });
  for (const i of p.itens) if (i.grupo === 'escada') alt[K(i.x, i.y)] = Math.max(alt[K(i.x, i.y)], i.z + 1);
  const v = { [K(p.porta.x, p.porta.y)]: 1 }, f = [[p.porta.x, p.porta.y]];
  while (f.length) { const [x, y] = f.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = K(x + a, y + b); if (v[k] || alt[k] === undefined || bloq[k] || Math.abs(alt[k] - alt[K(x, y)]) > 1.01) continue; v[k] = 1; f.push([x + a, y + b]); } }
  for (const z of p.salas) { let ok = false; for (let y = z.ret.y; y < z.ret.y + z.ret.h && !ok; y++) for (let x = z.ret.x; x < z.ret.x + z.ret.w; x++) if (v[K(x, y)]) { ok = true; break; } tot++; if (ok) alc++; else err('isolada', id + ' ' + z.tipo + ' andar' + z.andar); }
}
console.log(n, 'plantas', ass.size, 'assinaturas; salas alcançadas', alc + '/' + tot); for (const k in erros) console.log(k, erros[k].length, erros[k].slice(0, 4));
assert(!Object.keys(erros).length, 'há erros');
