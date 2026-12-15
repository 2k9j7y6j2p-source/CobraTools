'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const src = fs.readFileSync('copiador-de-quarto.user.js', 'utf8');
const a = src.indexOf('  const podeCopiar ='), b = src.indexOf('  // Boas-vindas em cima do chat', a);
assert.ok(a > 0 && b > a);
const pode = (nick, protegido, visto = true, quarto = {}) => new Function('S', 'sessionIdentitySeen', 'roomProtected', 'roomInfoNow',
  src.slice(a, b) + '\nreturn podeCopiar();')(nick === null ? {} : { me: { id: 1, name: nick } }, visto, () => protegido, () => quarto);

test('qualquer conta confirmada copia quartos sem proteção', () => {
  for (const nick of ['Maffi.', 'ViniPetter', 'visitante']) {
    assert.equal(pode(nick, false), true);
    assert.equal(pode(nick, true), false);
    assert.equal(pode(nick, false, true, null), false);
  }
});
test('sem o nick confirmado pelo hotel ninguém copia', () => {
  assert.equal(pode('Maffi.', false, false), false);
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
