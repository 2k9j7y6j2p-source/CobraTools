# Gerador inteligente de quartos — contrato entre as partes

Pasta: `~/Documents/Habblet/gerador/`. JavaScript puro, sem dependências, funcionando no node (`require`) E no navegador (script comum).
Todo arquivo segue o molde de `base.js`: `(function (G) { … ; if (typeof module !== 'undefined' && module.exports) module.exports = G; })(globalThis.GQ = globalThis.GQ || {});`
Textos e comentários em português, curtos. Sem `Math.random()`: use `G.sorteio(semente)`.

| Arquivo | Dono | Entrega |
|---|---|---|
| base.js | sessão principal | sorteio, pegada, giro, celulas, exportar |
| arquitetura.js | sessão principal | `G.planta(spec, rng)` → plano |
| kit.js (gerado por ferramentas/kit.py + ferramentas/temas.py) | agente KIT | `G.MOBIS`, `G.TEMAS` |
| decoracao.js | agente DECORAÇÃO | `G.decorar(plano, spec, rng)` (mexe em plano.itens) |
| texto.js | agente TEXTO | `G.interpretar(texto)`, `G.sugerirPedidos(semente, n, filtros)` |
| correcao.js | agente CORREÇÃO | `G.corrigir(plano, spec)` → `{plano, relatorio}` |
| motor.js | sessão principal | `G.gerar(texto, opcoes)`, `G.variantes(texto, n)` |
| pagina.html, montar.js, gerador.user.js | agente PÁGINA | página e empacotamento |

Cada pessoa edita SÓ os seus arquivos (e testes em `testes/<parte>.test.js`, rodados com `node`). Se faltar algo no arquivo de outra, diga no relatório final.

## Espaço
- Grade x (direita), y (frente). A câmera vê a face da FRENTE (+y) e a da DIREITA (+x). Fundo = y pequeno; esquerda = x pequeno. O que está na frente esconde o que está atrás: algo de altura h esconde ~h casas na diagonal (x-1,y-1).
- rot 4 = mobi virado para a frente (+y): encosta na parede do fundo. rot 2 = virado para a direita (+x): encosta na parede da esquerda. rot 0 = vira para o fundo, rot 6 = para a esquerda. Em rot 2/6 largura e fundo trocam (`G.pegada`). Só use giro existente: `G.giro(c, rot)`.
- x,y do item = canto de menor x e menor y da pegada. z = altura ABSOLUTA da base.
- Andares são NÍVEIS do chão (heightmap): térreo 0, 2º andar 4, 3º andar 8. Cada casa tem um só nível; andares de cima ficam mais para o fundo, como casa de boneca aberta na frente, então tudo aparece.

## Mobi em G.MOBIS[classname]
`{id, n (nome), w, d (largura/fundo em rot 0/4), z (altura de empilhar), top (altura do desenho), pisa, senta, deita, dirs:[0,2,4,6], cor:'rrggbb', est}`. Só entram mobis medidos e com número único (gem==1).

## spec (saída de interpretar)
```js
{ texto, tema:'moderno', tipo:'casa', tamanho:'p'|'m'|'g', andares:1..4,
  comodos:[{tipo:'quarto', qtd:2}],            // tipos abaixo
  exterior:{jardim:true, piscina:false, garagem:false, churrasqueira:false, varanda:false, fonte:false, praia:false},
  cores:{parede:null, telhado:null, moveis:null},   // 'azul', 'vermelho'… ou null
  telhado:'detalhado'|'plano'|'nenhum', modo:'aberta'|'fechada',  // fechada = fachada com telhado inteiro
  arquetipo:null|'L'|'U'|…, limite:1500,
  extras:[{texto:'piano', qtd:1, comodo:null}], // mobis pedidos pelo nome, resolvidos no catálogo
  sem:['planta','tv'],                          // negações ("sem plantas") em nomes de papel ou de cômodo
  entendido:['…'], ignorado:['…'] }
```
Tipos de cômodo: sala, quarto, quartoInfantil, cozinha, jantar, banheiro, escritorio, biblioteca, closet, corredor, varanda, salaTrono, salao, taverna, masmorra, arsenal, laboratorio, loja, cafe, bar, palco, academia, jogos, recepcao, capela, deposito, spa.
Áreas externas: jardim, piscina, praia, garagem, churrasco, entrada.

