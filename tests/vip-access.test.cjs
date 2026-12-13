'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const src = fs.readFileSync('copiador-de-quarto.user.js', 'utf8');
const data = JSON.parse(fs.readFileSync('vip-users.json', 'utf8'));
const legacy = src.match(/const TRAVA = (\{[^;]+\});/);
assert.ok(legacy, 'Lista legada TRAVA deve existir');
const old = JSON.parse(legacy[1]);
const exp = '2027-12-13T23:59:59Z';
const oneYear = new Date(exp).getTime();

test('todos os VIPs antigos recebem o mesmo ano de validade', () => {
  const unique = [...new Set(old.nicks.map(x => x.toLowerCase()))];
  assert.equal(unique.length, 18);
  assert.equal(Object.keys(data.users).length, unique.length);
  for (const nick of unique) {
    assert.deepEqual(data.users[nick], { status: 'vip', expires: exp });
  }
});
test('acesso exclusivo Wired não recebe VIP por engano', () => {
  for (const nick of old.wired) {
    assert.equal(data.users[nick.replace(/^@/, '').toLowerCase()], undefined);
  }
});
test('expiração tem 1 ano a partir da migração', () => {
  assert.ok(oneYear > new Date('2027-12-12T00:00:00Z').getTime());
  assert.ok(oneYear < new Date('2027-12-14T00:00:00Z').getTime());
  assert.match(src, /Date\.now\(\) <= Date\.parse\('2027-12-13T23:59:59Z'\)/);
  assert.match(src, /remoteOverride \? vipRemoteActive\(remoteEntry\)/);
});
test('revogação na lista online prevalece sobre a lista antiga', () => {
  assert.match(src, /const remoteOverride = remoteEntry != null;/);
  assert.match(src, /remoteOverride \? vipRemoteActive\(remoteEntry\)/);
});
