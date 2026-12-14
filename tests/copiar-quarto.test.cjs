'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const src = fs.readFileSync('copiador-de-quarto.user.js', 'utf8');
const a = src.indexOf('  const COPIA_NICKS ='), b = src.indexOf('  // Boas-vindas em cima do chat', a);
assert.ok(a > 0 && b > a);
const pode = (nick, dono, visto = true) => new Function('S', 'sessionIdentitySeen', 'ownsRoom', 'roomInfoNow',
  src.slice(a, b) + '\nreturn podeCopiar();')(nick === null ? {} : { me: { id: 1, name: nick } }, visto, () => dono, () => ({}));

test('quarto de outra pessoa: só a conta Maffi. copia', () => {
  assert.equal(pode('Maffi.', false), true);
  assert.equal(pode('MAFFI.', false), true);
  for (const n of ['Maffi', '@Maffi.', 'Maffi..', 'xMaffi.', 'cobra', 'martinha', '']) assert.equal(pode(n, false), false, n);
});
test('no próprio quarto qualquer conta copia', () => assert.equal(pode('qualquerum', true), true));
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
