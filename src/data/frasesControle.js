// ============================================================================
// FRASES DO CONTROLE  —  este é o arquivo para VOCÊ editar.
//
// Cada opção marcada na OS acrescenta uma frase num campo de texto:
//   - DEFEITOS_CONTROLE      -> campo "O que o cliente disse"
//   - DIAGNOSTICOS_CONTROLE  -> campo "Problema constatado"
//   - RECUSAS_CONTROLE       -> "Cliente não quer trocar ..." (também em "O que o cliente disse")
// Ao desmarcar, o sistema remove a mesma frase do campo.
//
// Campos de cada item:
//   id        -> nome interno. NÃO mude depois que já existirem OS usando (é como o sistema lembra o que foi marcado).
//                Use letras minúsculas, números e hífen. Não pode repetir em nenhuma das listas.
//   rotulo    -> o nome curto que aparece no botão. Pode mudar à vontade.
//   frase     -> o texto que vai para o campo. Pode mudar à vontade (termine com ponto).
//   principal -> (defeitos) aparece direto na tela; os demais ficam em "ver todos", no grupo do campo `grupo`.
//   grupo     -> em que grupo o item aparece no "ver todos".
//   sugere    -> (defeitos) ids dos diagnósticos sugeridos quando o defeito é marcado, na ordem em que aparecem.
//   lados     -> pede Esquerda/Direita. A frase vira um objeto com 4 versões:
//                nenhum (nenhum lado escolhido), esq, dir e ambos.
//   herdaLado -> (diagnósticos com lados) ao marcar, já vem com o mesmo lado do defeito indicado.
//   modelos   -> pede o modelo (K-Silver/TMR). Na frase, {modelo} vira " (K-Silver)" ou some se nenhum for escolhido.
//   botoes    -> abre a caixa para escolher quais botões. A frase tem 3 versões: nenhum, um ({botao}) e varios ({botoes}).
//   peca      -> peça que o serviço troca. Se o cliente recusar essa peça ("Cliente não quer fazer"),
//                a frase sai do texto e o botão aparece riscado.
//   recusas   -> (defeitos) peças oferecidas em "Cliente não quer fazer" quando o defeito é marcado.
//   antigo    -> opção que não é mais oferecida. Só aparece nas OS antigas que a marcaram, para poder desmarcar.
//
// Dica: se você mudar uma frase aqui, as OS antigas continuam com o texto antigo.
// Nelas, ao desmarcar a opção, o sistema não acha a frase nova e avisa para apagar à mão.
// ============================================================================

// Modelos de analógico magnético (fixos, como combinado)
export const MODELOS_MAGNETICO = ["K-Silver", "TMR"];

// Lados que os itens com `lados` oferecem
export const LADOS = [
  { id: "esq", rotulo: "Esquerda" },
  { id: "dir", rotulo: "Direita" },
];

// ----------------------------------------------------------------------------
// Botões que aparecem na caixa "Quais botões?".
// O campo "Aparelho" da OS diz qual lista mostrar (PlayStation ou Xbox); vazio, mostra as duas.
//   simbolo -> o que aparece na tecla
//   nome    -> como o botão aparece sozinho na frase ("Botão X não funciona.")
//   curto   -> como aparece numa lista ("Botões não funcionam: X, L2 e seta para cima.")
//   cor     -> cor do símbolo (azul, vermelho, roxo, verde, amarelo); sem cor, fica branco
//   posicao -> (setas) lugar na cruz do direcional
//   sugere  -> diagnósticos a mais sugeridos quando este botão é escolhido
// ----------------------------------------------------------------------------
const SETAS = (p) => [
  { id: `${p}-cima`, simbolo: "▲", nome: "Seta para cima", curto: "seta para cima", posicao: "cima", sugere: ["borracha-direcional"] },
  { id: `${p}-esquerda`, simbolo: "◀", nome: "Seta para a esquerda", curto: "seta para a esquerda", posicao: "esquerda", sugere: ["borracha-direcional"] },
  { id: `${p}-direita`, simbolo: "▶", nome: "Seta para a direita", curto: "seta para a direita", posicao: "direita", sugere: ["borracha-direcional"] },
  { id: `${p}-baixo`, simbolo: "▼", nome: "Seta para baixo", curto: "seta para baixo", posicao: "baixo", sugere: ["borracha-direcional"] },
];
const GATILHO = ["mola-gatilho", "borracha-gatilhos"];

