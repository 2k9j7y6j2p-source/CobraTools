# Publicação do site

**Site:** https://cobratools.shardweb.app/

- `index.js` é a entrada Node.js e serve `index.html` e os scripts.
- O ShardCloud recebe uma versão nova quando um commit na `main` tem o título começando com `PUBLICAR PORTAL: ` (ver `.github/workflows/publicar-shardcloud.yml`).
- `npm run build` confere versões, endereços e testes antes de publicar.
- O ZIP da extensão sai da ação **Pacote Chrome**.
