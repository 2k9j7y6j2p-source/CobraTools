'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mods=['base','kit','arquitetura','decoracao','correcao','texto','motor','previa','interface','estudio','relevo','obras','obras-cidade','obras-lazer','obras-mundo','obras-novas','obras-lenda','obras-dia','obras-dia2','obras-dia3','obras-dia4','obras-dia5','conversa','estudio-tela'];
const src=mods.map(m=>read('gerador/'+m+'.js'));
const priv=s=>s.replace(/  if \(typeof module !== 'undefined' && module\.exports\) module\.exports = G;\n/g,'').replace(/\}\)\(globalThis\.GQ = globalThis\.GQ \|\| \{\}\);/g,'})(GQ);');
const html=s=>s.replace(/<\/script/gi,'<\\/script');
function rebuild(file, end, transform){
  const before=read(file), first=src[0].split('\n')[0], last=src.map(s=>s.split('\n')[0]).filter(l=>before.includes(l)).at(-1); // um módulo novo ainda não está na distribuição
  const i=before.indexOf(first), l=before.indexOf(last,i), j=before.indexOf(end,l);
  assert(i>=0&&l>i&&j>l,'Marcadores ausentes: '+file);
  assert(before.indexOf(first,i+1)<0&&before.indexOf(last,l+1)<0,'Marcadores ambíguos: '+file);
  const bundle=src.map(transform).join('\n;\n');
  const after=before.slice(0,i)+bundle.trimEnd()+before.slice(j+end.length);
  assert(after.includes(bundle.trimEnd()));
  return [file,after];
}
const outputs=[
  rebuild('legacy/copiador-de-quarto.user.js','})(GQ);',priv),
  rebuild('gerador/saida/gerador-de-quartos.html','})(globalThis.GQ = globalThis.GQ || {});',html)
];
// Keep the game adapter in step with the generator budget; unrelated timers are untouched.
assert(outputs[0][1].includes("if(raw.floor.length>12000)throw Error("),'Limite técnico de importação ausente');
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
// Export the actual loaded floor catalog as a separate attachment for external AI.
function syncExternalAI(content){
  function replaceOnce(old,next){
    if(content.includes(next))return;
    assert.equal(content.split(old).length,2,'Marcador IA ausente ou ambíguo: '+old.slice(0,80));
    content=content.replace(old,()=>next);
  }
  replaceOnce('function externalPrompt(description,real=false){',
    'function exportAICatalog(){return {version:1,source:"cobra-architect",items:[...REAL.values()].filter(m=>m.tags).map(m=>({type:m.type,id:m.id,classname:m.tags,name:m.name,width:m.def[1],depth:m.def[2],height:m.knownHeight?m.def[3]:null,walkable:m.walk,color:m.def[4]})).sort((a,b)=>a.id-b.id)};}\nfunction externalPrompt(description,real=false){');
  replaceOnce('<textarea id="aiJson"', '<button id="aiCatalogExport">Baixar catálogo completo para IA</button><button id="aiPromptExport">Baixar instruções para ChatGPT</button><textarea id="aiJson"');
  replaceOnce("$('aiImport').onclick=()=>importExternal($('aiJson').value);",
    "$('aiCatalogExport').onclick=()=>{try{const data=exportAICatalog();if(!data.items.length)throw Error('Leia o catálogo real do Habblet primeiro.');download('cobra-catalogo-ia.json',JSON.stringify(data),'application/json');status(data.items.length+' mobis reais exportados. Anexe o arquivo ao ChatGPT.');}catch(e){status(e.message);}};\n$('aiPromptExport').onclick=()=>{try{const data=exportAICatalog();if(!data.items.length)throw Error('Leia o catálogo real do Habblet primeiro.');const prompt=externalPrompt($('prompt').value,true).split('CATÁLOGO (tipo')[0]+'Use também o arquivo cobra-catalogo-ia.json anexado: ele contém o catálogo completo. Use apenas referências type presentes nesse arquivo, nunca invente IDs. Altura null significa desconhecida. Use somente a quantidade necessária, sem preencher espaços com decoração repetitiva. O formato atual aceita até 4095 itens e não permite sobreposição. Retorne um JSON válido.';download('cobra-instrucoes-ia.txt',prompt,'text/plain;charset=utf-8');status('Instruções exportadas. Anexe também o catálogo completo ao ChatGPT.');}catch(e){status(e.message);}};\n$('aiImport').onclick=()=>importExternal($('aiJson').value);");
  return content;
}
for(const file of ['cobra-architect.user.js','architect.html']){
  const content=syncExternalAI(read(file));
  assert.equal(syncExternalAI(content),content,'Sincronização IA não idempotente: '+file);
  outputs.push([file,content]);
}
outputs[0][1]=syncExternalAI(outputs[0][1]);
assert.equal(syncExternalAI(outputs[0][1]),outputs[0][1],'Sincronização IA integrada não idempotente');
// Recover the existing menu when the game replaces its DOM or enters fullscreen.
function syncGameMenu(content){
  function once(old,next){
    if(content.includes(next))return;
    assert.equal(content.split(old).length,2,'Marcador de recuperação do menu ausente ou ambíguo');
    content=content.replace(old,()=>next);
  }
  once('  function mountUI() {\n    if (ui || mounting || typeof document === \'undefined\') return;', 
    '  function cobraRestoreMenuHost() {\n    if (!ui || S.bloqueado || typeof document === "undefined") return false;\n    const full = document.fullscreenElement;\n    const parent = full && !/^(CANVAS|VIDEO|IFRAME|IMG)$/i.test(full.tagName) ? full : document.documentElement;\n    if (!parent || !parent.isConnected) return false;\n    if (ui.host.parentNode !== parent) parent.appendChild(ui.host);\n    ui.host.style.display = S.liberado ? "" : "none";\n    return true;\n  }\n  function mountUI() {\n    if (ui) { cobraRestoreMenuHost(); return; }\n    if (mounting || typeof document === \'undefined\') return;');
  once('    try { cobraIntro(); } catch (_) { ui.host.dataset.cobraIntro=\'landed\'; entryIntroReady=true; }',
    '    cobraRestoreMenuHost();\n    try { cobraIntro(); } catch (_) { ui.host.dataset.cobraIntro=\'landed\'; entryIntroReady=true; }');
  once("    else setTimeout(mountUI, 0);\n  }\n\n  // Wired",
    "    else setTimeout(mountUI, 0);\n    document.addEventListener('fullscreenchange', () => { mountUI(); scheduleRender(); });\n    W.addEventListener('pageshow', () => { mountUI(); scheduleRender(); });\n    document.addEventListener('visibilitychange', () => { if (!document.hidden) { mountUI(); scheduleRender(); } });\n  }\n\n  // Wired");
  return content;
}
outputs[0][1]=syncGameMenu(outputs[0][1]);
assert.equal(syncGameMenu(outputs[0][1]),outputs[0][1],'Recuperação do menu não idempotente');
// A mesma tela do app entra no userscript e na página independentes; o editor antigo continua acessível por dentro dela.
const studioStart='/* COBRA ESTUDIO:INICIO */',studioEnd='/* COBRA ESTUDIO:FIM */';
function syncStudio(content,page){
  const i=content.indexOf(studioStart);
  if(i>=0){const j=content.indexOf(studioEnd,i);assert(j>i,'Fim do estúdio ausente');content=content.slice(0,i).trimEnd()+'\n'+content.slice(j+studioEnd.length).replace(/^\n/,'');}
  const anchor="})(typeof globalThis!=='undefined'?globalThis:this);",at=content.lastIndexOf(anchor);
  assert(at>=0,'Fim do Architect ausente');
  const opener=read('scripts/estudio-abrir.js').trim();
  const block=studioStart+'\n(function(){\'use strict\';if(typeof document===\'undefined\')return;\nconst GQ={};\n'+src.map(page?s=>html(priv(s)):priv).join('\n;\n').trimEnd()+'\n'+opener+'\n})();\n'+studioEnd;
  return content.slice(0,at+anchor.length)+'\n'+block+'\n'+content.slice(at+anchor.length).replace(/^\n+/,'');
}
for(const o of outputs.filter(o=>['cobra-architect.user.js','architect.html'].includes(o[0]))){
  o[1]=syncStudio(o[1],o[0].endsWith('.html'));
  assert.equal(syncStudio(o[1],o[0].endsWith('.html')),o[1],'Estúdio não idempotente: '+o[0]);
}
for(const [file,content] of outputs) fs.writeFileSync(path.join(root,file),content);
console.log('Distribuições reconstruídas.');