export const BOTOES_CONTROLE = [
  {
    id: "ps",
    nome: "PlayStation",
    grupos: [
      {
        rotulo: "Botões",
        forma: "redondo",
        itens: [
          { id: "ps-x", simbolo: "✕", nome: "Botão X", curto: "X", cor: "azul" },
          { id: "ps-bola", simbolo: "○", nome: "Botão bola", curto: "bola", cor: "vermelho" },
          { id: "ps-quadrado", simbolo: "□", nome: "Botão quadrado", curto: "quadrado", cor: "roxo" },
          { id: "ps-triangulo", simbolo: "△", nome: "Botão triângulo", curto: "triângulo", cor: "verde" },
        ],
      },
      {
        rotulo: "Gatilhos",
        forma: "retangular",
        itens: [
          { id: "ps-l1", simbolo: "L1", nome: "Botão L1", curto: "L1" },
          { id: "ps-l2", simbolo: "L2", nome: "Gatilho L2", curto: "L2", sugere: GATILHO },
          { id: "ps-r1", simbolo: "R1", nome: "Botão R1", curto: "R1" },
          { id: "ps-r2", simbolo: "R2", nome: "Gatilho R2", curto: "R2", sugere: GATILHO },
        ],
      },
      { rotulo: "Setas", forma: "cruz", itens: SETAS("ps") },
      {
        rotulo: "Outros",
        forma: "retangular",
        itens: [
          { id: "ps-ps", simbolo: "PS", nome: "Botão PS", curto: "botão PS" },
          { id: "ps-touchpad", simbolo: "Touchpad", nome: "Touchpad", curto: "touchpad", sugere: ["flat-touchpad"] },
        ],
      },
    ],
  },
  {
    id: "xbox",
    nome: "Xbox",
    grupos: [
      {
        rotulo: "Botões",
        forma: "redondo",
        itens: [
          { id: "xbox-a", simbolo: "A", nome: "Botão A", curto: "A", cor: "verde" },
          { id: "xbox-b", simbolo: "B", nome: "Botão B", curto: "B", cor: "vermelho" },
          { id: "xbox-x", simbolo: "X", nome: "Botão X", curto: "X", cor: "azul" },
          { id: "xbox-y", simbolo: "Y", nome: "Botão Y", curto: "Y", cor: "amarelo" },
        ],
      },
      {
        rotulo: "Gatilhos",
        forma: "retangular",
        itens: [
          { id: "xbox-lb", simbolo: "LB", nome: "Botão LB", curto: "LB", sugere: ["troca-plastico-lb-rb", "troca-peca-lb"] },
          { id: "xbox-lt", simbolo: "LT", nome: "Gatilho LT", curto: "LT", sugere: GATILHO },
          { id: "xbox-rb", simbolo: "RB", nome: "Botão RB", curto: "RB", sugere: ["troca-plastico-lb-rb", "troca-peca-rb"] },
          { id: "xbox-rt", simbolo: "RT", nome: "Gatilho RT", curto: "RT", sugere: GATILHO },
        ],
      },
      { rotulo: "Setas", forma: "cruz", itens: SETAS("xbox") },
    ],
  },
];

