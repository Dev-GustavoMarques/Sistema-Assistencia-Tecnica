// ============================================================================
// FRASES DO CONSOLE  —  este é o arquivo para VOCÊ editar.
//
// Funciona como o arquivo de frases do Controle (frasesControle.js). Cada opção marcada na OS acrescenta
// uma frase num campo de texto:
//   - DEFEITOS_CONSOLE      -> campo "O que o cliente disse"
//   - DIAGNOSTICOS_CONSOLE  -> campo "Problema constatado"
//   - RECUSAS_CONSOLE       -> "Cliente não quer trocar ..." (também em "O que o cliente disse")
// Ao desmarcar, o sistema remove a mesma frase do campo.
//
// A lista e a ordem das sugestões saíram das OS de console do sistema antigo: o diagnóstico mais comum
// de cada defeito vem primeiro.
//
// Campos de cada item:
//   id        -> nome interno. NÃO mude depois que já existirem OS usando (é como o sistema lembra o que foi marcado).
//                Use letras minúsculas, números e hífen. Não pode repetir dentro deste arquivo.
//   rotulo    -> o nome curto que aparece no botão. Pode mudar à vontade.
//   frase     -> o texto que vai para o campo. Pode mudar à vontade (termine com ponto).
//                Nas OS antigas, ao desmarcar, o sistema não acha a frase nova e avisa para apagar à mão.
//   principal -> (defeitos) aparece direto na tela; os demais ficam em "ver todos", no grupo do campo `grupo`.
//   grupo     -> em que grupo o item aparece no "ver todos".
//   sugere    -> (defeitos) ids dos diagnósticos sugeridos quando o defeito é marcado, do mais comum para o
//                menos comum. Pode ser uma lista só, ou um objeto com uma lista por aparelho:
//                  base -> PS4 e aparelho vazio ou desconhecido (PS2, Switch...)
//                  ps5, ps3, xbox (Xbox One e Series), x360 -> quando o campo "Aparelho" é desse console
//                O aparelho sem lista própria usa a `base`.
//   modelos   -> opções de escolha única grudadas no botão marcado (ex.: 500 GB / 1 TB / 2 TB).
//                Se a frase for um texto, {modelo} vira " (1 TB)" ou some se nenhuma for escolhida.
//                Se a frase for um objeto, cada opção tem a sua frase, e `nenhum` é a frase sem escolha.
//   so        -> aparelhos em que o item aparece (ex.: ["ps5"] para o metal líquido). Com o campo
//                "Aparelho" vazio, aparece sempre.
//   peca      -> peça que o serviço troca. Se o cliente recusar essa peça ("Cliente não quer fazer"),
//                a frase sai do texto e o botão aparece riscado.
//   recusas   -> (defeitos) peças oferecidas em "Cliente não quer fazer" quando o defeito é marcado.
// ============================================================================

// Nome de cada aparelho no título "sugestões para ..." do diagnóstico
export const NOMES_PLATAFORMA = { ps5: "PS5", ps4: "PS4", ps3: "PS3", xbox: "Xbox One/Series", x360: "Xbox 360" };

