# Cobra Tools Desktop — prévia para Windows e macOS

Cliente não oficial para Windows 10/11 de 64 bits (Microsoft Edge WebView2) e macOS 12+ Intel/Apple Silicon (WKWebView).
Abre o endereço HTTPS oficial do Habblet. Não usa proxy nem formulário próprio de login,
não captura senhas ou cookies pelo aplicativo e não expõe APIs nativas ao conteúdo da página.

O userscript é incluído durante a compilação, e o WebView2 registra sua execução antes
dos scripts do documento nas rotas de jogo permitidas. O perfil do navegador fica em
%LOCALAPPDATA%\CobraTools\WebView2. O aplicativo não sincroniza sessões com a ShardCloud.
Popups externos e permissões de câmera/microfone são bloqueados nesta primeira versão.
O userscript existente não foi submetido a uma auditoria integral de segurança.
O uso deve respeitar as regras do Habblet; o cliente não é autorizado oficialmente.

## Usar a prévia
Baixe o ZIP da release desktop-preview e extraia todos os arquivos. No Windows, execute CobraTools.exe; no Mac, abra Cobra Tools.app.
Não é uma extensão nem um instalador. No Windows, requer Microsoft Edge WebView2 Runtime atualizado.
A versão Windows não tem assinatura de distribuição; a Mac possui assinatura ad hoc, sem notarização da Apple. O sistema pode bloquear a abertura. Não desative as proteções do sistema. Confira a origem do download e o código antes de usar.
Faça login na página oficial, abra o hotel e confira se o menu CobraTools aparece.
Caso o jogo use uma rota diferente, será necessário atualizar bootstrap.js.
As atualizações do script chegam com novas compilações do ZIP; não há atualização silenciosa.

## Compilar
No Windows, com SDK .NET 10:
```powershell
dotnet publish desktop/CobraTools.Desktop.csproj -c Release -r win-x64 --self-contained true -o desktop-out
```
No macOS, o workflow usa swiftc e lipo para criar um app universal. O workflow GitHub Actions compila as duas versões, testa o filtro de rotas e publica os ZIPs na prévia desktop-preview. Não confirma login ou funcionamento dentro do jogo.
