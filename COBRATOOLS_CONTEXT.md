# CobraTools — contexto de continuidade
Atualização: 2026-12-14. Desenvolvimento: `architect-diversidade-32117`. Não publicar na main nem no ShardCloud antes da validação do proprietário.

## Decisão do proprietário
O ChatGPT passa a criar os projetos; Cobra Architect é o editor, renderizador, importador e montador no Habblet. Usar exclusivamente mobis reais com IDs e medidas confirmadas. 4.000 mobis são referência, não limite obrigatório; proprietário autorizou mais quando necessário. Respeitar limites técnicos confirmados. Preservar Floor, ferramentas existentes, cópias e dados locais. Não depender do Codex.

## Ponto de partida confirmado
- main: 3.2.116, commit 6e574d4f; branch: 3.2.117, commit 5f8fd478; validação anterior da branch aprovada.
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
- Verificação estática dos dois arquivos alterados confirmada. CI iniciado: https://github.com/2k9j7y6j2p-source/copiador-de-quarto/actions/runs/49314687728 . Ainda não validado visualmente no Habblet. Nenhuma publicação.
- Próxima tarefa: validar interface reconstruída, depois disponibilizar exportação do catálogo para IA e importar projetos com validação estrita e orçamento de 4.000; não continuar tentando melhorar o gerador local como se fosse a solução principal.

## Entrega 2 — catálogo para ChatGPT (em validação)
- 6b5fa942: scripts/sync-gerador.js injeta nas três distribuições botões para baixar catálogo real completo carregado (IDs, classname, medidas, altura conhecida ou null, passagem e cor aproximada) e instruções TXT separadas. A exportação ignora registros sem classname e não compra nada. Os arquivos raw ainda não foram reconstruídos no GitHub; usar artefato do CI.
- CI: https://github.com/2k9j7y6j2p-source/copiador-de-quarto/actions/runs/49318864654 em execução na última consulta. Teste real pendente. O formato atual ainda aceita até 4095 e bloqueia sobreposição; o adaptador integrado ainda limita 4000, portanto não anunciar suporte acima desse valor até alinhar os validadores e testar no jogo.
- Próxima tarefa: validar exportação e importação real, depois adicionar relevo e empilhamento com verificação de colisões e sustentação. Não publicar.

## Entrega 3 — recuperação do menu dentro do jogo
- ba69a337: reconstrução do userscript passa a recolocar o host existente do menu em transições de DOM, retorno à aba e fullscreen em contêiner HTML; preserva o estado das ferramentas e as permissões VIP. Não altera a captura de pacotes nem autenticação.
- Relato do proprietário: bot aparece no login mas não dentro do jogo. Causa real ainda não reproduzida; verificar também domínio do cliente, execução do Tampermonkey no documento do jogo e erros do console. Fullscreen direto em canvas/iframe pode exigir sair da tela cheia ou outra integração. Nenhuma publicação na main.
