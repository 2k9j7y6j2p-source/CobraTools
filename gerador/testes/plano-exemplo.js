/* plano simples para testar decoração e correção sem esperar a arquitetura: 2 cômodos + 2º andar + jardim */
module.exports = function (tipos) {
  tipos = tipos || ['sala', 'cozinha', 'quarto', 'jardim'];
  const W = 24, H = 24, alt = [], ocupado = {}, reservado = {};
  for (let y = 0; y < H; y++) { alt.push([]); for (let x = 0; x < W; x++) alt[y].push(y < 8 ? 4 : 0); }
  const sala = (id, tipo, x, y, w, h, nivel, externo) => ({ id, tipo, externo: !!externo, andar: nivel / 4, nivel, ret: { x, y, w, h }, parede: { N: !externo, O: !externo, S: false, L: false }, passagens: [] });
  const salas = [sala('s0', tipos[0], 1, 9, 11, 7, 0), sala('s1', tipos[1], 13, 9, 10, 7, 0), sala('s2', tipos[2], 1, 1, 22, 7, 4), sala('s3', tipos[3], 0, 17, 24, 6, 0, true)];
  for (let x = 0; x < W; x++) { ocupado[x + ',0'] = true; ocupado[x + ',8'] = true; }
  for (let y = 0; y < 16; y++) ocupado['0,' + y] = true;
  for (let y = 9; y < 15; y++) ocupado['12,' + y] = true;
  for (let y = 15; y < 24; y++) reservado['12,' + y] = true;
  salas[0].passagens.push([11, 15]); salas[1].passagens.push([13, 15]); salas[3].passagens.push([12, 17], [12, 18]);
  reservado['11,15'] = reservado['13,15'] = true;
  return { W, H, alt, porta: { x: 12, y: 23, dir: 0 }, arquetipo: 'teste', assinatura: 'teste', andares: 2, tema: 'moderno', salas, ocupado, reservado, itens: [] };
};
