// ============================================================================
// FRASES DO CONTROLE  —  este é o arquivo para VOCÊ editar.
//
// Cada opção marcada na OS acrescenta uma frase num campo de texto:
//   - DEFEITOS_CONTROLE      -> campo "O que o cliente disse"
//   - DIAGNOSTICOS_CONTROLE  -> campo "Problema constatado"
// Ao desmarcar, o sistema remove a mesma frase do campo.
//
// Cada item tem:
//   id      -> nome interno. NÃO mude depois que já existirem OS usando (é como o sistema lembra o que foi marcado).
//              Use letras minúsculas, números e hífen. Não pode repetir.
//   rotulo  -> o nome curto que aparece no botão/caixa. Pode mudar à vontade.
//   frase   -> o texto que vai para o campo. Pode mudar à vontade (termine com ponto).
//
// Dica: se você mudar uma frase aqui, as OS antigas continuam com o texto antigo.
// Nelas, ao desmarcar a opção, o sistema não acha a frase nova e avisa para apagar à mão.
//
// Analógico magnético: tem também "modelos" e "fraseComModelo". Quando você escolhe o modelo,
// o sistema usa fraseComModelo, trocando {modelo} pelo nome escolhido.
// ============================================================================

// Modelos de analógico magnético (fixos, como combinado)
export const MODELOS_MAGNETICO = ["K-Silver", "TMR"];

// O que o cliente relatou -> vai para "O que o cliente disse"
export const DEFEITOS_CONTROLE = [
  {
    grupo: "Não funciona",
    itens: [
      { id: "nao-liga", rotulo: "Não liga", frase: "Controle não liga." },
      { id: "nao-conecta", rotulo: "Não conecta", frase: "Controle não conecta." },
      { id: "nao-carrega", rotulo: "Não carrega", frase: "Controle não carrega." },
      { id: "descarrega-rapido", rotulo: "Descarrega rápido", frase: "Bateria descarrega rápido." },
    ],
  },
  {
    grupo: "Uso",
    itens: [
      { id: "botoes-falhando", rotulo: "Botões falhando", frase: "Botões falhando." },
      { id: "gatilhos-falhando", rotulo: "Gatilhos falhando", frase: "Gatilhos falhando." },
    ],
  },
  {
    grupo: "Físico",
    itens: [
      { id: "carcaca-danificada", rotulo: "Carcaça danificada", frase: "Carcaça danificada." },
      { id: "desmontado", rotulo: "Desmontado", frase: "Controle chegou desmontado." },
      { id: "defeito-placa", rotulo: "Defeito na placa", frase: "Defeito na placa." },
      { id: "sujo", rotulo: "Sujo", frase: "Controle sujo." },
    ],
  },
  {
    grupo: "Pedido do cliente",
    itens: [
      { id: "pediu-magnetico", rotulo: "Pediu magnético", frase: "Cliente solicitou instalação de analógicos magnéticos." },
      { id: "trouxe-pecas", rotulo: "Cliente trouxe peças", frase: "Cliente forneceu as peças para o serviço." },
    ],
  },
];

// O que foi constatado -> vai para "Problema constatado"
export const DIAGNOSTICOS_CONTROLE = [
  {
    grupo: "Analógicos",
    itens: [
      { id: "troca-analogico-esq", rotulo: "Troca analóg. esq.", frase: "Analógico esquerdo com defeito: necessária a troca." },
      { id: "troca-analogico-dir", rotulo: "Troca analóg. dir.", frase: "Analógico direito com defeito: necessária a troca." },
      {
        id: "magnetico-esq",
        rotulo: "Magnético esq.",
        frase: "Necessária a instalação de analógico magnético esquerdo.",
        fraseComModelo: "Necessária a instalação de analógico magnético esquerdo ({modelo}).",
        modelos: MODELOS_MAGNETICO,
      },
      {
        id: "magnetico-dir",
        rotulo: "Magnético dir.",
        frase: "Necessária a instalação de analógico magnético direito.",
        fraseComModelo: "Necessária a instalação de analógico magnético direito ({modelo}).",
        modelos: MODELOS_MAGNETICO,
      },
      { id: "troca-thumbsticks", rotulo: "Troca thumbsticks", frase: "Necessária a troca das thumbsticks." },
    ],
  },
  {
    grupo: "Energia e limpeza",
    itens: [
      { id: "troca-bateria", rotulo: "Troca da bateria", frase: "Bateria desgastada: necessária a troca." },
      { id: "higienizacao", rotulo: "Higienização", frase: "Necessária a higienização do controle." },
    ],
  },
  {
    grupo: "Carcaça e borrachas",
    itens: [
      { id: "troca-carcaca", rotulo: "Troca da carcaça", frase: "Necessária a troca da carcaça." },
      { id: "troca-plastico-lb-rb", rotulo: "Plástico LB/RB", frase: "Necessária a troca do plástico LB/RB." },
      { id: "troca-manta", rotulo: "Troca da manta", frase: "Necessária a troca da manta." },
      { id: "borracha-botoes", rotulo: "Borracha botões", frase: "Necessária a troca da borracha dos botões." },
      { id: "borracha-gatilhos", rotulo: "Borracha gatilhos", frase: "Necessária a troca da borracha dos gatilhos." },
    ],
  },
  {
    grupo: "Placa",
    itens: [
      { id: "troca-peca-lb", rotulo: "Peça LB na placa", frase: "Necessária a troca da peça LB na placa." },
      { id: "troca-peca-rb", rotulo: "Peça RB na placa", frase: "Necessária a troca da peça RB na placa." },
    ],
  },
];