// ----------------------------------------------------------------------------
// O que o cliente relatou -> vai para "O que o cliente disse"
// Os 8 com `principal: true` aparecem direto na tela, nesta ordem (a dos defeitos mais comuns).
// ----------------------------------------------------------------------------
export const DEFEITOS_CONSOLE = [
  {
    id: "nao-liga",
    rotulo: "Não liga",
    principal: true,
    frase: "Console não liga.",
    sugere: {
      base: ["fonte", "curto-12v", "regulador", "cxd", "poeira"],
      ps5: ["fonte", "curto-12v", "metal-liquido"],
      ps3: ["fonte", "curto-12v", "regulador", "botao-flat"],
      xbox: ["fonte", "curto-12v", "regulador", "memorias", "chipset"],
      x360: ["regulador", "chipset", "curto-12v"],
    },
    recusas: ["fonte"],
  },
  {
    id: "liga-desliga",
    rotulo: "Liga e desliga",
    principal: true,
    frase: "Liga e desliga em seguida.",
    sugere: {
      base: ["fonte", "regulador", "curto-12v", "memorias", "cxd", "poeira"],
      ps5: ["curto-12v", "metal-liquido", "fonte"],
      xbox: ["regulador", "chipset", "memorias", "curto-12v"],
      x360: ["regulador", "chipset"],
    },
    recusas: ["fonte"],
  },
  {
    id: "sem-imagem",
    rotulo: "Sem imagem",
    principal: true,
    frase: "Liga, mas não dá imagem na TV.",
    sugere: {
      base: ["ci-hdmi", "conector-hdmi", "regulador"],
      ps5: ["conector-hdmi", "ci-hdmi", "metal-liquido"],
      xbox: ["hd", "ci-hdmi", "conector-hdmi"],
      x360: ["chipset", "ci-hdmi"],
    },
    recusas: ["conector-hdmi", "hd"],
  },
  {
    id: "aquecendo",
    rotulo: "Aquecendo",
    principal: true,
    frase: "Mostra mensagem de aquecimento.",
    sugere: { base: ["cooler-defeito", "poeira"], ps5: ["metal-liquido", "cooler-defeito", "poeira", "oxidacao"] },
    recusas: ["cooler", "pasta", "metal"],
  },
  {
    id: "cooler",
    rotulo: "Cooler",
    principal: true,
    modelos: ["Parado", "Barulho"],
    frase: { nenhum: "Cooler com problema.", Parado: "Cooler parado.", Barulho: "Cooler barulhento (acelerado)." },
    sugere: { base: ["cooler-defeito", "poeira"], ps5: ["cooler-defeito", "metal-liquido", "poeira"] },
    recusas: ["cooler", "pasta"],
  },
  {
    id: "nao-inicia",
    rotulo: "Não inicia o sistema",
    principal: true,
    frase: "Não inicia o sistema.",
    sugere: { base: ["hd", "ci-armazenamento", "sistema", "leitor-defeito"], ps5: ["sistema", "metal-liquido"], xbox: ["hd", "sistema"] },
    recusas: ["hd"],
  },
  {
    id: "leitor",
    rotulo: "Leitor de disco",
    principal: true,
    frase: "Leitor não lê os discos.",
    sugere: ["leitor-defeito", "botao-flat"],
    recusas: ["leitor"],
  },
  {
    id: "pediu-limpeza",
    rotulo: "Pediu limpeza",
    principal: true,
    frase: "Cliente pediu limpeza preventiva.",
    sugere: { base: ["poeira", "cooler-defeito"], ps5: ["poeira", "metal-liquido", "cooler-defeito"] },
    recusas: ["pasta", "metal"],
  },
  // ---- em "ver todos" ----
  {
    id: "desliga-jogando",
    rotulo: "Desliga jogando",
    grupo: "Energia",
    frase: "Desliga sozinho depois de um tempo ligado.",
    sugere: { base: ["fonte", "cooler-defeito", "poeira"], ps5: ["metal-liquido", "cooler-defeito", "poeira"] },
    recusas: ["fonte", "cooler"],
  },
  { id: "luz-erro", rotulo: "Luz vermelha / erro", grupo: "Energia", frase: "Mostra luz vermelha (ou código de erro) ao ligar.", sugere: { base: ["cxd", "ci-hdmi", "curto-12v"], x360: ["regulador", "chipset"] } },
  { id: "botao-power", rotulo: "Botão power", grupo: "Energia", frase: "Botão power não funciona.", sugere: ["botao-flat"] },
  { id: "hdmi-quebrado", rotulo: "HDMI quebrado", grupo: "Imagem e portas", frase: "Conector HDMI quebrado.", sugere: ["conector-hdmi", "ci-hdmi"], recusas: ["conector-hdmi"] },
  { id: "usb", rotulo: "Portas USB", grupo: "Imagem e portas", frase: "Portas USB não funcionam.", sugere: ["ci-usb", "regulador"] },
  { id: "wifi", rotulo: "Wi-Fi / Bluetooth", grupo: "Imagem e portas", frase: "Não conecta no Wi-Fi ou no controle.", sugere: ["modulo-wifi", "regulador"] },
  { id: "armazenamento", rotulo: "Erro de armazenamento", grupo: "Sistema", frase: "Mostra erro de armazenamento (HD).", sugere: ["hd", "ci-armazenamento", "sistema"], recusas: ["hd"] },
  { id: "travando", rotulo: "Travando / reiniciando", grupo: "Sistema", frase: "Trava ou reinicia sozinho.", sugere: { base: ["hd", "sistema"], ps3: ["ci-hdmi", "hd"] } },
  { id: "caiu", rotulo: "Caiu", grupo: "Outros", frase: "Console caiu.", sugere: ["conector-hdmi", "fonte", "botao-flat", "cooler-defeito"] },
  { id: "liquido", rotulo: "Caiu líquido", grupo: "Outros", frase: "Cliente informou que caiu líquido no console.", sugere: ["oxidacao", "curto-12v", "fonte"] },
  { id: "garantia", rotulo: "Voltou na garantia", grupo: "Outros", frase: "Retorno em garantia.", sugere: [] },
];

