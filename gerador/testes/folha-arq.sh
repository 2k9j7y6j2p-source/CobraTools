#!/bin/zsh
# folha-arq.sh "arq tema andares semente modo" ... -> saida/arq-folha.jpg
cd "$(dirname $0)/.."; l=()
i=0; for a in "$@"; do set -- ${=a}; node testes/ver-arq.js $1 $2 $3 ${4:-1} $5 && python3 ferramentas/ver.py saida/arq-$1.json saida/arqf-$i.jpg 1100 >/dev/null; i=$((i+1)); done
python3 - $i <<'P'
import sys;from PIL import Image
n=int(sys.argv[1]);S=Image.new('RGB',(2200,850*((n+1)//2)),(54,62,70))
for i in range(n): m=Image.open(f'saida/arqf-{i}.jpg');m.thumbnail((1100,850));S.paste(m,((i%2)*1100,(i//2)*850))
S.save('saida/arq-folha.jpg',quality=85)
P
