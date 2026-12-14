"""python3 ferramentas/folha.py saida.jpg a.json b.json … — vários quartos numa imagem só, duas colunas"""
import json,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'ideias/ferramentas'))
from render import render
from PIL import Image,ImageChops
BG=(54,62,70);L=1000;ims=[]
for a in sys.argv[2:]:
    im=render(json.load(open(a)),scale=.75,bg=BG)[0].convert('RGB');bb=ImageChops.difference(im,Image.new('RGB',im.size,BG)).getbbox();im=im.crop(bb);im.thumbnail((L-30,L-30),Image.LANCZOS);ims.append(im)
n=2 if len(ims)>1 else 1;linhas=[ims[i:i+n] for i in range(0,len(ims),n)];H=[max(i.height for i in l)+30 for l in linhas]
o=Image.new('RGB',(L*n,sum(H)),BG);y=0
for l,h in zip(linhas,H):
    for k,i in enumerate(l):o.paste(i,(k*L+(L-i.width)//2,y+(h-i.height)//2))
    y+=h
o.save(sys.argv[1],quality=88)
