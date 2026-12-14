"""python3 ferramentas/kit.py — junta medidos.json + temas.py e grava kit.js (G.MOBIS, G.TEMAS, G.PAPEIS, G.papel)"""
import json, pathlib, re, sys
AQUI = pathlib.Path(__file__).resolve().parent; RAIZ = AQUI.parent
sys.path.insert(0, str(AQUI))
import temas as T

BAN = re.compile(r'^(rare_|nft_|CFC?_|wf_|roombg|habbo25|bonusrare|fireworks_|shadow|square_shadow|sombra|parede_sombra|mini_parede_sombra|bc_round)|Bdayfs|_ltd|_teleport|_tele$|teleblock|invisible|stackmagic|tele\b', re.I)
BAN_N = re.compile(r'LTD|\bNFT\b|teleporte|Sombra|Cofre|\bFundo\b|não negociável', re.I)

def proibido(c, v=None):
    return c in T.PROIBIDOS or bool(BAN.search(c)) or bool(v and (v['gem'] != 1 or v['top'] > 12 or BAN_N.search(v['n'])))

def medidos():
    m = json.load(open(AQUI / 'medidos.json'))
    ex = AQUI / 'medidos-extra.json'
    if ex.exists(): m.update(json.load(open(ex)))
    return m

def montar():
    M = medidos(); fd = json.load(open(RAIZ.parent / 'FurnitureData-habblet.json'))['roomitemtypes']['furnitype']
    deita = {f['classname'] for f in fd if f.get('canlayon')}
    papeis = {k: v.split() for k, v in T.PAPEIS.items()}; erros = []; usa = {}
    def ver(c, onde, p=None):
        if c not in M: erros.append(f'{onde}: {c} não medido'); return False
        if proibido(c, M[c]): erros.append(f'{onde}: {c} proibido'); return False
        if p: usa.setdefault(c, []); p in usa[c] or usa[c].append(p)
        return True
    temas = {}
    for p, l in papeis.items(): papeis[p] = [c for c in l if ver(c, 'PAPEIS.' + p, p)]
    for i, t in T.TEMAS.items():
        ps = [p for p in t['paredes'] if ver(p['c'], i + '.parede', 'parede')]
        ver(t['divisoria']['c'], i + '.divisoria', 'divisoria'); ver(t['guarda']['c'], i + '.guarda', 'guarda')
        ver(t['degrau'], i + '.degrau', 'degrau'); ver(t['pilar'], i + '.pilar', 'pilar')
        for k in ('janela', 'porta'): ver(t[k]['c'], i + '.' + k, k)
        piso = {k: [c for c in v.split() if ver(c, f'{i}.piso.{k}', 'piso')] for k, v in t['piso'].items()}
        tel = [r for r in t['telhado'] if ver(r['c'], i + '.telhado', 'telhado')]
        if t.get('torre'): ver(t['torre']['c'], i + '.torre', 'torre')
        pp = {}
        for p, v in t['papeis'].items():
            if p not in papeis: erros.append(f'{i}: papel {p} não existe')
            l = [c for c in v.split() if ver(c, f'{i}.{p}', p)]
            if l: pp[p] = l
        temas[i] = dict(nome=t['nome'], sinonimos=[s.replace('-', ' ') for s in t['sinonimos'].split()], parede=ps[0], paredesAlt=ps[1:], divisoria=t['divisoria'], piso=piso, telhado=tel, torre=t.get('torre'),
                        janela=t['janela'], porta=t['porta'], guarda=t['guarda'], degrau=dict(c=t['degrau'], z=1), pilar=dict(c=t['pilar']), papeis=pp, evita=t.get('evita', '').split())
    mob = {}
    for c, v in M.items():
        if proibido(c, v): continue
        # compacto: [id, nome, w, d, z, top, marcas (1 pisa, 2 senta, 4 deita), giros, cor, estados, papéis]
        b = (1 if v['pisa'] else 0) | (2 if v['senta'] else 0) | (4 if c in deita else 0)
        l = [v['id'], v['n'], v['w'], v['d'], v['z'], v['top'], b, ''.join(map(str, v['dirs'])), v['cor'], v['est']]
        if c in usa: l.append(usa[c])
        mob[c] = l
    return mob, temas, papeis, erros

def gravar():
    mob, temas, papeis, erros = montar()
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    js = ("/* Gerado por ferramentas/kit.py a partir de medidos.json e temas.py: não editar à mão. */\n(function (G) {\n  'use strict';\n"
      "  // [id, nome, w, d, z, top, marcas (1 pisa, 2 senta, 4 deita), giros, cor, estados, papéis]\n  const M = " + J(mob).replace('],"', '],\n"') + ";\n"
      "  G.MOBIS = {};\n  for (const c in M) { const m = M[c]; G.MOBIS[c] = { id: m[0], n: m[1], w: m[2], d: m[3], z: m[4], top: m[5], pisa: !!(m[6] & 1), senta: !!(m[6] & 2), deita: !!(m[6] & 4), dirs: m[7].split('').map(Number), cor: m[8], est: m[9], p: m[10] || [] }; }\n"
      "  G.TEMAS = " + json.dumps(temas, ensure_ascii=False, indent=1) + ";\n  G.PAPEIS = " + json.dumps(papeis, ensure_ascii=False, indent=1) + ";\n"
      "  // opções de um papel: as do tema primeiro, depois as neutras, sem repetir\n"
      "  G.papel = function (tema, papel) { const t = typeof tema === 'string' ? G.TEMAS[tema] : tema; return [...new Set([...((t && t.papeis && t.papeis[papel]) || []), ...((t && t.evita || []).includes(papel) ? [] : G.PAPEIS[papel] || [])])]; };\n"
      "  if (typeof module !== 'undefined' && module.exports) module.exports = G;\n})(globalThis.GQ = globalThis.GQ || {});\n")
    (RAIZ / 'kit.js').write_text(js)
    print(len(mob), 'mobis,', len(temas), 'temas,', len(papeis), 'papéis,', len(js.encode()) // 1024, 'KB')
    for e in erros: print('!', e)

if __name__ == '__main__': gravar()
