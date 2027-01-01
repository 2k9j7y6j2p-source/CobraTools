# Cobra Tool para Chrome e Tampermonkey

## Wireds

O atalho **Wired** abre **Copiar e colar**. A etapa atual fica destacada em verde.

1. **Ler o quarto** — Entre no quarto de origem e clique em **Ler Wireds do quarto**. Confira quantas caixas foram lidas. Uma pilha é um conjunto de caixas no mesmo quadrado. Se alguma ficar laranja, confira se você consegue abri-la e tente **Ler novamente**.
2. **Escolher e copiar as pilhas** — Clique uma vez para ver uma pilha no mapa e de novo para selecioná-la. Também dá para escolher as coordenadas na lista e clicar em **Selecionar pilha**. A primeira selecionada recebe o número 1. Sem seleção, entram todas as pilhas lidas. Dê um nome à cópia. **Copiar sistema** inclui as pilhas conectadas, os mobis usados e os que dividem o quadrado. **Copiar com mobis de jogo** também inclui peças de jogo sem ligação direta.
3. **Colar no destino** — Entre no seu quarto e confira o nome da cópia. Você pode escolher uma cópia salva. Ajuste **Giro**, **Ajuste de altura** e **Ordem das caixas**. Revise o resumo. Clique em **Colar pilhas e mobis**, indique onde vai a pilha 1 e confira a posição e o custo antes de confirmar. Se as caixas já estão no lugar, use **Só configurações** com os mesmos ajustes.

Em Wireds de memória, abra **Como gravar a posição e o estado dos mobis**. O hotel pode omitir a pose salva no quarto de origem. Marque **Usar a pose atual dos mobis** só depois de conferir a posição, a direção e o estado dos alvos. A correspondência verifica classe, posição, direção e altura relativa ao piso, com tolerância de 0,05. Se houver mais de uma possibilidade, a referência fica pendente. A conferência relê as caixas gravadas. Consulte o registro em **Copiar / Colar** para ver as falhas.

Para criar um sistema, use **Wired Visual**, **Montar** ou **Prontos**. A aba **Dúvidas** traz respostas locais e atalhos. A última aba, **Explicações de Wireds**, mostra como abrir uma porta pisando em um tapete. Busque por uma palavra como “teleporte” ou escolha uma categoria.

## Outras ferramentas

**Projetos** — busque por número, estilo ou material, ou clique em **Sortear**. O catálogo reúne 100 casas, Casa das Cerejeiras, Villa Mirante e Casa moderna. O desenho representa volumes e indica a porta em amarelo. **Usar em Copiar / Colar** abre a cópia e preserva o quarto para revisão. No Mac, também é possível abrir **Quarto → Projetos**. Verifique a planta, o inventário e o orçamento antes de montar. O projeto selecionado é descompactado sob demanda.

**Floor Max** — em um quarto seu, digite `:floor max` ou `:floormax` para aplicar o piso plano de 64 × 64 pelo editor. Confirme a operação. O desenho anterior fica salvo por conta e quarto neste dispositivo. Use `:floormaxundo` ou `:floor max desfazer` enquanto a planta ainda for a máxima. A porta e as paredes atuais são mantidas. Mobis que ficarem fora da planta restaurada podem voltar ao inventário.

**Anti-AFK** — depois que o personagem aparecer, clique uma vez para ligar e novamente para desligar. O atalho envia uma ação sem andar ou falar. Desliga na troca de sala, conta ou conexão. Suspensão do computador, perda de conexão, expulsão e regras do servidor podem tirar o avatar do quarto.

**VIP** — os favoritos de projetos ficam disponíveis para a conta que o hotel reconhecer como membro do grupo 585560. A consulta é renovada enquanto a biblioteca estiver aberta, com validade de até 60 segundos. Solicitação pendente, emblema favorito ou identificação ausente não liberam a opção. Os favoritos ficam armazenados localmente por conta. Não há atribuição manual de VIP.

## Compilar e testar

Use Node.js 24 e Python 3 a partir desta pasta.

```sh
node gerar.cjs
node --check Cobra-Tool.user.js
python3 empacotar-chrome.py dist
(cd fontes && node --test tests/*.test.cjs)
(cd fontes && node tests/regressao/rodar.cjs)
```

O gerador lê o manifesto de `fontes/` e reúne os mesmos componentes no userscript. O empacotador cria `dist/Cobra Tool - Chrome/` e `dist/Cobra-Tool-Chrome.zip`. A biblioteca já está em `fontes/cobra-local/acervo.js`. Para testar a interface com Playwright e Chromium disponíveis, crie uma pasta para as capturas e use `RESULTADOS=dist node testar-chrome.cjs "dist/Cobra Tool - Chrome"`.

Os testes usam um hotel simulado. Nenhum teste exige uma compra no jogo. Veja [os créditos dos componentes](THIRD-PARTY-NOTICES.md).