## plano (saída de planta)
```js
{ W, H, alt:[[…]] (alt[y][x], -1 = vazio), porta:{x,y,dir}, arquetipo, assinatura, andares, tema,
  salas:[{ id, tipo, externo:false, andar:0, nivel:0, ret:{x,y,w,h},     // retângulo LIVRE por dentro (sem paredes)
           parede:{N:true, O:true, S:false, L:false},                     // lados com parede alta (N=fundo, O=esquerda)
           passagens:[[x,y]] }],                                          // casas da sala que são porta/escada/caminho: manter livres
  ocupado:{'x,y':true},     // casas com parede/estrutura: nada em cima
  reservado:{'x,y':true},   // passagem: pode ter piso/tapete, nunca mobi que bloqueie
  itens:[{c, x, y, z, rot, st, grupo, sala}] }   // grupo: parede, telhado, escada, piso, guarda, janela, porta, movel, luz, planta, tapete, enfeite, externo
```
A arquitetura já coloca paredes, telhado, escadas, janelas, guarda-corpo e os PISOS das salas. Piso é um item `grupo:'piso'`; mobi sobre ele usa z = nivel (o piso é fininho).

## G.TEMAS[id]
```js
{ nome, sinonimos:['…'],
  parede:{c, frente:4, lado:2, w:1, pilha:1},      // painel de 4 de altura; w = comprimento; pilha = quantos empilhar p/ chegar a 4
  paredesAlt:[…mesma forma…],                       // outras opções boas do tema
  cantoz?:…, divisoria:{c, frente, lado, w, alt:~1}, // meia-parede entre cômodos
  piso:{padrao:[c…], quarto:[…], cozinha:[…], banheiro:[…], externo:[…], caminho:[…], grama:[…]},  // 2x2 ou 1x1
  telhado:[{c, passo:0.5, cor:'vermelho'}], torre:null|{c,w,d},
  janela:{c, modo:'frente'|'vao', z, w, frente, lado}, porta:{c, modo, z, w, frente, lado},
  guarda:{c, frente, lado, w}, degrau:{c, z:1}, pilar:{c},
  papeis:{ cama:[c…], … } }                         // melhores primeiro; nunca vazio sem estar em G.PAPEIS
```
`G.PAPEIS` = mesma lista de papéis com opções neutras, usada quando o tema não tem. `G.papel(tema, papel)` → lista (tema + neutras).
Papéis: cama, camaSolteiro, criado, abajur, luzMesa, guardaRoupa, tapeteG, tapeteP, sofa, poltrona, mesaCentro, tv, rack, estante, lareira, mesaJantar, cadeira, balcao, pia, fogao, geladeira, armarioCozinha, banqueta, vasoSanitario, piaBanheiro, banheira, chuveiro, escrivaninha, computador, cadeiraEscritorio, trono, tocha, estandarte, estatua, armadura, bau, barril, planta, plantaG, arvore, arbusto, flor, poste, bancoExterno, fonte, piscina, espreguicadeira, guardaSol, churrasqueira, carro, instrumento, caixaSom, mesaCafe, vitrine, livros, bebida, louca, brinquedo, esporte, jogo, altar, caldeirao, comida.

Temas mínimos: moderno, luxo, rustico, gotico, medieval, pirata, praia, brasileiro, natal, oriental, floresta, magia, grego, retro, kawaii, industrial.

## Regras de gosto (aprendidas com quem usa)
Nada flutuando; portas nunca no ar; escada perto da entrada; poucas luzes de brilho; nada de sombra falsa no chão; sem faixas vazias de grama; telhado detalhado de beirada reta, inclinação baixa (0.35–0.5), nunca maior que a casa, nunca "Tetris"; móveis com proporção real e virados certo; mobis da mesma coleção/cor juntos.

## Prévia
`ferramentas/ver.py arquivo.json saida.jpg` desenha a cópia como no jogo.
