# CobraTools — carregar a extensão (Chrome 111 ou mais novo)

O `manifest.json` carrega o `copiador-de-quarto.user.js` com `"world": "MAIN"` em `document_start`.
Assim ele entra antes de o jogo abrir o WebSocket. Não volte a usar a tag `<script>` (o antigo
`loader.js`): o navegador não espera por ela, o jogo conecta antes e as ferramentas não leem nada.
O teste é `tests/extensao-manifest.test.cjs`. O `loader.js` continua no repositório só porque a automação do ZIP
(`.github/workflows/chrome-package.yml`) ainda o inclui; o manifest não o usa.

## Ficheiros que têm de estar na raiz do repositório

| Ficheiro | Estado |
|---|---|
| `manifest.json` | **substituir** pelo desta pasta |
| `popup.html` | **novo** |
| `popup.js` | **novo** |
| `background.js` | **novo** |
| `copiador-de-quarto.user.js` | já existe no repo — não mexer |

## Carregar no Chrome / Edge

1. `chrome://extensions` (ou `edge://extensions`).
2. Ligue o **Modo do desenvolvedor** (canto superior direito).
3. **Carregar sem compactação** → escolha a pasta do repositório.
4. Abra o Habblet e recarregue com F5: o botão das ferramentas aparece no canto.

## Se continuar a dar erro

O cartão vermelho da extensão mostra o motivo exato. Os casos comuns:

- **"Manifest is not valid JSON"** → o `manifest.json` ficou com vírgula a mais ou comentários.
- **"Invalid value for 'host_permissions[0]'"** → ainda está o manifest antigo com
  `"https://*about:sanitized*"`. Substitua pelo desta pasta.
- **"Could not load javascript 'copiador-de-quarto.user.js'"** → o nome do ficheiro no repo é
  diferente; ajuste em `content_scripts`.
- **"Could not load icon"** → o manifest aponta para ícones inexistentes; esta versão não declara
  ícones de propósito.

## Empacotar para a Chrome Web Store

```
zip -r cobratools.zip manifest.json popup.html popup.js background.js copiador-de-quarto.user.js
```

Depois: https://chrome.google.com/webstore/devconsole (taxa única de US$ 5) → **New item** →
enviar o zip → descrição, capturas (1280×800) e ícone 128×128 → justificar as permissões
(`*://*/*` porque a ferramenta corre dentro do jogo; `storage` para guardar a versão).

Aviso: a loja pode recusar automação de jogo. O userscript continua a funcionar sem loja:
https://cobritabot.shardweb.app/assistente