// ----------------------------------------------------------------------------
// O que o cliente relatou -> vai para "O que o cliente disse"
// Os 8 com `principal: true` aparecem direto na tela, nesta ordem.
// ----------------------------------------------------------------------------
export const DEFEITOS_CONTROLE = [
  {
    id: "analogico",
    rotulo: "Analógico puxando",
    principal: true,
    lados: true,
    frase: {
      nenhum: "Analógico puxando sozinho.",
      esq: "Analógico esquerdo puxando sozinho.",
      dir: "Analógico direito puxando sozinho.",
      ambos: "Analógicos esquerdo e direito puxando sozinhos.",
    },
    sugere: ["troca-analogico", "magnetico"],
    recusas: ["analogico", "tampa"],
  },
  {
    id: "trocar-tampas",
    rotulo: "Trocar tampas",
    principal: true,
    lados: true,
    peca: "tampa",
    frase: { nenhum: "Trocar as tampas.", esq: "Trocar a tampa esquerda.", dir: "Trocar a tampa direita.", ambos: "Trocar as duas tampas." },
    sugere: [],
  },
  {
    id: "botao-falha",
    rotulo: "Botão não funciona",
    principal: true,
    botoes: true,
    frase: { nenhum: "Botão não funciona.", um: "{botao} não funciona.", varios: "Botões não funcionam: {botoes}." },
    sugere: ["troca-manta", "contatos-placa", "borracha-botoes"],
  },
  {
    id: "nao-liga",
    rotulo: "Não liga",
    principal: true,
    frase: "Controle não liga.",
    sugere: ["troca-manta", "ci-carga", "conector-carga", "placa-principal", "sem-conserto"],
  },
  { id: "nao-conecta", rotulo: "Não conecta", principal: true, frase: "Controle não conecta.", sugere: ["flat-lateral", "ci-carga", "conector-carga"] },
  {
    id: "nao-carrega",
    rotulo: "Não carrega",
    principal: true,
    frase: "Controle não carrega.",
    sugere: ["ci-carga", "conector-carga", "flat-carga", "sem-conserto"],
  },
  { id: "descarrega-rapido", rotulo: "Bateria dura pouco", principal: true, frase: "Bateria descarrega rápido.", sugere: ["troca-bateria", "bateria-inchada"] },
  { id: "pediu-magnetico", rotulo: "Pediu magnético", principal: true, frase: "Cliente solicitou instalação de analógicos magnéticos.", sugere: ["magnetico"] },
  // ---- "ver todos" ----
  {
    id: "botao-sozinho",
    rotulo: "Apertando sozinho",
    grupo: "Botões",
    botoes: true,
    frase: { nenhum: "Botão acionando sozinho.", um: "{botao} acionando sozinho.", varios: "Botões acionando sozinhos: {botoes}." },
    sugere: ["troca-manta", "curto-placa"],
  },
  {
    id: "botao-duro",
    rotulo: "Botão duro",
    grupo: "Botões",
    botoes: true,
    frase: {
      nenhum: "Botão só funciona apertando com força.",
      um: "{botao} só funciona apertando com força.",
      varios: "Botões só funcionam apertando com força: {botoes}.",
    },
    sugere: ["borracha-botoes", "higienizacao"],
  },
  { id: "so-cabo", rotulo: "Só funciona no cabo", grupo: "Energia e físico", frase: "Controle só funciona ligado no cabo.", sugere: ["troca-bateria", "ci-carga"] },
  { id: "liquido", rotulo: "Caiu líquido", grupo: "Energia e físico", frase: "Cliente informou que caiu líquido no controle.", sugere: ["oxidacao", "troca-manta", "sem-conserto"] },
  { id: "carcaca-danificada", rotulo: "Carcaça danificada", grupo: "Energia e físico", frase: "Carcaça danificada.", sugere: ["troca-carcaca"] },
  { id: "sujo", rotulo: "Sujo", grupo: "Energia e físico", frase: "Controle sujo.", sugere: ["higienizacao"] },
  { id: "desmontado", rotulo: "Chegou desmontado", grupo: "Outros", frase: "Controle chegou desmontado.", sugere: [] },
  { id: "trouxe-pecas", rotulo: "Cliente trouxe peças", grupo: "Outros", frase: "Cliente forneceu as peças para o serviço.", sugere: [] },
  { id: "garantia", rotulo: "Garantia", grupo: "Outros", frase: "Retorno em garantia.", sugere: [] },
  // ---- antigos (só para desmarcar nas OS que já os usam) ----
  { id: "botoes-falhando", rotulo: "Botões falhando", antigo: true, frase: "Botões falhando.", sugere: [] },
  { id: "gatilhos-falhando", rotulo: "Gatilhos falhando", antigo: true, frase: "Gatilhos falhando.", sugere: [] },
  { id: "defeito-placa", rotulo: "Defeito na placa", antigo: true, frase: "Defeito na placa.", sugere: [] },
];

