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

test('lista VIP tem formato válido e admite concessões, renovações e revogações', () => {
  assert.equal(data.version, 1);
  assert.ok(data.users && typeof data.users === 'object' && !Array.isArray(data.users));
  for (const [nick, entry] of Object.entries(data.users)) {
    assert.match(nick, /^[a-z0-9._-]{2,40}$/);
    assert.ok(entry && ['vip','revogado'].includes(entry.status), nick);
    assert.ok(entry.expires === null || (typeof entry.expires === 'string' && Number.isFinite(Date.parse(entry.expires))), nick);
    if (entry.status === 'revogado') assert.equal(entry.expires, null);
  }
  for (const nick of new Set(old.nicks.map(x => x.toLowerCase()))) {
    assert.ok(Object.hasOwn(data.users, nick), 'Migração do nick legado: ' + nick);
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
