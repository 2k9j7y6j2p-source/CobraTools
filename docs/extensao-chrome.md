# Extensão do Chrome

Precisa do Chrome (ou Edge) 111 ou mais novo.

- `manifest.json` carrega `copiador-de-quarto.user.js` com `"world": "MAIN"` em `document_start`. Assim ele entra antes de o jogo abrir o WebSocket. Não volte a usar a tag `<script>`: o jogo conecta antes e as ferramentas não leem nada.
- `loader.js` e `background.js` são a ponte para a lista de VIP. A página do jogo não pode falar com outros endereços, então o pedido passa por eles. Só o endereço do VIP é aceito.
- O teste é `tests/extensao-manifest.test.cjs`.

## Testar no computador

1. Abra `chrome://extensions` (no Edge, `edge://extensions`).
2. Ligue o **Modo do desenvolvedor**.
3. **Carregar sem compactação** e escolha a pasta do repositório.
4. Abra o Habblet e aperte F5.

## Gerar o ZIP da loja

```
zip cobratools.zip manifest.json loader.js background.js popup.html popup.js copiador-de-quarto.user.js
```

Envie em https://chrome.google.com/webstore/devconsole.
