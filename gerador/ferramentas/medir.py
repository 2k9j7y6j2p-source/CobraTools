import json,pathlib,pickle,sys
from PIL import Image
sys.path.insert(0,'ferramentas')
from render import Furni
N=pathlib.Path('ferramentas/nitro');fd=pickle.load(open('palco/fd.pkl','rb'))
ids={}
for r in fd: ids.setdefault(r[1],[]).append(r)
out={}
for r in fd:
    b=r[1].split('*')[0]
    if not (N/b/(b+'.json')).exists(): continue
    if r[1] in out: continue
    try: f=Furni(r[1])
    except Exception: continue
    d=f.vis.get('directions') or {}
    lay=f.layers(4 if 4 in f.dirs else f.dirs[0],'0')
    R=G=B=A=0;top=0
    for im,ox,oy,z,ink,al,sh in lay:
        if sh or ink=='ADD': continue
        s=im.convert('RGBA').resize((8,8),Image.BOX)
        for p in s.getdata():
            R+=p[0]*p[3]*im.width*im.height;G+=p[1]*p[3]*im.width*im.height;B+=p[2]*p[3]*im.width*im.height;A+=p[3]*im.width*im.height
        top=max(top,-oy)
    cor='%02x%02x%02x'%(int(R/A),int(G/A),int(B/A)) if A else ''
    out[r[1]]=dict(n=r[0],id=r[4],w=r[2],d=r[3],z=round(float(f.dim[2] or 0),2),pisa=bool(r[5]),senta=bool(r[6]),dirs=f.dirs,est=len(f.vis.get('animations') or {}),cor=cor,top=round(top/32,1),gem=len(ids[r[1]]))
json.dump(out,open('/private/tmp/claude-502/s/334509619267/scratchpad/ger/medidos.json','w'),ensure_ascii=False)
print(len(out))
