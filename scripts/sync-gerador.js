'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mods=['base','kit','arquitetura','decoracao','correcao','texto','motor','previa','interface'];
const src=mods.map(m=>read('gerador/'+m+'.js'));
const priv=s=>s.replace(/  if \(typeof module !== 'undefined' && module\.exports\) module\.exports = G;\n/g,'').replace(/\}\)\(globalThis\.GQ = globalThis\.GQ \|\| \{\}\);/g,'})(GQ);');
const html=s=>s.replace(/<\/script/gi,'<\\/script');
function rebuild(file, end, transform){
  const before=read(file), first=src[0].split('\n')[0], last=src.at(-1).split('\n')[0];
  const i=before.indexOf(first), l=before.indexOf(last,i), j=before.indexOf(end,l);
  assert(i>=0&&l>i&&j>l,'Marcadores ausentes: '+file);
  assert(before.indexOf(first,i+1)<0&&before.indexOf(last,l+1)<0,'Marcadores ambíguos: '+file);
  const bundle=src.map(transform).join('\n;\n');
  const after=before.slice(0,i)+bundle.trimEnd()+before.slice(j+end.length);
  assert(after.includes(bundle.trimEnd()));
  return [file,after];
}
const outputs=[
  rebuild('copiador-de-quarto.user.js','})(GQ);',priv),
  rebuild('gerador/saida/gerador-de-quartos.html','})(globalThis.GQ = globalThis.GQ || {});',html)
];
// Keep the game adapter in step with the generator budget; unrelated timers are untouched.
const old="if(raw.floor.length>1500)throw Error('Este projeto ultrapassa 1.500 mobis. Gere uma construção menor.');";
const novo="if(raw.floor.length>4000)throw Error('Este projeto ultrapassa 4.000 mobis. Gere uma construção menor.');";
assert(outputs[0][1].includes(old)||outputs[0][1].includes(novo),'Validador de orçamento ausente');
outputs[0][1]=outputs[0][1].replace(old,novo);
// A interface do Architect independente é a fonte de verdade também para o app integrado.
const architect=read('cobra-architect.user.js');
const uiStart='/* Cobra Architect: compact studio, external AI first */';
const uiEnd='</style>';
const cssStart=architect.indexOf(uiStart), cssEnd=architect.indexOf(uiEnd,cssStart);
assert(cssStart>=0&&cssEnd>cssStart,'Interface compacta ausente na fonte');
const css=architect.slice(cssStart,cssEnd);
function syncArchitectUI(content){
  const old='#roomStop{color:#ffb8ad}</style>';
  const updated='#roomStop{color:#ffb8ad}\n'+uiStart;
  if(content.includes(old)){
    assert.equal(content.split(old).length,2,'Estilo do Architect ambíguo');
    content=content.replace(old,'#roomStop{color:#ffb8ad}\n'+css+'</style>');
  }else{
    const i=content.indexOf(updated);
    assert(i>=0,'Estilo do Architect integrado ausente');
    const start=i+updated.indexOf(uiStart),end=content.indexOf(uiEnd,start);
    assert(end>start,'Fim do estilo ausente');
    content=content.slice(0,start)+css+content.slice(end);
  }
  const start='<details id="external" class="panel">', end='</details>';
  const a=content.indexOf(start),b=content.indexOf(end,a)+end.length;
  assert(a>=0&&b>a&&content.indexOf(start,a+1)<0,'Importador ausente ou ambíguo');
  const ext=content.slice(a,b).replace('Importar projeto salvo','Importar projeto da IA ou arquivo salvo');
  content=content.slice(0,a)+content.slice(b);
  const pos=content.indexOf('<label for="prompt">Descreva seu quarto');
  assert(pos>=0,'Entrada de texto ausente');
  content=content.slice(0,pos)+ext+content.slice(pos);
  return content.replace('<option value="standard">Equilibrado</option>','<option value="standard" selected>Equilibrado</option>').replace('Gerar 4 quartos</button>','Gerar 4 rascunhos locais</button>');
}
outputs[0][1]=syncArchitectUI(outputs[0][1]);
assert.equal(syncArchitectUI(outputs[0][1]),outputs[0][1],'Sincronização de interface não idempotente');
assert.equal(syncArchitectUI(read('architect.html')),read('architect.html'),'Página Architect precisa ser sincronizada');
for(const [file,content] of outputs) fs.writeFileSync(path.join(root,file),content);
console.log('Distribuições reconstruídas.');