// ----------------------------------------------------------------------------
// O que o técnico constatou -> vai para "Problema constatado"
// A ordem dos grupos aqui é a ordem em "ver todos os diagnósticos".
// ----------------------------------------------------------------------------
export const DIAGNOSTICOS_CONSOLE = [
  { id: "fonte", rotulo: "Fonte queimada", grupo: "Energia", peca: "fonte", frase: "Fonte queimada." },
  { id: "curto-12v", rotulo: "Curto na linha 12V", grupo: "Energia", frase: "Curto na linha 12V da placa." },
  { id: "regulador", rotulo: "Regulador de tensão", grupo: "Energia", frase: "Regulador de tensão (circuito PWM) com defeito." },
  { id: "memorias", rotulo: "Memórias em curto", grupo: "Placa", frase: "Memórias em curto." },
  // southbridge: no PlayStation o técnico chama de CXD; no Xbox, de chipset
  { id: "cxd", rotulo: "CXD (southbridge)", grupo: "Placa", so: ["ps3", "ps4", "ps5"], frase: "CXD (southbridge) com defeito." },
  { id: "chipset", rotulo: "Chipset (southbridge)", grupo: "Placa", so: ["xbox", "x360"], frase: "Chipset (southbridge) com defeito." },
  { id: "processador", rotulo: "Processador (APU)", grupo: "Placa", frase: "Processador (APU) com defeito." },
  { id: "oxidacao", rotulo: "Oxidação", grupo: "Placa", frase: "Oxidação na placa." },
  { id: "ci-hdmi", rotulo: "CI HDMI", grupo: "Imagem e portas", frase: "CI HDMI com defeito." },
  { id: "conector-hdmi", rotulo: "Conector HDMI", grupo: "Imagem e portas", peca: "conector-hdmi", frase: "Conector HDMI danificado." },
  { id: "ci-usb", rotulo: "CI USB", grupo: "Imagem e portas", frase: "CI USB (portas USB) com defeito." },
  { id: "modulo-wifi", rotulo: "Módulo Wi-Fi", grupo: "Imagem e portas", frase: "Módulo Wi-Fi/Bluetooth com defeito." },
  { id: "cooler-defeito", rotulo: "Cooler com defeito", grupo: "Temperatura", peca: "cooler", frase: "Cooler com defeito." },
  { id: "poeira", rotulo: "Poeira e pasta térmica", grupo: "Temperatura", peca: "pasta", frase: "Poeira interna e pasta térmica ressecada." },
  { id: "metal-liquido", rotulo: "Metal líquido", grupo: "Temperatura", so: ["ps5"], peca: "metal", frase: "Metal líquido do processador desgastado." },
  { id: "hd", rotulo: "HD com defeito", grupo: "Sistema e armazenamento", peca: "hd", modelos: ["500 GB", "1 TB", "2 TB"], frase: "HD com defeito{modelo}." },
  { id: "ci-armazenamento", rotulo: "Controlador de armazenamento", grupo: "Sistema e armazenamento", frase: "Controlador de armazenamento com defeito." },
  { id: "sistema", rotulo: "Sistema corrompido", grupo: "Sistema e armazenamento", frase: "Sistema corrompido: necessária a reinstalação." },
  { id: "botao-flat", rotulo: "Botão ou flat", grupo: "Outros", frase: "Botão (power ou eject) ou flat com defeito." },
  { id: "leitor-defeito", rotulo: "Leitor de disco", grupo: "Outros", peca: "leitor", frase: "Leitor de disco com defeito." },
  { id: "sem-conserto", rotulo: "Sem conserto", grupo: "Outros", frase: "Console sem conserto." },
];

// ----------------------------------------------------------------------------
// "Cliente não quer fazer…": peças que o cliente não quer trocar.
// Viram UMA frase só, juntando os textos: "Cliente não quer trocar a fonte e o HD."
//   texto -> como a peça aparece na frase
// ----------------------------------------------------------------------------
export const RECUSAS_CONSOLE = {
  frase: "Cliente não quer trocar {pecas}.",
  itens: [
    { id: "recusa-fonte", rotulo: "Fonte", peca: "fonte", texto: "a fonte" },
    { id: "recusa-hd", rotulo: "HD", peca: "hd", texto: "o HD" },
    { id: "recusa-cooler", rotulo: "Cooler", peca: "cooler", texto: "o cooler" },
    { id: "recusa-leitor", rotulo: "Leitor", peca: "leitor", texto: "o leitor" },
    { id: "recusa-conector-hdmi", rotulo: "Conector HDMI", peca: "conector-hdmi", texto: "o conector HDMI" },
    { id: "recusa-pasta", rotulo: "Pasta térmica", peca: "pasta", texto: "a pasta térmica" },
    { id: "recusa-metal", rotulo: "Metal líquido", peca: "metal", so: ["ps5"], texto: "o metal líquido" },
  ],
};
