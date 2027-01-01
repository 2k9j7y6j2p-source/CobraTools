const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const config=JSON.parse(fs.readFileSync(path.join(root,'fontes/manifest.json'),'utf8'));
const files=config.content_scripts.flatMap(c=>c.js);
const header=`// ==UserScript==
// @name         Cobra Tool
// @namespace    https://github.com/2k9j7y6j2p-source/kinector/cobratools-integrado
// @version      ${config.version}
// @description  Colagem de Wireds, Floor Max, construção e Anti-AFK para Habblet.
// @match        https://habblet.city/hotel*
// @match        https://*.habblet.city/hotel*
// @match        https://habblet.city/client*
// @match        https://*.habblet.city/client*
// @match        https://habblet.city/play*
// @match        https://*.habblet.city/play*
// @match        https://habblet.city/jogar*
// @match        https://*.habblet.city/jogar*
// @run-at       document-start
// @noframes
// @grant        unsafeWindow
// @sandbox      raw
// @inject-into  page
// @updateURL    none
// ==/UserScript==

// Cobra Tool com utilitários locais. Autoria dos componentes preservada em THIRD-PARTY-NOTICES.md.
// Atribuição e escopo em README.md e THIRD-PARTY-NOTICES.md no pacote-fonte.
`;
let source=header+'\n(function cobraIntegradoTampermonkey(window, document){\nif(window.top!==window)return;\n';
function component(file){
 let code=fs.readFileSync(path.join(root,'fontes',file),'utf8');
 code=code.replace(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\s*/, '');
 return '\n;\n// Componente '+file+'\n'+code+'\n';
}
source+=component(files[0]);
source+='\nfunction iniciarUtilitariosLocais(){\n';
for(const file of files.slice(1))source+=component(file);
source+='\n}\nif(document.body)iniciarUtilitariosLocais();else document.addEventListener("DOMContentLoaded",iniciarUtilitariosLocais,{once:true});\n})(typeof unsafeWindow!=="undefined"?unsafeWindow:window,(typeof unsafeWindow!=="undefined"?unsafeWindow:window).document);\n';
fs.writeFileSync(path.join(root,'Cobra-Tool.user.js'),source);
console.log(JSON.stringify({version:config.version,componentes:files.length,bytes:Buffer.byteLength(source)}));
