'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const src = fs.readFileSync('copiador-de-quarto.user.js', 'utf8');
const a = src.indexOf('  const COPIA_NICKS ='), b = src.indexOf('  // Boas-vindas em cima do chat', a);
assert.ok(a > 0 && b > a);
const pode = (nick, dono, protegido = false, visto = true, quarto = {}) => new Function('S', 'sessionIdentitySeen', 'ownsRoom', 'roomProtected', 'roomInfoNow',
  src.slice(a, b) + '\nreturn podeCopiar();')(nick === null ? {} : { me: { id: 1, name: nick } }, visto, () => dono, () => protegido, () => quarto);

test('quarto de outra pessoa: só a conta Maffi. copia', () => {
  assert.equal(pode('Maffi.', false), true);
  assert.equal(pode('MAFFI.', false), true);
  for (const n of ['Maffi', '@Maffi.', 'Maffi..', 'xMaffi.', 'ViniPetter', 'visitante', '']) assert.equal(pode(n, false), false, n);
});
test('quarto protegido pelo dono: nem a Maffi. copia', () => assert.equal(pode('Maffi.', false, true), false));
test('no próprio quarto qualquer conta copia', () => assert.equal(pode('qualquerum', true), true));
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
