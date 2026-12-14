"""python3 ferramentas/ver.py copia.json saida.jpg [largura] — desenha a cópia como no jogo"""
import json,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'ideias/ferramentas'))
from render import render
c=json.load(open(sys.argv[1]));im,_=render(c,scale=.75,bg=(54,62,70),sobre_tampo=False)
im=im.convert('RGB');L=int(sys.argv[3]) if len(sys.argv)>3 else 1800
im.thumbnail((L,L));im.save(sys.argv[2],quality=88);print(sys.argv[2],im.size,len(c['floor']),'mobis')
