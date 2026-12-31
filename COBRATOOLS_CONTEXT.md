# CobraTools — contexto de continuidade
Atualização: 2026-12-14. Desenvolvimento: `architect-diversidade-32117`. Não publicar na main nem no ShardCloud antes da validação do proprietário.

## Decisão do proprietário
O ChatGPT passa a criar os projetos; Cobra Architect é o editor, renderizador, importador e montador no Habblet. Usar exclusivamente mobis reais com IDs e medidas confirmadas. 4.000 mobis são referência, não limite obrigatório; proprietário autorizou mais quando necessário. Respeitar limites técnicos confirmados. Preservar Floor, ferramentas existentes, cópias e dados locais. Não depender do Codex.

## Ponto de partida confirmado
- main: 3.2.117, commit b0c2beb (publicada no Shard em 2026-12-14; a anterior era 6e574d4); 3.2.119 publicada em seguida (leva também a 3.2.118).
- Teste real: painel abriu, mas o pedido de casa de luxo na montanha produziu um terreno 64×64 com 3.225 mobis, incluindo 1.662 Tapetes Boas-Vindas, sem montanha reconhecível. Não aprovado para publicação.
- Existem interfaces diferentes: Cobra Architect em cobra-architect.user.js, architect.html e trecho integrado em copiador-de-quarto.user.js (seletores #options, #viewer, .stage); Architect Fusion em cobra-architect-native.js; gerador procedural em gerador/.
- CI: .github/workflows/validar-gerador.yml; scripts/sync-gerador.js reconstrói os módulos GQ. Verificar separadamente as três distribuições do Architect.

## Ordem de trabalho
1. Interface compacta, contraste, visor protagonista, controles preservados.
2. Fluxo principal de IA externa: exportar catálogo real (referências, dimensões, alturas e rotações verificadas), instruções de geração, importar JSON, validar antes de renderizar/colar; jamais comprar automaticamente sem confirmação. Não inventar IDs.
3. Orçamento adaptativo (4.000 como referência) e auditoria por função, repetição decorativa e preenchimento impróprio; aceitar repetição estrutural legítima. Importação inválida deve preservar projeto anterior.
4. Projetar a mansão de luxo na montanha com relevo real, fachada e circulação; testar dentro do jogo. Não prometer qualidade estética só porque CI passou.
5. Sincronizar versões, rodar testes, obter aprovação do proprietário e só então publicar.

## Continuidade em outra conversa
Leia este arquivo e os últimos commits e CI da branch antes de editar. Atualize este documento com cada entrega: arquivos, commit, testes realmente executados, limitações e próxima tarefa. Não force push nem sobrescreva commits concorrentes.

## Entrega 1 — interface compacta (em validação)
- 23c11c57: novo visual do cobra-architect.user.js; bb3348c6: mesma interface no architect.html. Fundo neutro, verde de destaque, cards menores, importação antes do prompt, densidade equilibrada como padrão e gerador local identificado como rascunho.
- 27f20dc9: scripts/sync-gerador.js sincroniza o layout ao reconstruir o integrado, com verificações de marcadores e idempotência. O envio direto do copiador-de-quarto.user.js (5 MB) falhou duas vezes por erro HTTP/2; o arquivo na branch ainda contém o layout anterior. Usar o artefato cobra-architect-development do CI quando concluído com sucesso, não confundir o arquivo raw integrado com o artefato reconstruído.
- Verificação estática dos dois arquivos alterados confirmada. CI iniciado: https://github.com/2k9j7y6j2p-source/CobraTools/actions/runs/49314687728 . Ainda não validado visualmente no Habblet. Nenhuma publicação.
- Próxima tarefa: validar interface reconstruída, depois disponibilizar exportação do catálogo para IA e importar projetos com validação estrita e orçamento de 4.000; não continuar tentando melhorar o gerador local como se fosse a solução principal.

## Entrega 2 — catálogo para ChatGPT (em validação)
- 6b5fa942: scripts/sync-gerador.js injeta nas três distribuições botões para baixar catálogo real completo carregado (IDs, classname, medidas, altura conhecida ou null, passagem e cor aproximada) e instruções TXT separadas. A exportação ignora registros sem classname e não compra nada. Os arquivos raw ainda não foram reconstruídos no GitHub; usar artefato do CI.
- CI: https://github.com/2k9j7y6j2p-source/CobraTools/actions/runs/49318864654 em execução na última consulta. Teste real pendente. O formato atual ainda aceita até 4095 e bloqueia sobreposição; o adaptador integrado ainda limita 4000, portanto não anunciar suporte acima desse valor até alinhar os validadores e testar no jogo.
- Próxima tarefa: validar exportação e importação real, depois adicionar relevo e empilhamento com verificação de colisões e sustentação. Não publicar.

## Entrega 3 — recuperação do menu dentro do jogo
- ba69a337: reconstrução do userscript passa a recolocar o host existente do menu em transições de DOM, retorno à aba e fullscreen em contêiner HTML; preserva o estado das ferramentas e as permissões VIP. Não altera a captura de pacotes nem autenticação.
- Relato do proprietário: bot aparece no login mas não dentro do jogo. Causa real ainda não reproduzida; verificar também domínio do cliente, execução do Tampermonkey no documento do jogo e erros do console. Fullscreen direto em canvas/iframe pode exigir sair da tela cheia ou outra integração. Nenhuma publicação na main.


## Entrega 4 — novo Cobra Architect (2026-12-14)
Arquivos: `gerador/estudio.js` (núcleo), `gerador/conversa.js` (pedidos em texto), `gerador/estudio-tela.js` (tela), `scripts/estudio-abrir.js` (abre a tela fora do app), `scripts/sync-gerador.js` (leva tudo às três distribuições), `gerador/previa.js` (imagens reais e clique na peça), `gerador/testes/estudio.test.js`.
- **Projeto v2**: `{version:2,title,theme,width,depth,door,trocas,parts:[…]}`. Peças: montanha, relevo, gramado, casa (1 a 6 andares), piscina, lago, jardim, piso, bloco, parede, escada, telhado, mobi, mobis. O montador calcula o floor, as alturas e os mobis. As IAs externas escrevem peças, não milhares de mobis soltos.
- **Conferência**: colisão, sustentação, porta, circulação a pé, repetição e orçamento. 4.000 é referência; o limite técnico da importação é 12.000. Não testado no jogo acima de 4.000.
- **Catálogo para IA**: todos os mobis de piso do hotel, com número, classname, medidas, altura (null quando desconhecida), giros, preço já lido. Ainda sem endereço de imagem: o app não tem um endereço confirmado e nada é inventado.
- **Conversa**: cria e altera por texto (andares, cômodos, estilo, cor, telhado, tamanho, mover, trocar, tirar, muro, montanha, mobis por nome), lembra da última peça e entende "ela/ele". Só mexe na peça pedida; responde com números e diz o que ficou igual. Pedido não entendido não altera o projeto. Desfazer e refazer.
- **Tela única**: botão "Cobra Architect" do app, `cobra-architect.user.js` e `architect.html`. O gerador local, o editor clássico e o Architect Fusion continuam acessíveis. Dentro do jogo: imagens reais, inventário, preços, compra com a confirmação que já existia, floor, montagem e envio para a aba Colar.
- **Painéis do jogo**: `:furni` e seletores ficam com as cores do jogo. O nick marcado em fundo claro usa verde escuro. Um painel em que a skin deixe o texto ilegível (contraste abaixo de 3) fica sem ela.
- **Testes executados**: 13 testes do estúdio, 141 testes de `tests/`, todos os de `gerador/testes/`, `npm run build`, navegador em 1366 e 375 px, e a tela com um hotel simulado.
- **Não testado**: nada foi conferido dentro do Habblet (imagens reais, compra, floor, montagem, `:furni`) e os mobis do projeto de referência não foram conferidos um a um no catálogo à venda.
- Desktop: a execução 49308167436 falhou só no macOS, por falta de máquina no GitHub ("job was not acquired by Runner"); Windows passou. É rodar de novo.
- Limites conhecidos: quarto de no máximo 64 × 64; com 5 andares a mansão encosta no fundo e não cabe uma serra atrás. As casas saem fechadas desde a entrega 5; o corte com cômodos é opcional.
- Próxima tarefa: validar no jogo a mansão na montanha (menu ⋯ → "Abrir a mansão na montanha"), depois publicar com autorização do proprietário.
- CI: o teste do estúdio roda dentro de `npm run build`. O artefato do CI ainda guarda só o app e o gerador; `cobra-architect.user.js` e `architect.html` já estão reconstruídos na branch. Para incluí-los no artefato é preciso editar `.github/workflows/validar-gerador.yml` com uma conta que tenha permissão de workflow.

## Entrega 5 — cidade, construções fechadas e mover com o mouse (2026-12-14)
Arquivos novos: `gerador/obras.js` (registro `E.obra`, classe `Prancheta`, rua e estátua), `gerador/obras-cidade.js`, `gerador/obras-lazer.js`, `gerador/obras-mundo.js`. A ordem dos módulos está em `mods`, em `scripts/sync-gerador.js`.
- **Regra do proprietário**: construção sai sempre FECHADA: paredes nos quatro lados, porta no chão, janelas, telhado cobrindo tudo, telha em cada andar e colunas entre os andares. `aberta:true` na casa mostra o corte com os cômodos ("mostre por dentro" / "feche a casa"). Só posto, estacionamento e espaços ao ar livre são abertos.
- **Casa**: os andares ficam um em cima do outro; `E.profundidade` é fixa na casa fechada. `beirais:false` e `colunas:false` desligam telha e colunas.
- **Obras**: cada tipo tem tamanho normal e mínimo, palavras da conversa e opções; entram sozinhas no prompt das IAs, na conversa ("coloque uma padaria") e nos botões "Acrescentar" da aba Peças. Para criar outra, chamar `E.obra(tipo, {...})`.
- **Cidade pronta**: `E.exemploCidade()`, menu ⋯ → "Abrir a cidade", ou pedir "crie uma cidade".
- **Mover com o mouse**: arrastar a construção no visor (`Conversa.mover(id,dx,dy)`). Se não couber, para no lugar livre mais próximo; desfazer volta. O botão "Mover" desliga. Para outras regras de cada obra, ver o arquivo dela. No celular, tocar primeiro na peça e depois arrastar. Shift + setas move a peça selecionada. Arrastar o chão ou a montanha continua andando pela vista.
- **Não testado**: nada desta entrega foi montado dentro do Habblet, e os mobis não foram conferidos um a um no catálogo à venda.
- **Testes executados**: 19 testes do estúdio, 141 de `tests/`, os 15 de `gerador/testes/`, `npm run build`, e navegador em 1366 e 375 px (arrastar com mouse, com a vista girada e com toque simulado).
- **Próxima tarefa**: montar a cidade pronta num quarto vazio do Habblet e conferir alturas, giros e itens à venda; só então publicar, com autorização do proprietário.

## Entrega 6 — relevo, :up e itens em cima, dentro e perto (2026-12-14, versão 3.2.118)
Arquivo novo: `gerador/relevo.js`, depois de `estudio.js` em `mods`.
- **Formas**: `{tipo:'relevo',forma,x,y,w,d,altura,material}` com morro, colina, plato, ladeira, terracos, ondas, dunas, cratera, vale e canion (`E.FORMAS`). Somam ao chão. `E.terreno.suaviza` garante degrau de no máximo 1 nas formas suaves; cânion é `duro` e ganha pedra no barranco. Vale e cânion cavam: a conversa sobe o quarto antes ("Base do terreno").
- **Pincel**: botão "Relevo", o primeiro da barra do visor (`Conversa.pintar(casas, 'subir'|'descer'|'alisar', mesmaPincelada)`). Grava um relevo `pintado:true` cujo mapa usa `.` para "não mexe". Não pinta debaixo de construção.
- **Ordem do terreno**: relevo liso, montanha, formas, pincel, e por último o lugar plano das construções. `montar()` devolve `alt0` (chão antes de a pedra rebaixar a casa) e `nat`.
- **:up**: `:up 3` sozinho vale para os próximos mobis, `:up off` desliga, `mesa :up 2` põe o item na altura 2, `casa :up 3` e `terreno :up 2` sobem em níveis. Na tela, campo `:up` ao colocar e botões `:up +` e `:up −` na peça escolhida.
- **Item em cima, dentro ou perto**: por texto ou escolhendo o mobi e clicando no visor. `livre:true` no mobi dispensa a conferência de colisão e de apoio dele. `segue()` faz o item acompanhar o dono quando ele sobe, anda ou sai. "Elevação" de construção é a peça `base-<id>` e anda junto com ela.
- **Não testado**: nada desta entrega foi montado dentro do Habblet. Itens "dentro" dependem do `:up` do app na montagem.
- **Próxima tarefa**: montar no jogo um quarto com relevo e itens em alturas diferentes; publicar só com autorização do proprietário.

## Entrega 7 — sem VIP e 50 construções (2026-12-14, versão 3.2.119)
- Não existe mais VIP: `S.nivel` fica sempre 'total', sem `TRAVA`, sem `checkTrava` e sem consulta a `vip-users.json`. O arquivo e a ação do GitHub ficam só para versões antigas. Nicks conhecidos seguem em verde, sem etiqueta.
- `gerador/obras-novas.js`: maia, tajmahal, pisa, bigben, arranhaceu, escola, museu, cinema, celeiro, cemiterio, navio, trem, foguete e vulcao (50 obras no total).
- Conversa: pedir uma obra pelo nome não cria mais outra junto ("templo maia" criava dois templos); a cor das obras muda por texto.
- Não testado dentro do hotel real; venda dos mobis não conferida.

## Entrega 8 — copiar só os próprios quartos (2026-12-14, versão 3.2.120)
- `podeCopiar()`: dono do quarto (`ownsRoom`) ou nick em `COPIA_NICKS` (só "maffi.", igual, com o ponto), sempre com o nick confirmado pelo hotel na sessão.
- Vale para: guardar cópia, baixar JSON/CSV, copiar em texto, backup e a API `__roomCopier` (snapshot, toText, toCSV). Colar, importar, Architect e o resto seguem livres. O selo © continua valendo, inclusive para Maffi.
- É trava no navegador: quem editar o próprio script consegue tirar.
- `gerador/obras-lenda.js`: dragao, esfinge e pagode (53 obras), feitas para sair digitando uma palavra. O pagode vai até 6 andares (com 7 passa da altura 63).
- `gerador/obras-dia.js`: pizzaria, barbearia, floricultura, petshop, bombeiros, oficina, fabrica, rodoviaria, onibus, caminhao, aviao e banca (65 obras).
- `gerador/obras-dia2.js`: acougue, livraria, lavanderia, churrascaria, carro, helicoptero, trator, barco, shopping, creche, quiosque e aeroporto (77 obras). `tapaPorta` em conversa.js impede que uma obra nova feche o caminho até a porta da casa.
- `gerador/obras-dia3.js`: cafeteria, boteco, academia, salao, biblioteca, campo, acampamento, motel, ambulancia, viatura, moto e foodtruck (89 obras). Reordena `E.OBRAS` para viatura e foodtruck serem lidos antes; deve ser carregado depois das outras obras. `VIRA_COMODO` em conversa.js: bar, academia, cafeteria e biblioteca dentro de casa continuam sendo cômodo.
- `gerador/obras-dia4.js`: brinquedos, sapataria, joalheria, taxi, escavadeira e bicicleta (95 obras).
- `gerador/obras-dia5.js`: prefeitura, clube (toboagua) e construcao/obra (98 obras). Ainda sem publicar.
- 3.2.121: `convidaGrupo()` no copiador-de-quarto.user.js mostra em todo login uma caixa para entrar no grupo 585560 (pacotes 998 entrar e 2991 ver grupo, cabeçalhos do Nitro, não testados no Habblet). Marcar "Não perguntar mais isso" ou clicar Entrar grava `copiadorDeQuarto.grupo.naoPerguntar`.

## 3.2.138 — VIP fixo e testes em dia (2026-12-24)
- O repositório público foi recriado em 2026-12-24 com histórico novo. Não enviar branches nem tags de clones antigos para cá.
- `VIP_FIXO` no userscript: nicks com VIP sem prazo, mesmo com o servidor fora do ar. Só `VIP_DONO` pode dar VIP. O servidor `chatdoscrip.shardweb.app` respondia 502 nesta data.
- Testes: `tests/regressao/ambiente.js` ganhou os eventos da janela (20 testes paravam antes de começar) e `gerador/testes/integracao.test.js` simula a loja e espera 1 botão do gerador (eram 3 até a 3.2.121).
- Ainda não testado no jogo. Portal do ShardCloud não publicado: falta cadastrar `SHARDCLOUD_API_KEY`.

## 3.2.143 — menu arrastável, aba Copiar / Colar em 2 passos e wired com compra automática (2026-12-24)
- `.cobra-dock` (pelo título) e `.cobra-launch` usam `makeDraggable`, chaves `menu` e `b-menu` em `copiadorDeQuarto.posicoes.v1`. `voltaLugar()` desfaz; o botão `.cd-reset` também chama. Se só o botão mudou de lugar, o menu abre perto dele.
- Aba Copiar / Colar: `.flcomo` diz o que fazer e, quando `podeCopiar()` é falso (o botão de copiar fica escondido), explica o motivo. "Planta do quarto" só aparece na aba Floor, que usa o mesmo bloco `.paste`.
- Montar wired compra sozinho o que falta ao clicar no chão, sem `confirm` (pedido do proprietário: moedas não são limite). Vale para `wcopyConfirm`, `wmConfirm` e `wvBuild`; este último só usava o inventário. `wiredAviso` mostra no jogo o que está sendo comprado. Nos modelos com alvos, compra depois do último alvo.
- Pendente (não aprovado ainda): botões verdes com o mouse em cima ficam com texto escuro em fundo escuro; a regra `:hover` perde em especificidade.
- Como não há mais pergunta, o clique armado (`WM.step`) é desfeito ao entrar em outro quarto e no "Parar tudo"; `wmStart` zera `mode/target/max`. Fechar a janela Wired não cancela, só avisa.
- Compra de wired: tenta de novo o que o hotel não respondeu ou recusou (`ctx.scanWired` ignora a marca de 24 h). `wvBuild` usa `placeWiredBuild`, então monta também com `:hidewired` ligado.
- Pendente: `scripts/sync-gerador.js` para em `syncGameMenu` (marcador do menu não bate); já era assim na 3.2.138.
- 104 verificações de `tests/` e `gerador/` passaram; visto num navegador com hotel simulado antes das correções finais. Ainda não testado no jogo.


## 3.2.144 — colagem sem :up automático (2026-12-31)

Copiar Quarto permanece livre para todas as contas identificadas. Na interface Copiar / Colar, useHeight começa desmarcado e forceUp é falso. O ajuste de altura continua opcional; alturas suspensas podem diferir quando desativado. As regras de quartos protegidos foram preservadas.


## 3.2.145 — altura crescente e comando reutilizado (2026-12-31)

Substitui o padrão da 3.2.144: o ajuste de altura começa ligado, com forceUp verdadeiro na colagem. A altura tem prioridade sobre tipo/estado; o mesmo :up é reutilizado na mesma altura. Copiar Quarto permanece livre para contas identificadas.
