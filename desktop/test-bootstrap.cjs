const fs = require('node:fs');
const assert = require('node:assert/strict');
const guard = fs.readFileSync(__dirname + '/bootstrap.js', 'utf8');
const run = new Function('location', guard + '\nreturn true;');
for (const url of ['https://www.habblet.city/hotel', 'https://nitro.habblet.city/', 'https://habblet.city/client/']) {
  assert.equal(run(new URL(url)), true, url);
}
for (const url of ['https://habblet.city/', 'https://www.habblet.city/login', 'https://habblet.city/hotel/login', 'https://habblet.city.evil.test/hotel', 'http://habblet.city/hotel', 'https://habblet.city:9999/hotel', 'https://evil.test/hotel']) {
  assert.equal(run(new URL(url)), undefined, url);
}
const script = fs.readFileSync(__dirname + '/../legacy/copiador-de-quarto.user.js','utf8');
new Function('(() => {\n' + guard + '\n' + script + '\n})();');
console.log('10 route tests and combined script syntax passed.');
