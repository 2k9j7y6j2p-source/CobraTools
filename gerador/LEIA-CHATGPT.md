# Gerador de quartos: o que falta para terminar

Responda em português simples. O objetivo é colocar este gerador dentro do CobraTools (`copiador-de-quarto.user.js`), na parte de montar, e depois publicar.

## Pronto e testado
- JavaScript puro, sem rede e sem dependências. Ordem dos módulos: `base, kit, arquitetura, decoracao, correcao, texto, motor, previa, interface`. Tudo fica em `globalThis.GQ`.
- `GQ.gerar(texto, {semente, catalogo})` devolve `{titulo, copia, total, relatorio, ...}`. `copia` já está no formato da aba Colar.
- `GQ.sugerirPedidos(semente, n, {tema, tipo, tamanho, andares})` inventa ideias. `GQ.variantes(texto, 4)` faz o mesmo pedido em formatos diferentes.
- `node montar.js` gera `saida/gerador-de-quartos.html` (página completa: Ideias, Meu texto, Prontos).
- Testes: `node testes/tudo.test.js 7 300`, `node testes/arquitetura.test.js`: passam. `node testes/correcao.test.js`: 4 dos 35 FALHAM, porque o plano de exemplo do teste é julgado "vazio demais" (cozinha e jardim). Decida se o limite de `salaVazia` em `correcao.js` ou o exemplo precisa mudar.
- O formato dos dados está em `CONTRATO.md`.

## Falta
1. **Colocar no userscript.** Parta sempre da `main` mais nova. Junte os módulos num bloco só, trocando `globalThis.GQ = globalThis.GQ || {}` por um objeto interno, para nada vazar para a página. São cerca de 730 KB; só inicie quando a pessoa abrir.
2. **Botão** "🏠 Gerador de quartos" ao lado de `data-a="cnArchitectOpen"` (aparece mais de uma vez). O clique é tratado perto de `if (a === 'cnArchitectOpen')`. Siga a mesma regra de acesso do `cnArchitectClassic`.
3. **Painel** em Shadow DOM próprio, com o estilo e o corpo de `pagina.modelo.html` (entre `GQ:INICIO` e `GQ:FIM`). Chame `GQ.iniciar(raiz, {semWorker: true, catalogo})`. O `catalogo` é texto compacto: veja `GQ.compactarCatalogo`. No jogo, monte-o a partir de `S.furni.floor`.
4. **Botão "Usar na aba Colar"** em cada quarto pronto: `setCopy(normalizeCopy(q.copia))` e mostrar a aba Colar. Antes de trocar, avise se já houver uma cópia carregada. Nada de comprar ou colar sozinho: quem clica em "Colar tudo" é a pessoa.
5. **Testar no jogo** num quarto vazio: alturas, piso, escada e telhado. Isso ainda NÃO foi feito.
6. **Conferir se os mobis estão à venda.** Também NÃO foi feito. `GQ.gerar` aceita `aVenda` para trocar o que não estiver à venda; veja o uso em `correcao.js`.

## Publicar
- Suba `@version` e `const VERSION` no userscript e "Versão X" em `index.html`: os três precisam ser iguais.
- Não mude o `@name` do userscript.
- Rode `npm run build`.
- O Shard só publica quando o commit que chega na `main` tem título começando com `PUBLICAR PORTAL: ` e muda um dos arquivos listados em `.github/workflows/publicar-shardcloud.yml`.

## Defeitos pequenos conhecidos
- Em casas muito grandes o total pode passar um pouco de 1500 mobis.
- Estantes e sofás às vezes ficam de costas para quem olha.
- Na fachada fechada em T há pequenas falhas no encontro dos telhados.
- `ferramentas/*.py` (prévia igual ao jogo) depende de arquivos que só existem no computador de quem criou. Não é preciso para o gerador funcionar.
