window.COBRA_LAB_DATA = {
  "version": "3.2.157.0",
  "componentVersion": "somente utilitários locais",
  "categories": [
    {
      "id": "construcao",
      "title": "Construção"
    },
    {
      "id": "copias",
      "title": "Cópias e projetos"
    },
    {
      "id": "wired",
      "title": "Wired"
    },
    {
      "id": "chat",
      "title": "Texto do jogo"
    },
    {
      "id": "aparencia",
      "title": "Janelas e aparência"
    },
    {
      "id": "desempenho",
      "title": "Desempenho"
    },
    {
      "id": "jogos",
      "title": "Jogos locais"
    }
  ],
  "items": [
    {
      "id": "mover",
      "title": "Mover mobis",
      "description": "Abra o comando local para mover um mobi entre os pontos A e B da régua.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "commands",
      "selector": "[data-cmd=\":mover\"]",
      "command": ":mover"
    },
    {
      "id": "mover-area",
      "title": "Mover área",
      "description": "Abra o comando para deslocar seus mobis da área selecionada.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "commands",
      "selector": "[data-cmd=\":moverarea\"]",
      "command": ":moverarea"
    },
    {
      "id": "duplicar",
      "title": "Salvar área como projeto",
      "description": "Salve seus mobis da área A–B como projeto para montar depois.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "commands",
      "selector": "[data-cmd=\":duplicar\"]",
      "command": ":duplicar"
    },
    {
      "id": "substituir",
      "title": "Substituir materiais",
      "description": "Troque materiais no projeto carregado usando a ferramenta local.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "commands",
      "selector": "[data-cmd=\":substituir\"]",
      "command": ":substituir"
    },
    {
      "id": "recolher",
      "title": "Recolher área",
      "description": "Selecione seus mobis pela régua; o recolhimento continua exigindo confirmação.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "commands",
      "selector": "[data-cmd=\":pickarea\"]",
      "command": ":pickarea"
    },
    {
      "id": "formas",
      "title": "Formas e estruturas",
      "description": "Abra o gerador local de estruturas do projeto.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "commands",
      "selector": "[data-cmd=\":formas\"]",
      "command": ":formas"
    },
    {
      "id": "regua",
      "title": "Régua e medidas",
      "description": "Marque A e B e confira medidas antes de mover ou recolher.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "area"
    },
    {
      "id": "construtor",
      "title": "Modo construtor",
      "description": "Controles nativos de colocação, altura, estado e giro.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "construction"
    },
    {
      "id": "altura",
      "title": "Altura ao colocar",
      "description": "Abra o ajuste :up do Cobra Tool.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "construction",
      "selector": "[data-o=\"cnUp\"]"
    },
    {
      "id": "estado",
      "title": "Estado ao colocar",
      "description": "Abra o ajuste :state do Cobra Tool.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "construction",
      "selector": "[data-o=\"cnSt\"]"
    },
    {
      "id": "giro",
      "title": "Giro ao colocar",
      "description": "Abra o ajuste :spin do Cobra Tool.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "construction",
      "selector": "[data-o=\"cnSp\"]"
    },
    {
      "id": "parede",
      "title": "Mobis de parede",
      "description": "Abra as ferramentas de parede do Cobra Tool.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "wall"
    },
    {
      "id": "parede-livre",
      "title": "Parede no chão",
      "description": "Abra o controle local de parede livre; depende da compatibilidade do cliente.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "construction",
      "selector": "[data-o=\"cnWallFree\"]"
    },
    {
      "id": "catalogo",
      "title": "Catálogo do hotel",
      "description": "Abra o catálogo do próprio Habblet e consulte os mobis disponíveis.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "catalog"
    },
    {
      "id": "opaco",
      "title": "Mobi sem transparência ao mover",
      "description": "Ajuste local da prévia quando o motor de renderização do cliente estiver disponível.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "toggle",
      "key": "bananablet-construction-mobi-opaco",
      "default": true
    },
    {
      "id": "copias",
      "title": "Copiar e importar quarto",
      "description": "Abra o painel nativo de cópias, importação e exportação.",
      "category": "copias",
      "categoryTitle": "Cópias e projetos",
      "type": "native",
      "route": "copies"
    },
    {
      "id": "backup",
      "title": "Backup e restauração",
      "description": "Use os controles locais de backup e restauração de projetos.",
      "category": "copias",
      "categoryTitle": "Cópias e projetos",
      "type": "native",
      "route": "tools",
      "selector": "[data-a=\"cnBackup\"]"
    },
    {
      "id": "architect",
      "title": "Cobra Architect",
      "description": "Editor e prévia de projetos locais.",
      "category": "copias",
      "categoryTitle": "Cópias e projetos",
      "type": "native",
      "route": "architect"
    },
    {
      "id": "estudio",
      "title": "Estúdio de construção",
      "description": "Crie e edite projetos no estúdio local do Cobra Tool.",
      "category": "copias",
      "categoryTitle": "Cópias e projetos",
      "type": "native",
      "route": "project"
    },
    {
      "id": "modelos",
      "title": "Modelos e recortes",
      "description": "Abra a biblioteca local de modelos e recortes.",
      "category": "copias",
      "categoryTitle": "Cópias e projetos",
      "type": "native",
      "route": "models"
    },
    {
      "id": "floor",
      "title": "Editor de piso",
      "description": "Abra a ferramenta Floor do próprio Cobra Tool.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "floor"
    },
    {
      "id": "wired-painel",
      "title": "Painel de Wireds",
      "description": "Abra o painel para copiar, montar ou aprender a usar Wireds.",
      "category": "wired",
      "categoryTitle": "Wired",
      "type": "native",
      "route": "wired"
    },
    {
      "id": "wired-copia",
      "title": "Copiar e colar Wireds",
      "description": "Leia o quarto, escolha as pilhas e cole o sistema no destino.",
      "category": "wired",
      "categoryTitle": "Wired",
      "type": "native",
      "route": "wired"
    },
    {
      "id": "avancado",
      "title": "Configurações avançadas abertas",
      "description": "Mostre as opções avançadas na janela nativa de Wired.",
      "category": "wired",
      "categoryTitle": "Wired",
      "type": "toggle",
      "key": "bananablet-wired-advanced-open",
      "default": true
    },
    {
      "id": "fontes",
      "title": "Ícones das fontes",
      "description": "Use ícones para escolher fontes na janela nativa.",
      "category": "wired",
      "categoryTitle": "Wired",
      "type": "toggle",
      "key": "bananablet-wired-source-icons",
      "default": true
    },
    {
      "id": "vizinhanca",
      "title": "Zoom do seletor de vizinhança",
      "description": "Amplie e navegue pela seleção de vizinhança no editor.",
      "category": "wired",
      "categoryTitle": "Wired",
      "type": "toggle",
      "key": "bananablet-wired-neighborhood",
      "default": true
    },
    {
      "id": "enter",
      "title": "Salvar Wired com Enter",
      "description": "Atalho na janela de Wired, respeitando o campo de chat.",
      "category": "wired",
      "categoryTitle": "Wired",
      "type": "toggle",
      "key": "bananablet-wired-enter-save",
      "default": true
    },
    {
      "id": "wired-guia",
      "title": "Explicações de Wireds",
      "description": "Entenda cada caixa e veja como ligar um tapete a uma porta.",
      "category": "wired",
      "categoryTitle": "Wired",
      "type": "native",
      "route": "wired-guia"
    },
    {
      "id": "copiar-balao",
      "title": "Copiar mensagem do balão",
      "description": "Botão local para copiar o texto de uma mensagem.",
      "category": "chat",
      "categoryTitle": "Texto do jogo",
      "type": "toggle",
      "key": "bananablet-copiar-balao",
      "default": true
    },
    {
      "id": "selecionar-texto",
      "title": "Selecionar texto do jogo",
      "description": "Selecione texto das janelas para copiar pelo navegador.",
      "category": "chat",
      "categoryTitle": "Texto do jogo",
      "type": "toggle",
      "key": "bananablet-selecionar-texto",
      "default": true
    },
    {
      "id": "copiar-nome",
      "title": "Copiar nome do mobi",
      "description": "Copie o nome mostrado na ficha do mobi.",
      "category": "chat",
      "categoryTitle": "Texto do jogo",
      "type": "toggle",
      "key": "bananablet-copiar-nome-mobi",
      "default": true
    },
    {
      "id": "minimizar",
      "title": "Minimizar janelas",
      "description": "Recolha janelas do cliente para suas barras de título.",
      "category": "aparencia",
      "categoryTitle": "Janelas e aparência",
      "type": "toggle",
      "key": "bananablet-janelas-minimizar",
      "default": true
    },
    {
      "id": "animar",
      "title": "Animar janelas",
      "description": "Animações locais de abertura e fechamento.",
      "category": "aparencia",
      "categoryTitle": "Janelas e aparência",
      "type": "toggle",
      "key": "bananablet-janelas-animacao",
      "default": true
    },
    {
      "id": "aparencia",
      "title": "Cobra Experience",
      "description": "Aparência e opções locais já incluídas no Cobra Tool.",
      "category": "aparencia",
      "categoryTitle": "Janelas e aparência",
      "type": "native",
      "route": "experience"
    },
    {
      "id": "fps",
      "title": "Limite de FPS",
      "description": "Abra o controle de FPS do Cobra Tool.",
      "category": "desempenho",
      "categoryTitle": "Desempenho",
      "type": "native",
      "route": "tools",
      "selector": "[data-o=\"cnFps\"]"
    },
    {
      "id": "comandos",
      "title": "Comandos locais",
      "description": "Consulte os comandos do Cobra Tool e do hotel.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "native",
      "route": "commands"
    },
    {
      "id": "altura-executavel",
      "title": "Controle direto de altura",
      "description": "Defina a altura dos próximos mobis aqui, sem abrir outro painel.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "executable"
    },
    {
      "id": "altura-etiqueta",
      "title": "Altura junto ao cursor",
      "description": "Exibe a altura selecionada ao lado do cursor enquanto :up está ligado.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "toggle",
      "key": "cobra-altura-etiqueta",
      "default": false
    },
    {
      "id": "altura-historico",
      "title": "Histórico de alturas",
      "description": "Registra colocações e mudanças de altura dos seus mobis neste quarto e permite reutilizar a altura.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "toggle",
      "key": "cobra-altura-historico",
      "default": false
    },
    {
      "id": "card-quarto-fixo",
      "title": "Manter informações do quarto abertas",
      "description": "Fixa o cartão de informações do navegador para poder ler e selecionar seu texto.",
      "category": "aparencia",
      "categoryTitle": "Janelas e aparência",
      "type": "toggle",
      "key": "bananablet-card-quarto-aberto",
      "default": false
    },
    {
      "id": "cores-hex",
      "title": "Cores HEX no tonalizador",
      "description": "Substitui o seletor de cores do tonalizador por controles HEX e matiz no próprio jogo.",
      "category": "aparencia",
      "categoryTitle": "Janelas e aparência",
      "type": "toggle",
      "key": "cobra-cores-hex",
      "default": false
    },
    {
      "id": "manter-sessao",
      "title": "Manter sessão do hotel",
      "description": "Quando ativado, consulta /settings no próprio Habblet a cada quatro minutos para renovar a sessão existente.",
      "category": "desempenho",
      "categoryTitle": "Desempenho",
      "type": "toggle",
      "key": "bananablet-manter-sessao",
      "default": false
    },
    {
      "id": "parede-local",
      "title": "Ler posição de parede",
      "description": "Leia e confira os componentes de uma posição de parede do cliente.",
      "category": "construcao",
      "categoryTitle": "Construção",
      "type": "executable"
    },
    {
      "id": "jogo-xadrez",
      "title": "Xadrez local",
      "description": "Partida local para duas pessoas no mesmo dispositivo, usando as regras extraídas.",
      "category": "jogos",
      "categoryTitle": "Jogos locais",
      "type": "executable"
    },
    {
      "id": "jogo-dama",
      "title": "Damas local",
      "description": "Partida local para duas pessoas no mesmo dispositivo, usando as regras extraídas.",
      "category": "jogos",
      "categoryTitle": "Jogos locais",
      "type": "executable"
    }
  ]
};
