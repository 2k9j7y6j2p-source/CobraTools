# Cobra Tools Desktop — prévia para Windows

Cliente não oficial para Windows 10/11 de 64 bits, baseado no Microsoft Edge WebView2.
Abre o endereço HTTPS oficial do Habblet. Não usa proxy nem formulário próprio de login,
não captura senhas ou cookies pelo aplicativo e não expõe APIs nativas ao conteúdo da página.

O userscript é incluído durante a compilação, e o WebView2 registra sua execução antes
dos scripts do documento nas rotas de jogo permitidas. O perfil do navegador fica em
%LOCALAPPDATA%\CobraTools\WebView2. O aplicativo não sincroniza sessões com a ShardCloud.
Popups externos e permissões de câmera/microfone são bloqueados nesta primeira versão.
O userscript existente não foi submetido a uma auditoria integral de segurança.
O uso deve respeitar as regras do Habblet; o cliente não é autorizado oficialmente.

## Usar a prévia
Baixe o ZIP da release desktop-preview, extraia todos os arquivos e execute CobraTools.exe.
Não é uma extensão nem um instalador. Requer Microsoft Edge WebView2 Runtime atualizado.
A versão não está assinada digitalmente. Confira a origem do download e o código antes de usar.
Faça login na página oficial, abra o hotel e confira se o menu CobraTools aparece.
Caso o jogo use uma rota diferente, será necessário atualizar bootstrap.js.
As atualizações do script chegam com novas compilações do ZIP; não há atualização silenciosa.

## Compilar
No Windows, com SDK .NET 10:
```powershell
dotnet publish desktop/CobraTools.Desktop.csproj -c Release -r win-x64 --self-contained true -o desktop-out
```
O workflow GitHub Actions cria a compilação e disponibiliza a prévia.
