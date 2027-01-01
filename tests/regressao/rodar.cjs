'use strict';
// node tests/regressao/rodar.cjs [script] — roda os testes de comportamento (hotel simulado) contra o userscript.
const { readdirSync } = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const script = path.resolve(process.argv[2] || path.join(__dirname, '../../legacy/copiador-de-quarto.user.js'));
const fila = readdirSync(__dirname).filter((f) => /^test-.*\.js$/.test(f)).sort();
const total = fila.length; let falhas = 0, rodando = 0;
function proximo() {
  while (rodando < 4 && fila.length) {
    const f = fila.shift(); let saida = ''; rodando++;
    const p = spawn(process.execPath, ['-r', path.join(__dirname, 'ambiente.js'), path.join(__dirname, f), script], { timeout: 170000 });
    for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { saida = (saida + d).slice(-4000); });
    p.on('close', (c) => { rodando--; if (c !== 0) { falhas++; console.error(`FALHOU ${f}\n${saida}`); } else console.log('ok', f); proximo(); });
  }
  if (!rodando && !fila.length) { console.log(`${total - falhas}/${total} passaram`); process.exit(falhas ? 1 : 0); }
}
proximo();
