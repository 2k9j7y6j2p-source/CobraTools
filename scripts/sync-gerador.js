'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mods=['base','kit','arquitetura','decoracao','correcao','texto','motor','previa','editor','interface'];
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
for(const [file,content] of outputs) fs.writeFileSync(path.join(root,file),content);
console.log('Distribuições reconstruídas.');
