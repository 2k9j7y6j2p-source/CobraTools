"""Mede os poucos desenhos novos (mesma conta de medir.py) e grava medidos-extra.json. python3 ferramentas/medir_extra.py c1 c2…"""
import json, pathlib, sys, time
AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parents[1] / 'ideias/ferramentas'))
from PIL import Image
from render import Furni, NITRO, baixar
fd = json.load(open(AQUI.parents[1] / 'FurnitureData-habblet.json'))['roomitemtypes']['furnitype']
ids = {}
for f in fd: ids.setdefault(f['classname'], []).append(f)
S = AQUI / 'medidos-extra.json'; out = json.load(open(S)) if S.exists() else {}
for b in sys.argv[1:]:
    if not (NITRO / b / (b + '.json')).exists():
        try: baixar(b)
        except Exception as e: print('falhou', b, e); continue
        time.sleep(.4)
    for c in [c for c in ids if c.split('*')[0] == b]:
        r = ids[c][0]; f = Furni(c); R = G = B = A = 0; top = 0
        for im, ox, oy, z, ink, al, sh in f.layers(4 if 4 in f.dirs else f.dirs[0], '0'):
            if sh or ink == 'ADD': continue
            n = im.width * im.height
            for p in im.convert('RGBA').resize((8, 8), Image.BOX).getdata(): R += p[0] * p[3] * n; G += p[1] * p[3] * n; B += p[2] * p[3] * n; A += p[3] * n
            top = max(top, -oy)
        out[c] = dict(n=r['name'], id=r['id'], w=r['xdim'], d=r['ydim'], z=round(float(f.dim[2] or 0), 2), pisa=bool(r['canstandon']), senta=bool(r['cansiton']), dirs=f.dirs, est=len(f.vis.get('animations') or {}),
                      cor='%02x%02x%02x' % (int(R / A), int(G / A), int(B / A)) if A else '', top=round(top / 32, 1), gem=len(ids[c]))
        print(c, out[c]['n'], out[c]['w'], out[c]['d'], out[c]['top'], out[c]['dirs'], out[c]['gem'])
json.dump(out, open(S, 'w'), ensure_ascii=False)
