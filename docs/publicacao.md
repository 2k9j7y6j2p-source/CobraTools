# Publicação do site

O portal [CobraTools](https://cobratools.shardweb.app/) serve o HTML, as imagens e os instaladores por `index.js`. O GitHub Pages também distribui os arquivos na raiz do repositório.

1. Confirme a versão em `cobra-tool/fontes/manifest.json` e `package.json` (campo `cobraToolVersion`). A versão npm do portal usa os três primeiros números. Atualize os links do ZIP e da release, o destaque, as novidades e o rodapé em `index.html`.
2. Rode `npm run sync:portal`. O arquivo `Cobra-Tool.user.js` deve ser idêntico ao da release. O instalador `copiador-de-quarto.user.js` usa o mesmo corpo, com nome, namespace e URLs de atualização compatíveis com o Assistente de Construção.
3. Execute `node scripts/sync-portal.cjs --check`, `npm run check`, `npm run build` e `node tests/portal-servidor.test.cjs`. Inclua os dois arquivos gerados no commit.
4. Para publicar no ShardCloud, use o prefixo `PUBLICAR PORTAL: ` no título do commit na main. O workflow verifica o subdomínio cobratools, o HTML e os dois instaladores. O portal não publica uma nova prévia dos aplicativos desktop.
5. Confira os downloads da página principal e do GitHub Pages. O ZIP da extensão sai da ação **Pacote Chrome** e é disponibilizado pela release. A aprovação na loja é independente.

O motor do desktop e da extensão antiga fica em `legacy/`. Os testes de integração dessa geração continuam usando esse arquivo. A versão atual tem testes em `cobra-tool/fontes/tests/`.
