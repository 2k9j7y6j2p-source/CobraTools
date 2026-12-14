'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mods=['base','kit','arquitetura','decoracao','correcao','texto','motor','previa','editor','interface','estudio','relevo','obras','obras-cidade','obras-lazer','obras-mundo','obras-novas','conversa','estudio-tela'];
const src=mods.map(m=>read('gerador/'+m+'.js'));
const priv=src.map(s=>s.replace(/  if \(typeof module !== 'undefined' && module\.exports\) module\.exports = G;\n/g,'').replace(/\}\)\(globalThis\.GQ = globalThis\.GQ \|\| \{\}\);/g,'})(GQ);')).join('\n;\n');
assert.ok(read('copiador-de-quarto.user.js').includes(priv),'userscript desatualizado');
assert.ok(read('gerador/saida/gerador-de-quartos.html').includes(src.join('\n;\n').replace(/<\/script/gi,'<\\/script')),'HTML desatualizado');
console.log('Módulos sincronizados nas duas distribuições.');