// ----------------------------------------------------------------------------
// O que foi constatado -> vai para "Problema constatado"
// Aparecem sugeridos pelo defeito; todos ficam em "ver todos os diagnósticos", no grupo indicado.
// ----------------------------------------------------------------------------
export const DIAGNOSTICOS_CONTROLE = [
  {
    id: "troca-analogico",
    rotulo: "Trocar analógico",
    grupo: "Analógicos",
    lados: true,
    herdaLado: "analogico",
    peca: "analogico",
    frase: {
      nenhum: "Analógico com defeito: necessária a troca.",
      esq: "Analógico esquerdo com defeito: necessária a troca.",
      dir: "Analógico direito com defeito: necessária a troca.",
      ambos: "Analógicos esquerdo e direito com defeito: necessária a troca.",
    },
  },
  {
    id: "magnetico",
    rotulo: "Magnético",
    grupo: "Analógicos",
    lados: true,
    herdaLado: "analogico",
    peca: "analogico",
    modelos: MODELOS_MAGNETICO,
    frase: {
      nenhum: "Necessária a instalação de analógicos magnéticos{modelo}.",
      esq: "Necessária a instalação de analógico magnético esquerdo{modelo}.",
      dir: "Necessária a instalação de analógico magnético direito{modelo}.",
      ambos: "Necessária a instalação de analógicos magnéticos esquerdo e direito{modelo}.",
    },
  },
  { id: "troca-manta", rotulo: "Trocar manta", grupo: "Botões e gatilhos", peca: "manta", frase: "Necessária a troca da manta." },
  { id: "contatos-placa", rotulo: "Contatos da placa", grupo: "Botões e gatilhos", frase: "Contatos dos botões na placa danificados." },
  { id: "borracha-botoes", rotulo: "Borracha dos botões", grupo: "Botões e gatilhos", frase: "Necessária a troca da borracha dos botões." },
  { id: "borracha-direcional", rotulo: "Borracha do direcional", grupo: "Botões e gatilhos", frase: "Necessária a troca da borracha do direcional." },
  { id: "mola-gatilho", rotulo: "Mola do gatilho", grupo: "Botões e gatilhos", frase: "Necessária a troca da mola do gatilho." },
  { id: "borracha-gatilhos", rotulo: "Borracha dos gatilhos", grupo: "Botões e gatilhos", frase: "Necessária a troca da borracha dos gatilhos." },
  { id: "troca-plastico-lb-rb", rotulo: "Plástico LB/RB", grupo: "Botões e gatilhos", frase: "Necessária a troca do plástico LB/RB." },
  { id: "troca-peca-lb", rotulo: "Peça LB na placa", grupo: "Botões e gatilhos", frase: "Necessária a troca da peça LB na placa." },
  { id: "troca-peca-rb", rotulo: "Peça RB na placa", grupo: "Botões e gatilhos", frase: "Necessária a troca da peça RB na placa." },
  { id: "flat-touchpad", rotulo: "Flat do touchpad", grupo: "Botões e gatilhos", frase: "Flat do touchpad solto." },
  { id: "troca-bateria", rotulo: "Trocar bateria", grupo: "Energia", peca: "bateria", frase: "Bateria desgastada: necessária a troca." },
  { id: "bateria-inchada", rotulo: "Bateria inchada", grupo: "Energia", peca: "bateria", frase: "Bateria inchada: necessária a troca." },
  { id: "ci-carga", rotulo: "CI de carga", grupo: "Energia", frase: "CI de carga com defeito: necessária a troca." },
  { id: "conector-carga", rotulo: "Conector de carga", grupo: "Energia", peca: "conector", frase: "Conector de carga com defeito: necessária a troca." },
  { id: "flat-carga", rotulo: "Flat de carga", grupo: "Energia", frase: "Flat do conector de carga com defeito." },
  { id: "flat-lateral", rotulo: "Flat lateral", grupo: "Placa e carcaça", frase: "Flat lateral com defeito." },
  { id: "curto-placa", rotulo: "Curto na placa", grupo: "Placa e carcaça", frase: "Placa principal em curto." },
  { id: "placa-principal", rotulo: "Placa principal", grupo: "Placa e carcaça", frase: "Placa principal com defeito." },
  { id: "oxidacao", rotulo: "Oxidação", grupo: "Placa e carcaça", frase: "Oxidação causada por líquido." },
  { id: "troca-carcaca", rotulo: "Trocar carcaça", grupo: "Placa e carcaça", peca: "carcaca", frase: "Necessária a troca da carcaça." },
  { id: "higienizacao", rotulo: "Higienização", grupo: "Placa e carcaça", frase: "Necessária a higienização do controle." },
  { id: "sem-conserto", rotulo: "Sem conserto", grupo: "Placa e carcaça", frase: "Controle sem conserto." },
  // ---- antigos (só para desmarcar nas OS que já os usam) ----
  { id: "troca-analogico-esq", rotulo: "Troca analóg. esq.", antigo: true, frase: "Analógico esquerdo com defeito: necessária a troca." },
  { id: "troca-analogico-dir", rotulo: "Troca analóg. dir.", antigo: true, frase: "Analógico direito com defeito: necessária a troca." },
  {
    id: "magnetico-esq",
    rotulo: "Magnético esq.",
    antigo: true,
    frase: "Necessária a instalação de analógico magnético esquerdo.",
    fraseComModelo: "Necessária a instalação de analógico magnético esquerdo ({modelo}).",
  },
  {
    id: "magnetico-dir",
    rotulo: "Magnético dir.",
    antigo: true,
    frase: "Necessária a instalação de analógico magnético direito.",
    fraseComModelo: "Necessária a instalação de analógico magnético direito ({modelo}).",
  },
  { id: "troca-thumbsticks", rotulo: "Troca thumbsticks", antigo: true, frase: "Necessária a troca das thumbsticks." },
];

