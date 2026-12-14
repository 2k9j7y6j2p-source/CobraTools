"""Folhas de amostra para conferir com os olhos: cada peça com rótulo, nos giros de frente e de lado.
python3 ferramentas/folhas.py saida.jpg tema:moderno | papel:cama,sofa | neutros | c1 c2 c3…   (--rots 0,2,4,6)
python3 ferramentas/folhas.py saida.jpg estados c1 c2…   → cores e aceso/apagado de cada peça"""
import sys, pathlib
AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI)); sys.path.insert(0, str(AQUI.parents[1] / 'ideias/ferramentas'))
from PIL import Image, ImageDraw, ImageFont
from render import render
import temas as T, kit as K
M = K.medidos()
try: FO = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 13)
except OSError: FO = ImageFont.load_default()

def giro(c, r):
    d = M[c]['dirs']
    return r if r in d else (r + 4) % 8 if (r + 4) % 8 in d else d[0]

def peca(c, r, pilha=1, passo=1, n=1, z=0, st='0'):
    """desenha a peça (n em fila, empilhada) em um chãozinho"""
    m = M[c]; w, d = (m['d'], m['w']) if r % 4 == 2 else (m['w'], m['d'])
    fx = n > 1 and w >= d; fy = n > 1 and not fx and True
    if n > 1 and w == d: fx, fy = r in (0, 4), r in (2, 6)
    W = w * (n if fx else 1) + 2; H = d * (n if fy else 1) + 2
    it = [dict(classname=c, x=1 + (i * w if fx else 0), y=1 + (i * d if fy else 0), z=z + k * passo, rot=r, state=str(st)) for i in range(n) for k in range(pilha)]
    cp = dict(room=dict(heightmap='\r'.join(['0' * W] * H)), floor=it)
    im, _ = render(cp, bg=(70, 80, 90)); bb = Image.eval(im.convert('L'), lambda v: 255 if v else 0)
    # recorte justo
    from PIL import ImageChops
    df = ImageChops.difference(im.convert('RGB'), Image.new('RGB', im.size, (70, 80, 90))).getbbox()
    return im.convert('RGB').crop(df)

def folha(itens, saida, rots=(4, 2), L=1900):
    """itens: (rotulo, classname, opções)"""
    cels = []
    for rot, c, o in itens:
        if c not in M: print('sem medida', c); continue
        ims = []
        for r in (o.get('rots') or [giro(c, r) for r in rots]):
            try: ims.append((r, peca(c, r, o.get('pilha', 1), o.get('passo', 1), o.get('n', 1))))
            except Exception as e: print('erro', c, e)
        if not ims: continue
        w = sum(i.width for _, i in ims) + 6; h = max(i.height for _, i in ims)
        e = min(1, 230 / h, 330 / w)
        cw = max(int(w * e), 170); ch = int(h * e) + 34
        im = Image.new('RGB', (cw + 8, ch), (70, 80, 90)); x = 2
        for r, i in ims:
            j = i.resize((max(1, int(i.width * e)), max(1, int(i.height * e))), Image.LANCZOS); im.paste(j, (x, ch - 2 - j.height)); ImageDraw.Draw(im).text((x, 32), str(r), fill=(255, 220, 90), font=FO); x += j.width + 4
        d = ImageDraw.Draw(im); d.text((2, 0), c[:30], fill='white', font=FO); d.text((2, 15), f"{rot} {M[c]['w']}x{M[c]['d']} {M[c]['top']}", fill=(150, 230, 255), font=FO)
        cels.append(im)
    x = y = h = 0; pos = []
    for c in cels:
        if x + c.width > L: x = 0; y += h + 4; h = 0
        pos.append((c, x, y)); x += c.width + 4; h = max(h, c.height)
    fo = Image.new('RGB', (L, y + h), (40, 46, 54))
    for c, a, b in pos: fo.paste(c, (a, b))
    fo.save(saida, quality=86); print(saida, fo.size, len(cels), 'peças')

def estados(cs, saida, L=1900):
    """todos os estados (cores, aceso/apagado) de cada peça, no giro de frente"""
    lin = []
    for c in cs:
        ims = []
        for e in range(max(1, min(14, M[c]['est'] + 1))):
            i = peca(c, giro(c, 4), st=e); f = min(1, 130 / i.height, 130 / i.width); ims.append(i.resize((int(i.width * f), int(i.height * f)), Image.LANCZOS))
        h = max(i.height for i in ims) + 16; im = Image.new('RGB', (sum(i.width + 3 for i in ims) + 10, h), (40, 46, 54)); x = 0; d = ImageDraw.Draw(im)
        for e, i in enumerate(ims): im.paste(i, (x, 16)); d.text((x, 18), str(e), fill=(255, 220, 90), font=FO); x += i.width + 3
        d.text((0, 0), c, fill='white', font=FO); lin.append(im)
    x = y = h = 0; pos = []
    for c in lin:
        if x and x + c.width > L: x = 0; y += h + 4; h = 0
        pos.append((c, x, y)); x += c.width + 12; h = max(h, c.height)
    fo = Image.new('RGB', (L, y + h), (20, 24, 30))
    for c, a, b in pos: fo.paste(c, (a, b))
    fo.save(saida, quality=88); print(saida, fo.size)

def do_tema(i):
    t = T.TEMAS[i]; o = []
    for p in t['paredes']: o.append(('parede', p['c'], dict(rots=[p['frente'], p['lado']], pilha=p['pilha'], passo=p.get('passo', 1), n=2)))
    for k in ('divisoria', 'guarda', 'janela', 'porta'): o.append((k, t[k]['c'], dict(rots=[t[k]['frente'], t[k]['lado']], n=1 if k in ('janela', 'porta') else 2)))
    o += [('degrau', t['degrau'], {}), ('pilar', t['pilar'], {})] + [('telhado ' + r['cor'], r['c'], dict(n=2)) for r in t['telhado']]
    vis = set()
    for k, v in t['piso'].items():
        for c in v.split():
            if c not in vis: vis.add(c); o.append(('piso ' + k, c, dict(rots=[giro(c, 4)], n=2)))
    for p, v in t['papeis'].items(): o += [(p, c, {}) for c in v.split()]
    return o

if __name__ == '__main__':
    a = sys.argv[1:]; rots = (4, 2)
    if '--rots' in a: i = a.index('--rots'); rots = tuple(map(int, a[i + 1].split(','))); del a[i:i + 2]
    s, it = a[0], []
    if a[1] == 'estados': estados(a[2:], s); sys.exit()
    for x in a[1:]:
        if x.startswith('tema:'): it += do_tema(x[5:])
        elif x.startswith('papel:'):
            for p in x[6:].split(','): it += [(p, c, {}) for c in T.PAPEIS[p].split()]
        elif x == 'neutros': it += [(p, c, {}) for p, v in T.PAPEIS.items() for c in v.split()]
        else: it.append(('', x, {}))
    folha(it, s, rots)
