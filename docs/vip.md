# VIP do CobraTools

Só o **💎 Comprar Raros** é VIP. Quem não tem VIP não vê a opção no menu. Todas as outras ferramentas são livres.

## Dar ou tirar VIP

No jogo, com a conta de quem é dono: **CobraTools → 👑 VIPs**.

1. Na primeira vez, toque em **Gerar o comando** e mande o `/vincular` no seu servidor do Discord.
2. Escreva o nick, escolha o prazo e toque em **Dar VIP**. Para tirar, toque em **Tirar**.

A mudança chega para a pessoa em cerca de um minuto, sem atualizar o script.

## O aviso no topo

Quem não tem VIP vê no topo do jogo: “Quer acesso VIP? Entre em contato com DC Vinipetter”. Some sozinho quando o VIP chega. O ✕ esconde por 24 horas. Se o script ainda não leu o nick ou a lista, o aviso não aparece.

## Como funciona

- A lista fica no servidor do app (`GET /app-chat/vip`) e vai para o navegador só com o SHA-256 de cada nick.
- A comparação é feita no navegador: ninguém informa ao servidor qual nick está usando a ferramenta.
- O servidor só aceita mudanças da conta do Discord que é dona do servidor.
- Sem internet, vale a última lista lida por até 7 dias.
- A trava roda no navegador. Ela segura o uso comum, mas quem souber programar pode alterar a própria cópia.

`vip-users.json` é a lista antiga (até a 3.2.118). Ela só serve para o botão **Trazer os VIPs antigos**.