// ----------------------------------------------------------------------------
// "Cliente não quer fazer…": peças que o cliente não quer trocar.
// Viram UMA frase em "O que o cliente disse", juntando as marcadas:
//   "Cliente não quer trocar o analógico direito e a manta."
// `texto` é como a peça entra na frase (com lados: nenhum = as duas, esq, dir, ambos).
// ----------------------------------------------------------------------------
export const RECUSAS_CONTROLE = {
  frase: "Cliente não quer trocar {pecas}.",
  itens: [
    {
      id: "recusa-analogico",
      rotulo: "Analógico",
      peca: "analogico",
      lados: true,
      texto: { nenhum: "os analógicos", esq: "o analógico esquerdo", dir: "o analógico direito", ambos: "os dois analógicos" },
    },
    {
      id: "recusa-tampa",
      rotulo: "Tampa",
      peca: "tampa",
      lados: true,
      texto: { nenhum: "as tampas", esq: "a tampa esquerda", dir: "a tampa direita", ambos: "as duas tampas" },
    },
    { id: "recusa-manta", rotulo: "Manta", peca: "manta", texto: "a manta" },
    { id: "recusa-bateria", rotulo: "Bateria", peca: "bateria", texto: "a bateria" },
    { id: "recusa-conector", rotulo: "Conector", peca: "conector", texto: "o conector de carga" },
    { id: "recusa-carcaca", rotulo: "Carcaça", peca: "carcaca", texto: "a carcaça" },
  ],
};
