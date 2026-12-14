// node montar.js : junta tudo em saida/gerador-de-quartos.html (uma página só, abre com dois cliques, sem internet)
const fs = require('fs'), path = require('path'), L = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const MOD = ['base', 'kit', 'arquitetura', 'decoracao', 'correcao', 'texto', 'motor', 'previa', 'editor', 'interface', 'estudio', 'relevo', 'obras', 'obras-cidade', 'obras-lazer', 'obras-mundo', 'obras-novas', 'conversa', 'estudio-tela'];
const js = MOD.map((m) => L(m + '.js')).join('\n;\n').replace(/<\/script/gi, '<\\/script');
// catálogo do hotel (opcional): FurnitureData-habblet.json na pasta de cima ou nesta
const cat = ['../FurnitureData-habblet.json', 'FurnitureData-habblet.json'].map((f) => path.join(__dirname, f)).find(fs.existsSync);
const G = require('./interface.js'), texto = cat ? G.compactarCatalogo(JSON.parse(fs.readFileSync(cat, 'utf8'))) : '';
const fim = '\n;const modulosGQ=document.currentScript.textContent.split(";const modulosGQ=")[0];GQ.iniciar(document, { fonte:()=>modulosGQ+";GQ.trabalhar(self);", catalogo: ' + JSON.stringify(texto).replace(/<\//g, '<\\/') + ' });';
fs.mkdirSync(path.join(__dirname, 'saida'), { recursive: true });
const h = L('pagina.modelo.html').replace('/*GQ:SCRIPT*/', () => js + fim);
fs.writeFileSync(path.join(__dirname, 'saida/gerador-de-quartos.html'), h); console.log('saida/gerador-de-quartos.html', (h.length / 1024 | 0) + ' KB');
