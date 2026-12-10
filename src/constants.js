// Valores fixos do sistema: status, formas de pagamento, cores, links etc.

export const KEY = "estoque_os_v1"; // chave do localStorage onde ficam todos os dados
export const KEY_ANTIGA = "estoque_v1"; // sistema de estoque antigo (só leitura, para migrar)

export const STATUS = [
  "Na bancada",
  "Aguardando aprovação",
  "Orçamento aprovado",
  "Não autorizado",
  "Consertado",
  "Sem conserto",
  "Consertado e retirado",
  "Não autorizado e retirado",
  "Sem conserto e retirado",
];

// Status em que o equipamento já foi entregue ao cliente
export const RETIRADOS = ["Consertado e retirado", "Não autorizado e retirado", "Sem conserto e retirado"];

export const GARANTIA_OPCOES = [30, 90, 180]; // dias; null = sem garantia
export const PAGTO = ["Dinheiro", "Cartão crédito", "Cartão débito", "Pix"];

// Cor do cartão na lista conforme o status (nomes ligados às variáveis CSS --azul, --amarelo...)
export const COR_STATUS = {
  "Na bancada": "azul",
  "Aguardando aprovação": "amarelo",
  "Orçamento aprovado": "verdeclaro",
  "Não autorizado": "vermelho",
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
};

// Textos fixos dos comprovantes impressos. Para mudar uma regra da loja, edite aqui.
export const CONDICOES_ENTRADA = [
  "A empresa fornece garantia de 90 dias para mão de obra e peças utilizadas no conserto, a partir da data em que o cliente receber o aparelho consertado.",
  "Após 30 dias CORRIDOS da informação do ORÇAMENTO enviada para WHATSAPP que consta nesta OS, se o equipamento NÃO for retirado, será cobrada uma TAXA de armazenamento de R$ 5,00 por DIA CORRIDO a partir do 30º dia da informação do ORÇAMENTO.",
  "Cobramos a análise técnica de equipamentos com serviço não autorizado, R$ 40,00.",
  "O aparelho SERÁ DEVOLVIDO SOMENTE mediante a apresentação deste documento.",
  "Qualquer dúvida que venha a ter com relação ao serviço entre em contato!",
];
