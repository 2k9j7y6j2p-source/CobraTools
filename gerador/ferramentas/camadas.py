"""mede a camada (z) do desenho dos pisos do kit: pisos bons ficam com z <= -2000, sempre embaixo dos móveis"""
import sys,json,subprocess,pathlib
P=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(P.parents[1]/'ideias/ferramentas'))
from render import Furni
js="const G=require('%s/base.js');require('%s/kit.js');const o={};for(const t in G.TEMAS){const p=G.TEMAS[t].piso;for(const k in p)for(const c of p[k])(o[c]=o[c]||[]).push(t+'.'+k)}console.log(JSON.stringify(o))"%(P.parent,P.parent)
o=json.loads(subprocess.check_output(['node','-e',js]))
for c,u in sorted(o.items()):
    f=Furni.get(c)
    if not f: print('SEM DESENHO',c,u);continue
    r=2 if 2 in f.dirs else f.dirs[0]; l=[x for x in f.layers(r,0) if not x[6]]
    z=max((x[3] for x in l),default=0); print('ok  ' if z<=-2000 else 'RUIM',int(z),c,f.dim,' '.join(u))
