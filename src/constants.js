// Valores fixos do sistema: status, formas de pagamento, cores, links etc.

export const KEY = "estoque_os_v1"; // chave do localStorage onde ficam todos os dados
export const KEY_ANTIGA = "estoque_v1"; // sistema de estoque antigo (só leitura, para migrar)

export const STATUS = [
  "Em análise",
  "Aguardando aprovação",
  "Orçamento aprovado",
  "Aguardando peça",
  "Recusado",
  "Pronto para retirada",
  "Sem conserto",
  "Consertado e retirado",
  "Não autorizado e retirado",
  "Sem conserto e retirado",
  "Descartado", // o equipamento não volta para o cliente (ex.: abandonado ou descartado a pedido dele). Sem cor na lista.
];

// Nomes antigos dos status → nome atual. Usado ao carregar dados e backups antigos (model.js), para que
// OS salvas e o histórico delas passem para os nomes novos em vez de cair no primeiro status da lista.
export const STATUS_ANTIGOS = {
  "Na bancada": "Em análise",
  "Não autorizado": "Recusado",
  Consertado: "Pronto para retirada",
};

// Status em que o equipamento já saiu da loja: entregue ao cliente ("… e retirado") ou descartado.
// Liberam a finalização da OS e contam como saída nos relatórios e no comprovante de saída.
export const RETIRADOS = ["Consertado e retirado", "Não autorizado e retirado", "Sem conserto e retirado", "Descartado"];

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
  "Pronto para retirada": "verdeescuro",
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
