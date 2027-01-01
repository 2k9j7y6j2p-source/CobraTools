'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const src = fs.readFileSync('legacy/copiador-de-quarto.user.js', 'utf8');
const a = src.indexOf('  const podeCopiar ='), b = src.indexOf('  // Boas-vindas em cima do chat', a);
assert.ok(a > 0 && b > a);
const pode = (nick, dono, protegido = false, visto = true, quarto = {}) => new Function('S', 'sessionIdentitySeen', 'ownsRoom', 'roomProtected', 'roomInfoNow',
  src.slice(a, b) + '\nreturn podeCopiar();')(nick === null ? {} : { me: { id: 1, name: nick } }, visto, () => dono, () => protegido, () => quarto);

test('todas as contas copiam quarto de outra pessoa sem proteção', () => {
  for (const n of ['Maffi.', 'ViniPetter', 'visitante', 'qualquerum']) assert.equal(pode(n, false), true, n);
});
test('quarto protegido pelo dono: ninguém de fora copia', () => assert.equal(pode('Maffi.', false, true), false));
test('no próprio quarto qualquer conta copia, mesmo protegido', () => assert.equal(pode('qualquerum', true, true), true));
test('sem o nick confirmado pelo hotel ninguém copia', () => {
  assert.equal(pode('Maffi.', false, false, false), false);
  assert.equal(pode(null, false), false);
});
test('todos os caminhos de cópia passam pela conferência', () => {
  assert.match(src, /const saveCurrentRoom = \(\) => \{\n    exigeCopiar\(\);/);
  assert.match(src, /\['json', 'csv', 'text'\]\.includes\(a\) && !podeCopiar\(\)/);
  assert.match(src, /if \(!podeCopiar\(\)\) \{[^\n]+\n    const backup = snapshot\(\);/);
  assert.match(src, /state: S, snapshot: \(\) => \{ exigeCopiar\(\);[^\n]*toText: [^\n]*exigeCopiar\(\);[^\n]*toCSV: [^\n]*exigeCopiar\(\);/);
});

test('painel concentra os geradores e prioriza colar antes dos ajustes', () => {
  const view = src.slice(src.indexOf('<div class="generatorview'), src.indexOf('<div class="buildview'));
  for (const action of ['cnGQOpen', 'cnArchitectOpen', 'cnArchitectClassic']) {
    const attr = 'data-a="' + action + '"';
    assert.ok(view.includes(attr));
    assert.equal(src.split(attr).length, 2);
  }
  const paste = src.slice(src.indexOf('<div class="paste" hidden>'), src.indexOf('<div class="actions flrunning">'));
  assert.match(paste, /data-a="openFile".*data-a="pasteAll".*data-a="place".*Ajustes avançados/s);
});

test('aba Copiar / Colar: dois passos, cada botão explicado e nada de botão que não aparece', () => {
  const paste = src.slice(src.indexOf('<div class="paste" hidden>'), src.indexOf('<div class="actions flrunning">'));
  assert.match(paste, /1 · Copie um quarto.*data-a="saveCopy">Copiar este quarto<.*2 · Monte no seu quarto.*data-a="pasteAll">Colar tudo<\/button><span class="flmode">.*data-a="place">Colar sem comprar<\/button><span>/s);
  for (const a of ['saveCopy', 'openFile', 'useText', 'pasteAll', 'place', 'applyPlan', 'cnAbrirPiso', 'architectCatalog', 'plan', 'buy', 'learnHeight', 'fixHeights', 'cmpCopy', 'removeExtras'])
    assert.equal(paste.split('data-a="' + a + '"').length, 2, a);
  assert.equal(paste.split('<section').length, paste.split('</section>').length);
  assert.equal(paste.split('<details').length, paste.split('</details>').length);
  // quem não pode copiar não vê o botão: o texto precisa dizer o motivo, sem mandar clicar nele
  const i = src.indexOf("querySelector('.flcomo').innerHTML = "), expr = src.slice(src.indexOf('= ', i) + 2, src.indexOf(";\n    ui.root.querySelector('.src')", i));
  const como = (pode, protegido) => new Function('podeCopiar', 'roomProtected', 'return ' + expr)(() => pode, () => protegido);
  assert.match(como(true, false), /clique em <b>Copiar este quarto/);
  assert.match(como(false, true), /protegeu contra cópia/); assert.doesNotMatch(como(false, true), /Copiar este quarto/);
  assert.match(como(false, false), /aparece quando eu reconhecer/);
  assert.doesNotMatch(src, /Copiar quarto atual|Verificar inventário na aba/, 'nenhum texto cita o nome antigo');
});
