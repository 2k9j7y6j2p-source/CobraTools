'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const src = fs.readFileSync('copiador-de-quarto.user.js', 'utf8');

test('não existe mais VIP: toda conta começa e continua com tudo liberado', () => {
  assert.match(src, /S\.bloqueado = false;\n  S\.liberado = true;\n  S\.nivel = 'total';/);
  assert.equal((src.match(/S\.nivel = (?!=)/g) || []).length, 1, 'nada rebaixa o nível');
  assert.equal((src.match(/S\.bloqueado = (?!=)/g) || []).length, 1, 'nada bloqueia a conta');
  assert.equal((src.match(/S\.liberado = (?!=)/g) || []).length, 1, 'nada tira o acesso');
});
test('o script não guarda nem consulta lista de acesso', () => {
  assert.doesNotMatch(src, /vip-users\.json|VIP_LIST_URL|vipRemote|vipFetch|checkTrava|const TRAVA/);
});
test('nenhum texto pede ou oferece VIP', () => {
  assert.doesNotMatch(src, /VIP completo|V\.I\.P|acesso VIP|tag VIP|VERSAO COMPLETA|Acesso negado/);
});
test('lista antiga continua válida para quem ainda não atualizou', () => {
  const data = JSON.parse(fs.readFileSync('vip-users.json', 'utf8'));
  assert.equal(data.version, 1);
  for (const [nick, entry] of Object.entries(data.users)) {
    assert.match(nick, /^[a-z0-9._-]{2,40}$/);
    assert.ok(['vip', 'revogado'].includes(entry.status), nick);
  }
});
