# CobraTools — contexto de continuidade
Atualização: 2026-12-14. Desenvolvimento: `architect-diversidade-32117`. Não publicar na main nem no ShardCloud antes da validação do proprietário.

## Decisão do proprietário
O ChatGPT passa a criar os projetos; Cobra Architect é o editor, renderizador, importador e montador no Habblet. Usar exclusivamente mobis reais com IDs e medidas confirmadas. Limite de 4.000 mobis, não uma meta. Preservar Floor, ferramentas existentes, cópias e dados locais. Não depender do Codex.

## Ponto de partida confirmado
- main: 3.2.116, commit 6e574d4f; branch: 3.2.117, commit 5f8fd478; validação anterior da branch aprovada.
- Teste real: painel abriu, mas o pedido de casa de luxo na montanha produziu um terreno 64×64 com 3.225 mobis, incluindo 1.662 Tapetes Boas-Vindas, sem montanha reconhecível. Não aprovado para publicação.
- Existem interfaces diferentes: Cobra Architect em cobra-architect.user.js, architect.html e trecho integrado em copiador-de-quarto.user.js (seletores #options, #viewer, .stage); Architect Fusion em cobra-architect-native.js; gerador procedural em gerador/.
- CI: .github/workflows/validar-gerador.yml; scripts/sync-gerador.js reconstrói os módulos GQ. Verificar separadamente as três distribuições do Architect.

## Ordem de trabalho
1. Interface compacta, contraste, visor protagonista, controles preservados.
2. Fluxo principal de IA externa: exportar catálogo real (referências, dimensões, alturas e rotações verificadas), instruções de geração, importar JSON, validar antes de renderizar/colar; jamais comprar automaticamente sem confirmação. Não inventar IDs.
3. Limite de 4.000 e auditoria por função, repetição decorativa e preenchimento impróprio; aceitar repetição estrutural legítima. Importação inválida deve preservar projeto anterior.
4. Projetar a mansão de luxo na montanha com relevo real, fachada e circulação; testar dentro do jogo. Não prometer qualidade estética só porque CI passou.
5. Sincronizar versões, rodar testes, obter aprovação do proprietário e só então publicar.

## Continuidade em outra conversa
Leia este arquivo e os últimos commits e CI da branch antes de editar. Atualize este documento com cada entrega: arquivos, commit, testes realmente executados, limitações e próxima tarefa. Não force push nem sobrescreva commits concorrentes.