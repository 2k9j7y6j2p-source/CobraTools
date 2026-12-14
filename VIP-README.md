> **Desde a 3.2.119 não existe mais VIP.** Todas as contas usam todas as funções e o script não lê mais `vip-users.json`. O arquivo e a ação do GitHub continuam aqui só para quem ainda usa uma versão antiga. O texto abaixo é histórico.

# Gerenciamento VIP do CobraTools

O arquivo `vip-users.json` controla **novas concessões** de VIP sem republicar o userscript. Para conceder ou retirar VIP, abra **Actions → Gerenciar VIP CobraTools → Run workflow**.

- Ação **conceder**: informe o nick do Habblet e a duração em dias (0 significa vitalício).
- Ação **revogar**: informe o nick. A revogação grava uma entrada desativada, inclusive para quem consta na lista legada dentro do script.
- O processo mantém um registro de quando cada acesso vence e não usa senhas de usuários.
- Apenas contas com permissão de executar workflows neste repositório podem administrar a lista.
- Mudanças passam a valer quando o userscript buscar a lista atualizada; atualmente a cada ~5 minutos com o app aberto e também ao recarregar.

**Observações importantes:** O GitHub precisa permitir que GitHub Actions grave arquivos no repositório (Settings → Actions → General → Workflow permissions → Read and write). O VIP é uma trava de interface JavaScript do cliente e **não** é controle de permissões de servidor. Quem modificar o script pode tentar contornar a verificação. Para proteger funcionalidades sensíveis, é necessária validação do lado do servidor. O arquivo JSON é público e contém apelidos e datas; não coloque dados pessoais nele.

## VIP anual para os usuários já liberados

Na migração iniciada em 13/12/2026, os **18 nicks únicos** que já constavam na lista de VIP completo do CobraTools receberam validade até **13/12/2027 às 23:59:59 UTC**. A lista antiga também passa a expirar nessa data quando não houver acesso à internet.

Os usuários que tinham apenas acesso Wired **não foram promovidos** a VIP completo.

Os acessos somente serão aplicados no aplicativo publicado depois que o código e o arquivo `vip-users.json` forem mesclados à `main` e a nova versão do userscript for disponibilizada. O administrador pode renovar o prazo posteriormente pelo workflow de VIP.
