'use strict';
// O Tampermonkey identifica a instalação anterior pelo nome e pelo namespace.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const oldFile = 'copiador-de-quarto.user.js';
const newFile = 'Cobra-Tool.user.js';
const oldURL = 'https://2k9j7y6j2p-source.github.io/CobraTools/' + oldFile;
function compatible(source) {
  return source.replace(/^\/\/ @name +.*$/m, '// @name         Assistente de Construção')
    .replace(/^\/\/ @namespace +.*$/m, '// @namespace    copiador-de-quarto')
    .replace(/^\/\/ @updateURL +none$/m, '// @updateURL    '+oldURL+'\n// @downloadURL  '+oldURL);
}
module.exports = compatible;
if (require.main === module) {
  require('../cobra-tool/gerar.cjs');
  const current = read('cobra-tool/' + newFile);
  for (const [file, text] of [[newFile, current], [oldFile, compatible(current)]]) {
    if (process.argv.includes('--check')) require('node:assert/strict').ok(read(file)===text, 'Distribuição desatualizada em ' + file);
    else fs.writeFileSync(path.join(root, file), text);
  }
}
