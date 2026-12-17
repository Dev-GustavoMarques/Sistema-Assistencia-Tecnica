// Dados fictícios para testar o sistema (Backup > "Dados de exemplo").

import { vazio, normalizar } from "./model.js";
import { uid } from "./utils.js";

export function dadosExemplo() {
  const d = vazio(),
    ago = (n) => new Date(Date.now() - n * 864e5).toISOString(),
    c = d.catalogo;
  const mk = (n) => ({ id: uid(), nome: n });
  const E = ["Console", "Controle"].map(mk),
    M = ["Sony", "Microsoft", "Nintendo"].map(mk);
  c.equipamentos = E;
  c.marcas = M;
  c.tecnicos = ["Carlos", "Pedro"].map(mk);
  // aparelhos: [índice do tipo, índice da marca, nome, modelos do aparelho]
  [
    [0, 0, "PS5", ["CFI-1015A", "CFI-1115A"]],
    [0, 0, "PS4 Slim", ["CUH-2015A"]],
    [0, 1, "Xbox Series S", ["."]],
    [0, 2, "Switch", ["."]],
    [1, 0, "DualSense", ["BDM-010", "BDM-030"]],
    [1, 1, "Xbox Series", ["."]],
  ].forEach(([e, m, n, mods]) => {
    const a = { id: uid(), nome: n, equipamentoId: E[e].id, marcaId: M[m].id };
    c.aparelhos.push(a);
    mods.forEach((nome) => c.modelos.push({ id: uid(), nome, aparelhoId: a.id }));
  });
  const C = [
    ["Maria Souza", "(11) 98888-1111"],
    ["João Lima", "(11) 97777-2222"],
    ["Ana Paula", "(21) 96666-3333"],
  ].map(([nome, telefone]) => ({ id: uid(), nome, telefone, criadoEm: ago(40) }));
  d.clientes = C;
  d.estoque = [
    ["Pasta térmica", "Produtos", "Químicos", 10, 4],
    ["Flat conector DualShock", "Peças", "Controle", 5, 3],
    ["Cabo HDMI", "Produtos", "Cabos", 8, 8],
    ["Potenciômetro PlayStation", "Peças", "Controle", 30, 10],
  ].map(([nome, categoria, subcategoria, q, minimo]) => ({
    id: uid(),
    nome,
    categoria,
    subcategoria,
    quantidade: q,
    minimo,
    historico: [{ data: ago(45), tipo: "entrada", quantidade: q, motivo: "Estoque inicial", saldo: q }],
  }));
  // usa um insumo numa OS: baixa o estoque e registra no histórico
  const ins = (nome, q, rot, dAgo) => {
    const it = d.estoque.find((x) => x.nome === nome);
    it.quantidade -= q;
    it.historico.push({ data: ago(dAgo), tipo: "saida", quantidade: q, motivo: rot, saldo: it.quantidade });
    return { insumoId: it.id, nome, quantidade: q };
  };
  // o 3º parâmetro é o aparelho do catálogo (ex.: "PS5"); o modelo fica em branco nos exemplos
  const eq = (eqi, mi, aparelho, status, dSt, dAb, extra = {}) => ({
    eid: uid(),
    equipamento: E[eqi].nome,
    marca: M[mi].nome,
    aparelho,
    modelo: "",
    serie: "",
    tecnicoId: c.tecnicos[0].id,
    relato: "",
    problema: "",
    servico: "",
    valor: null,
    pagamento: "",
    insumos: [],
    status,
    statusAlteradoEm: ago(dSt),
    historicoStatus: [{ status: "Em análise", em: ago(dAb) }, ...(status !== "Em análise" ? [{ status, em: ago(dSt) }] : [])],
    ...extra,
  });
  const os = (numero, ci, dAb, equipamentos, extra = {}) => ({
    id: uid(),
    numero,
    clienteId: C[ci].id,
    acessorios: "",
    abertaEm: ago(dAb),
    finalizada: false,
    finalizadaEm: null,
    equipamentos,
    ...extra,
  });
  d.ordens = [
    os(
      1,
      0,
      40,
      [
        eq(0, 0, "PS5", "Em análise", 33, 40, { relato: "Não liga." }),
        eq(1, 0, "DualSense", "Aguardando aprovação", 2, 40, {
          relato: "Analógico andando sozinho.",
          problema: "Drift no analógico esquerdo.",
          valor: 12000,
          tecnicoId: c.tecnicos[1].id,
        }),
      ],
      { acessorios: "Fonte e cabo HDMI" },
    ),
    os(2, 1, 40, [eq(1, 0, "DualSense", "Aguardando aprovação", 38, 40, { relato: "Botão R1 falhando.", valor: 9000 })]),
    os(3, 2, 40, [
      eq(0, 1, "Xbox Series S", "Pronto para retirada", 31, 40, {
        relato: "Sem imagem.",
        problema: "Porta HDMI danificada.",
        servico: "Troca da porta HDMI.",
        valor: 25000,
        pagamento: "Pix",
        insumos: [ins("Cabo HDMI", 1, "OS 3", 11)],
      }),
    ]),
    os(4, 0, 40, [eq(0, 2, "Switch", "Sem conserto", 35, 40, { relato: "Não carrega.", problema: "Placa danificada por líquido." })]),
    os(
      5,
      1,
      20,
      [
        eq(1, 0, "DualSense", "Consertado e retirado", 3, 20, {
          problema: "Potenciômetro gasto.",
          servico: "Troca dos dois potenciômetros.",
          valor: 9000,
          pagamento: "Pix",
          insumos: [ins("Potenciômetro PlayStation", 2, "OS 5", 15)],
        }),
      ],
      { finalizada: true, finalizadaEm: ago(3) },
    ),
  ];
  d.config.proximoNumero = 6;
  d.config.nomeLoja = "Assistência Técnica (exemplo)";
  // normalizar completa os campos que faltam (desconto, garantia, produtos...)
  return normalizar(d);
}
