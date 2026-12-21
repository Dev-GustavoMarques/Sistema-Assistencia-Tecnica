// Valores fixos do sistema: status, formas de pagamento, cores, links etc.

export const KEY = "estoque_os_v1"; // chave do localStorage onde ficam todos os dados
export const KEY_ANTIGA = "estoque_v1"; // sistema de estoque antigo (só leitura, para migrar)
export const KEY_ZOOM = "estoque_os_zoom"; // "1" = janela da OS em 50% ("Ver OS inteira"); preferência de tela, fora do backup
export const KEY_RESUMO = "estoque_os_resumo"; // "1" = cards da lista de OS com o resumo (aparelho, defeito...); preferência de tela, fora do backup

// Todos os status que podem ficar gravados no equipamento.
// Na tela, o campo Status mostra só os de STATUS_LISTA; os "… e retirado" são o status base com o switch
// "Retirado" ligado (ver statusBase/juntarStatus em lib/regras.js). Gravar o nome completo mantém o
// histórico legível ("Consertado e retirado") e as regras de saída, relatório e finalização simples.
export const STATUS = [
  "Em análise",
  "Aguardando aprovação",
  "Orçamento aprovado",
  "Aguardando peça",
  "Recusado",
  "Consertado", // pronto, esperando o cliente buscar
  "Sem conserto",
  "Consertado e retirado",
  "Recusado e retirado",
  "Sem conserto e retirado",
  "Descartado", // o equipamento não volta para o cliente (ex.: abandonado ou descartado a pedido dele). Sem cor na lista.
];

// Status que aparecem na lista do campo Status (sem os "… e retirado", que vêm do switch)
export const STATUS_LISTA = STATUS.filter((s) => !s.endsWith(" e retirado"));

// Status em que o switch "Retirado" pode ser ligado
export const PODE_RETIRAR = ["Consertado", "Recusado", "Sem conserto"];

// Nomes antigos dos status → nome atual. Usado ao carregar dados e backups antigos (model.js), para que
// OS salvas e o histórico delas passem para os nomes novos em vez de cair no primeiro status da lista.
export const STATUS_ANTIGOS = {
  "Na bancada": "Em análise",
  "Não autorizado": "Recusado",
  "Pronto para retirada": "Consertado",
  "Não autorizado e retirado": "Recusado e retirado",
};

// Status em que o equipamento já saiu da loja: entregue ao cliente ("… e retirado") ou descartado.
// Liberam a finalização da OS e contam como saída nos relatórios e no comprovante de saída.
export const RETIRADOS = ["Consertado e retirado", "Recusado e retirado", "Sem conserto e retirado", "Descartado"];

export const GARANTIA_OPCOES = [30, 60, 90, 180, 365]; // dias (padrão 90); null = sem garantia
export const PAGTO = ["Dinheiro", "Cartão crédito", "Cartão débito", "Pix"];

// Cor do cartão na lista conforme o status (nomes ligados às variáveis CSS --azul, --amarelo...)
// Status fora desta lista (os "… e retirado" e o "Descartado") ficam sem cor.
export const COR_STATUS = {
  "Em análise": "azul",
  "Aguardando aprovação": "amarelo",
  "Orçamento aprovado": "verdeclaro",
  "Aguardando peça": "amarelo",
  Recusado: "vermelho",
  "Sem conserto": "vermelho",
  Consertado: "verdeescuro",
};

export const LINKS = [
  { nome: "Teste de controle (Hardware Tester)", url: "https://hardwaretester.com/gamepad" },
  { nome: "DriftGuard", url: "https://driftguard.app/#dashboard" },
  { nome: "DualShock Tools", url: "https://dualshock-tools.github.io/" },
  // para incluir mais: { nome: "...", url: "https://..." },
];

export const MODELO_AVISO =
  "Olá, {cliente}! Aqui é da assistência técnica. O seu {aparelho} (OS nº {numero}) está parado aqui há {dias} dias. Podemos combinar a retirada ou a continuidade do serviço?";

// Abas do menu: [chave, título da página]
export const TITULOS = {
  abertas: "Ordens de serviço",
  finalizadas: "Ordens de serviço",
  clientes: "Clientes",
  cadastros: "Cadastros",
  estoque: "Estoque de insumos",
  vendas: "Vendas avulsas",
  avisos: "Avisos WhatsApp",
  anotacoes: "Anotações",
  relatorios: "Relatórios de OS",
  backup: "Backup",
  configuracoes: "Configurações",
};
