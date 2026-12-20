import { describe, expect, it } from "vitest";
import { vazio } from "./model.js";
import { novoEquip } from "./formOS.js";
import {
  ehProdutoNoEstoque, aplicarSalvarOS, calcRel, cancelarVenda, excluirOS, finalizarOS, gruposDaLista, migrarEstoqueParaProdutos, osParaAviso,
  corDe, planoInsumos, reabrirOS, registrarVenda, textoAviso, linkWhatsApp, validarFinalizacao, valorFinal, acharOrdem, dataSaida, intervaloPor,
} from "./regras.js";

// banco de teste: 1 cliente, 1 insumo (10 un., mínimo 4) e 1 produto (5 un., R$ 20,00)
function base() {
  const d = vazio();
  d.clientes.push({ id: 1, nome: "Maria Souza", telefone: "(11) 98888-1111" });
  d.estoque.push({ id: 10, nome: "Pasta térmica", categoria: "", subcategoria: "", quantidade: 10, minimo: 4, historico: [] });
  d.produtos.push({ id: 20, nome: "Cabo HDMI", categoria: "", subcategoria: "", precoVenda: 2000, quantidade: 5, minimo: 1, historico: [] });
  return d;
}
const eqForm = (extra = {}) => ({ ...novoEquip(), equipamento: "Console", ...extra });
const formNova = (equips) => ({ id: null, clienteId: 1, acessorios: " cabo ", equips });

describe("salvar OS e estoque", () => {
  it("cria a OS, baixa o insumo e registra no histórico", () => {
    const d = base();
    const r = aplicarSalvarOS(d, formNova([eqForm({ insumos: [{ insumoId: 10, nome: "Pasta térmica", quantidade: 3 }] })]));
    expect(r.erro).toBeUndefined();
    expect(r.os.numero).toBe(1);
    expect(d.config.proximoNumero).toBe(2);
    expect(d.estoque[0].quantidade).toBe(7);
    expect(d.estoque[0].historico.at(-1)).toMatchObject({ tipo: "saida", quantidade: 3, motivo: "OS 1", saldo: 7 });
    expect(r.os.acessorios).toBe("cabo");
  });
  it("avisa quando o insumo fica abaixo do mínimo", () => {
    const d = base();
    const r = aplicarSalvarOS(d, formNova([eqForm({ insumos: [{ insumoId: 10, nome: "Pasta térmica", quantidade: 7 }] })]));
    expect(r.aviso).toMatch(/abaixo do mínimo: Pasta térmica/);
  });
  it("não salva se faltar estoque (e não mexe em nada)", () => {
    const d = base();
    const r = aplicarSalvarOS(d, formNova([eqForm({ insumos: [{ insumoId: 10, nome: "Pasta térmica", quantidade: 11 }] })]));
    expect(r.erro).toMatch(/Estoque insuficiente de Pasta térmica: há 10/);
    expect(d.ordens).toHaveLength(0);
    expect(d.estoque[0].quantidade).toBe(10);
    expect(d.config.proximoNumero).toBe(1);
  });
  it("valida cliente, equipamento e valores", () => {
    const d = base();
    expect(aplicarSalvarOS(d, { ...formNova([eqForm()]), clienteId: null }).erro).toMatch(/cliente/);
    expect(aplicarSalvarOS(d, formNova([eqForm({ equipamento: " " })])).erro).toMatch(/informe o equipamento/);
    expect(aplicarSalvarOS(d, formNova([eqForm({ valorTxt: "abc" })])).erro).toMatch(/valor inválido/);
  });
  it("editar: só a diferença mexe no estoque (ajuste e estorno)", () => {
    const d = base();
    const r1 = aplicarSalvarOS(d, formNova([eqForm({ insumos: [{ insumoId: 10, nome: "P", quantidade: 3 }], produtos: [{ produtoId: 20, nome: "C", quantidade: 1, precoUnit: 2000 }] })]));
    const eid = r1.os.equipamentos[0].eid;
    const edit = (insumos, produtos) => ({ id: r1.os.id, clienteId: 1, acessorios: "", equips: [{ ...eqForm({ eid, insumos, produtos }) }] });
    aplicarSalvarOS(d, edit([{ insumoId: 10, nome: "P", quantidade: 5 }], [{ produtoId: 20, nome: "C", quantidade: 1, precoUnit: 2000 }]));
    expect(d.estoque[0].quantidade).toBe(5);
    expect(d.estoque[0].historico.at(-1).motivo).toBe("OS 1 (ajuste)");
    aplicarSalvarOS(d, edit([], []));
    expect(d.estoque[0].quantidade).toBe(10);
    expect(d.produtos[0].quantidade).toBe(5);
    expect(d.estoque[0].historico.at(-1).motivo).toBe("Estorno OS 1");
  });
  it("mudar status grava o histórico e reinicia os dias no status", () => {
    const d = base();
    const r1 = aplicarSalvarOS(d, formNova([eqForm()]));
    const eid = r1.os.equipamentos[0].eid;
    r1.os.equipamentos[0].statusAlteradoEm = "2020-01-01T00:00:00.000Z";
    aplicarSalvarOS(d, { id: r1.os.id, clienteId: 1, acessorios: "", equips: [eqForm({ eid, status: "Consertado" })] });
    const e = acharOrdem(d, r1.os.id).equipamentos[0];
    expect(e.historicoStatus.map((h) => h.status)).toEqual(["Em análise", "Consertado"]);
    expect(e.statusAlteradoEm).not.toBe("2020-01-01T00:00:00.000Z");
  });
});

describe("planoInsumos", () => {
  const eq = (eid, itens) => ({ eid, insumos: itens });
  it("identifica entrada, saída e ajuste, com os estornos primeiro", () => {
    const antes = [eq(1, [{ insumoId: 1, nome: "A", quantidade: 2 }, { insumoId: 2, nome: "B", quantidade: 3 }])];
    const depois = [eq(1, [{ insumoId: 2, nome: "B", quantidade: 1 }, { insumoId: 3, nome: "C", quantidade: 4 }])];
    const p = planoInsumos(antes, depois, 9);
    expect(p.map((x) => [x.itemId, x.tipo, x.q, x.motivo])).toEqual([
      [1, "entrada", 2, "Estorno OS 9"],
      [2, "entrada", 2, "OS 9 (ajuste)"],
      [3, "saida", 4, "OS 9"],
    ]);
  });
  it("com vários equipamentos, o motivo informa qual", () => {
    const p = planoInsumos([], [eq(1, []), eq(2, [{ insumoId: 1, nome: "A", quantidade: 1 }])], 3);
    expect(p[0].motivo).toBe("OS 3 equipamento 2");
  });
});

describe("finalizar, reabrir e excluir", () => {
  function osRetirada() {
    const d = base();
    const r = aplicarSalvarOS(d, formNova([eqForm({ status: "Consertado e retirado", valorTxt: "100,00", pagamento: "Pix", insumos: [{ insumoId: 10, nome: "P", quantidade: 2 }] })]));
    return { d, os: r.os };
  }
  it("exige status retirado, valor e pagamento", () => {
    const d = base();
    const a = aplicarSalvarOS(d, formNova([eqForm()])).os;
    expect(validarFinalizacao(a)).toMatch(/precisam estar retirados/);
    const b = aplicarSalvarOS(d, formNova([eqForm({ status: "Consertado e retirado" })])).os;
    expect(validarFinalizacao(b)).toMatch(/Informe valor e método de pagamento/);
    const { os } = osRetirada();
    expect(validarFinalizacao(os)).toBeNull();
  });
  it("descartado encerra o equipamento: libera a finalização, fica sem cor e conta como saída", () => {
    const d = base();
    const os = aplicarSalvarOS(d, formNova([eqForm({ status: "Consertado e retirado", valorTxt: "100,00", pagamento: "Pix" }), eqForm({ status: "Descartado" })])).os;
    expect(validarFinalizacao(os)).toBeNull();
    expect(corDe(os, os.equipamentos[1])).toBe("nenhuma");
    // relatório de saídas: o retirado e o descartado aparecem
    const r = calcRel(d, 0, Date.now() + 1000);
    expect(r.saidas.map((x) => x.e.status).sort()).toEqual(["Consertado e retirado", "Descartado"]);
  });
  it("finaliza e reabre (reabrir zera os dias no status e registra a nota)", () => {
    const { d, os } = osRetirada();
    finalizarOS(d, os.id);
    expect(os.finalizada).toBe(true);
    expect(os.finalizadaEm).toBeTruthy();
    reabrirOS(d, os.id);
    expect(os.finalizada).toBe(false);
    expect(os.equipamentos[0].historicoStatus.at(-1).nota).toBe("reaberta");
  });
  it("excluir devolve o estoque só se pedido, e o número não volta", () => {
    const { d, os } = osRetirada();
    expect(d.estoque[0].quantidade).toBe(8);
    excluirOS(d, os.id, true);
    expect(d.estoque[0].quantidade).toBe(10);
    expect(d.ordens).toHaveLength(0);
    expect(d.config.proximoNumero).toBe(2);
    const x = osRetirada();
    excluirOS(x.d, x.os.id, false);
    expect(x.d.estoque[0].quantidade).toBe(8);
  });
});

describe("valores", () => {
  it("valor final = serviço - desconto + produtos", () => {
    expect(valorFinal({ valor: 10000, desconto: 1500, produtos: [{ quantidade: 2, precoUnit: 2000 }] })).toBe(12500);
    expect(valorFinal({ valor: null, produtos: [] })).toBeNull();
    expect(valorFinal({ valor: null, produtos: [{ quantidade: 1, precoUnit: 500 }] })).toBe(500);
    expect(valorFinal({ valor: 1000, desconto: 5000, produtos: [] })).toBe(0);
  });
});

describe("vendas avulsas", () => {
  it("registra, baixa o estoque e cancela com estorno", () => {
    const d = base();
    const itens = [{ produtoId: 20, nome: "Cabo HDMI", quantidade: 2, precoUnit: 2000 }];
    const r = registrarVenda(d, { clienteId: "", itens, pagamento: "Pix" });
    expect(r.venda.numero).toBe(1);
    expect(d.produtos[0].quantidade).toBe(3);
    expect(d.produtos[0].historico.at(-1).motivo).toBe("Venda 1");
    cancelarVenda(d, r.venda.id);
    expect(d.produtos[0].quantidade).toBe(5);
    expect(d.vendas[0].cancelada).toBe(true);
  });
  it("bloqueia venda acima do estoque", () => {
    const d = base();
    const r = registrarVenda(d, { clienteId: "", itens: [{ produtoId: 20, nome: "Cabo HDMI", quantidade: 6, precoUnit: 2000 }], pagamento: "Pix" });
    expect(r.erro).toMatch(/Estoque insuficiente/);
    expect(d.vendas).toHaveLength(0);
  });
});

describe("migrar insumos 'Produtos' para revenda", () => {
  it("move, mantém histórico e ignora nomes repetidos", () => {
    const d = base();
    d.estoque.push({ id: 11, nome: "Cabo USB", categoria: "Produtos", subcategoria: "Cabos", quantidade: 3, minimo: 1, historico: [{ tipo: "entrada" }] });
    d.estoque.push({ id: 12, nome: "Cabo HDMI", categoria: "Produtos", subcategoria: "Cabos", quantidade: 1, minimo: 0, historico: [] });
    const r = migrarEstoqueParaProdutos(d);
    expect(r).toEqual({ movidos: 1, ignorados: ["Cabo HDMI"] });
    expect(d.produtos.find((p) => p.nome === "Cabo USB")).toMatchObject({ categoria: "Cabos", precoVenda: 0, quantidade: 3 });
    expect(d.estoque.map((i) => i.nome)).toEqual(["Pasta térmica", "Cabo HDMI"]);
  });
});

describe("relatórios e avisos", () => {
  const dia = (n) => new Date(Date.now() - n * 864e5).toISOString();
  it("data de saída ignora o registro de reabertura", () => {
    const o = { finalizadaEm: "2026-01-10T10:00:00.000Z" };
    const e = {
      statusAlteradoEm: "2026-01-09T10:00:00.000Z",
      historicoStatus: [{ status: "Consertado e retirado", em: "2026-01-05T10:00:00.000Z" }, { status: "Consertado e retirado", em: "2026-01-08T10:00:00.000Z", nota: "reaberta" }],
    };
    expect(dataSaida(o, e)).toBe("2026-01-05T10:00:00.000Z");
  });
  it("relatório soma o valor por forma de pagamento", () => {
    const d = base();
    aplicarSalvarOS(d, formNova([eqForm({ status: "Consertado e retirado", valorTxt: "100,00", pagamento: "Pix" }), eqForm({ status: "Sem conserto e retirado" })]));
    const iv = intervaloPor("dia", new Date(), "", "");
    const r = calcRel(d, iv.ini.getTime(), iv.fim.getTime());
    expect(r.entradas).toHaveLength(1);
    expect(r.saidas).toHaveLength(2);
    expect(r.total).toBe(10000);
    expect(r.pag.get("Pix")).toEqual({ n: 1, v: 10000 });
    expect(r.nOsSai).toBe(1);
  });
  it("período personalizado valida as datas", () => {
    expect(intervaloPor("custom", new Date(), "", "").erro).toMatch(/duas datas/);
    expect(intervaloPor("custom", new Date(), "2026-02-10", "2026-02-01").erro).toMatch(/depois/);
    const ok = intervaloPor("custom", new Date(), "2026-02-01", "2026-02-02");
    expect(ok.fim.getDate()).toBe(3);
  });
  it("aviso: só OS abertas paradas há 30+ dias e sem aviso recente", () => {
    const e = (d) => ({ status: "Em análise", statusAlteradoEm: dia(d), equipamento: "Console", marca: "Sony", modelo: "PS5" });
    expect(osParaAviso({ finalizada: false, equipamentos: [e(10)] })).toBeNull();
    expect(osParaAviso({ finalizada: false, equipamentos: [e(10), e(40)] }).dias).toBe(40);
    expect(osParaAviso({ finalizada: true, equipamentos: [e(40)] })).toBeNull();
    expect(osParaAviso({ finalizada: false, avisadoEm: dia(5), equipamentos: [e(40)] })).toBeNull();
    expect(osParaAviso({ finalizada: false, avisadoEm: dia(35), equipamentos: [e(40)] })).not.toBeNull();
  });
  it("texto do aviso troca os marcadores", () => {
    const d = base();
    const t = textoAviso(d, { clienteId: 1, numero: 12 }, { equipamento: "Console", marca: "Sony", modelo: "PS5" }, 33);
    expect(t).toContain("Maria");
    expect(t).toContain("Console Sony PS5");
    expect(t).toContain("nº 12");
    expect(t).toContain("33 dias");
  });
  it("link do WhatsApp: põe o 55, codifica a mensagem e recusa número sem DDD", () => {
    expect(linkWhatsApp("(11) 98888-7777", "Olá, tudo bem?")).toBe("https://wa.me/5511988887777?text=Ol%C3%A1%2C%20tudo%20bem%3F");
    expect(linkWhatsApp("(11) 3333-4444", "a")).toBe("https://wa.me/551133334444?text=a"); // 10 dígitos (fixo ou número antigo)
    expect(linkWhatsApp("+55 11 98888-7777", "a")).toBe("https://wa.me/5511988887777?text=a"); // já tem o 55
    expect(linkWhatsApp("011 98888-7777", "a")).toBe("https://wa.me/5511988887777?text=a"); // zero de discagem
    expect(linkWhatsApp("98888-7777", "a")).toBeNull(); // sem DDD
    expect(linkWhatsApp("", "a")).toBeNull();
    expect(linkWhatsApp(null, "a")).toBeNull();
  });
});

describe("lista de OS", () => {
  it("busca por nome, número e telefone; ordena e filtra", () => {
    const d = base();
    aplicarSalvarOS(d, formNova([eqForm()]));
    aplicarSalvarOS(d, formNova([eqForm({ equipamento: "Controle", status: "Consertado" })]));
    const f = { finalizadas: false, busca: "", status: "", equip: "", ordem: "numero", dir: "desc" };
    expect(gruposDaLista(d, f).map((g) => g.o.numero)).toEqual([2, 1]);
    expect(gruposDaLista(d, { ...f, busca: "maria" })).toHaveLength(2);
    expect(gruposDaLista(d, { ...f, busca: "2" }).map((g) => g.o.numero)).toEqual([2]);
    expect(gruposDaLista(d, { ...f, busca: "98888" })).toHaveLength(2);
    expect(gruposDaLista(d, { ...f, status: "Consertado" })).toHaveLength(1);
    expect(gruposDaLista(d, { ...f, equip: "t:controle" })).toHaveLength(1);
    expect(gruposDaLista(d, { ...f, finalizadas: true })).toHaveLength(0);
  });
  it("busca pelo nº de série do aparelho, ignorando traços, espaços e maiúsculas", () => {
    const d = base();
    aplicarSalvarOS(d, formNova([eqForm({ serie: "AB-1234-XY" })]));
    aplicarSalvarOS(d, formNova([eqForm({ serie: "ZZ9999" })]));
    const f = { finalizadas: false, busca: "", status: "", equip: "", ordem: "numero", dir: "desc" };
    expect(gruposDaLista(d, { ...f, busca: "ab1234" }).map((g) => g.o.numero)).toEqual([1]);
    expect(gruposDaLista(d, { ...f, busca: "1234-xy" }).map((g) => g.o.numero)).toEqual([1]);
    expect(gruposDaLista(d, { ...f, busca: "zz99" }).map((g) => g.o.numero)).toEqual([2]);
    // menos de 4 caracteres não procura no serial: "2" continua sendo o nº da OS
    expect(gruposDaLista(d, { ...f, busca: "2" }).map((g) => g.o.numero)).toEqual([2]);
    // serial junto com nome do cliente
    expect(gruposDaLista(d, { ...f, busca: "maria zz9999" }).map((g) => g.o.numero)).toEqual([2]);
  });
});

describe("insumos x produtos no estoque", () => {
  it("reconhece item de categoria Produtos (sem diferenciar maiúsculas e acentos)", () => {
    expect(ehProdutoNoEstoque({ categoria: "Produtos" })).toBe(true);
    expect(ehProdutoNoEstoque({ categoria: " produtos " })).toBe(true);
    expect(ehProdutoNoEstoque({ categoria: "Peças" })).toBe(false);
    expect(ehProdutoNoEstoque({ categoria: "" })).toBe(false);
  });
});

import { GARANTIA_OPCOES } from "../constants.js";
import { definirGarantias } from "./regras.js";

describe("garantia escolhida no PDF de saída", () => {
  it("oferece 30, 60, 90, 180 e 365 dias", () => {
    expect(GARANTIA_OPCOES).toEqual([30, 60, 90, 180, 365]);
  });
  it("grava o prazo no equipamento, aceita sem garantia e ignora valores fora da lista", () => {
    const d = vazio();
    d.clientes.push({ id: 1, nome: "Maria", telefone: "(11) 98888-1111" });
    aplicarSalvarOS(d, formNova([eqForm({ equipamento: "A", status: "Consertado e retirado", valorTxt: "100,00", pagamento: "Pix" }), eqForm({ equipamento: "B", status: "Consertado e retirado", valorTxt: "50,00", pagamento: "Pix" })]));
    const o = d.ordens[0];
    const [a, b] = o.equipamentos;
    expect(a.garantiaDias).toBe(90);
    expect(definirGarantias(d, o.id, { [a.eid]: 365, [b.eid]: null })).toBe(2);
    expect(a.garantiaDias).toBe(365);
    expect(b.garantiaDias).toBeNull();
    expect(definirGarantias(d, o.id, { [a.eid]: 45 })).toBe(0); // 45 não está na lista
    expect(a.garantiaDias).toBe(365);
    expect(definirGarantias(d, 999, { x: 30 })).toBe(0); // OS que não existe
  });
});

import { clientesRepetidos } from "./regras.js";

describe("clientes repetidos", () => {
  const lista = [
    { id: 1, nome: "José da Silva", telefone: "(11) 98888-1111" },
    { id: 2, nome: "Ana Lima", telefone: "(11) 97777-2222" },
  ];
  it("acha nome igual sem ligar para acento, maiúscula e espaços", () => {
    const r = clientesRepetidos(lista, "  jose  DA silva ", "(21) 90000-0000");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ nome: true, telefone: false });
    expect(r[0].c.id).toBe(1);
  });
  it("acha telefone igual mesmo escrito de outro jeito", () => {
    const r = clientesRepetidos(lista, "Outra Pessoa", "11977772222");
    expect(r.map((x) => x.c.id)).toEqual([2]);
    expect(r[0]).toMatchObject({ nome: false, telefone: true });
  });
  it("na edição, o próprio cliente não conta", () => {
    expect(clientesRepetidos(lista, "Ana Lima", "(11) 97777-2222", 2)).toHaveLength(0);
    expect(clientesRepetidos(lista, "Ana Lima", "(11) 97777-2222", "2")).toHaveLength(0);
  });
  it("sem nada igual, devolve lista vazia", () => {
    expect(clientesRepetidos(lista, "Carlos", "(31) 95555-3333")).toEqual([]);
  });
});

import { casaEquip, equipamentosConhecidos } from "./regras.js";

describe("filtro por equipamento (tipo ou aparelho)", () => {
  it("lista tipos e aparelhos das OS e do catálogo, separados por grupo", () => {
    const d = base();
    d.catalogo.equipamentos.push({ id: 1, nome: "Notebook" });
    aplicarSalvarOS(d, formNova([eqForm({ equipamento: "Console", aparelho: "PlayStation 5" })]));
    const ops = equipamentosConhecidos(d);
    expect(ops).toEqual([
      ["t:console", "Console", "tipo"],
      ["t:notebook", "Notebook", "tipo"],
      ["a:playstation 5", "PlayStation 5", "aparelho"],
    ]);
    // só das OS indicadas (aba Avisos): o catálogo fica de fora
    expect(equipamentosConhecidos(d, d.ordens).map((x) => x[0])).toEqual(["t:console", "a:playstation 5"]);
  });
  it("casa pelo tipo ou pelo aparelho", () => {
    const e = { equipamento: "Console", aparelho: "PlayStation 5" };
    expect(casaEquip(e, "")).toBe(true);
    expect(casaEquip(e, "t:console")).toBe(true);
    expect(casaEquip(e, "a:playstation 5")).toBe(true);
    expect(casaEquip(e, "a:xbox series")).toBe(false);
    expect(casaEquip({ equipamento: "Controle", aparelho: "" }, "t:console")).toBe(false);
  });
});

import { listaAvisos } from "./regras.js";

describe("filtros da aba Avisos", () => {
  // OS parada há `parada` dias, aberta há `aberta` dias
  const dia = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const os = (numero, aberta, parada, equipamento, aparelho = "") => ({
    id: numero, numero, finalizada: false, abertaEm: dia(aberta),
    equipamentos: [{ equipamento, aparelho, status: "Consertado", statusAlteradoEm: dia(parada) }],
  });
  function db() {
    const d = vazio();
    d.ordens = [os(1, 100, 40, "Console", "PlayStation 5"), os(2, 50, 90, "Controle", "DualSense"), os(3, 70, 35, "Console", "Xbox Series"), os(4, 10, 5, "Console")];
    return d;
  }
  it("ordena por tempo parado (padrão), mais antigas ou mais novas", () => {
    expect(listaAvisos(db()).lista.map((x) => x.o.numero)).toEqual([2, 1, 3]);
    expect(listaAvisos(db(), { ordem: "antigas" }).lista.map((x) => x.o.numero)).toEqual([1, 3, 2]);
    expect(listaAvisos(db(), { ordem: "novas" }).lista.map((x) => x.o.numero)).toEqual([2, 3, 1]);
  });
  it("filtra por tipo ou aparelho e devolve todas as elegíveis", () => {
    const r = listaAvisos(db(), { equip: "t:console" });
    expect(r.lista.map((x) => x.o.numero)).toEqual([1, 3]);
    expect(r.todas.map((o) => o.numero)).toEqual([1, 2, 3]);
    expect(listaAvisos(db(), { equip: "a:dualsense" }).lista.map((x) => x.o.numero)).toEqual([2]);
  });
});

import { osDoCliente } from "./regras.js";

describe("OS de um cliente", () => {
  it("separa abertas e finalizadas, da mais nova para a mais antiga", () => {
    const d = vazio();
    d.ordens = [
      { id: 1, numero: 1, clienteId: 7, finalizada: true, equipamentos: [] },
      { id: 2, numero: 2, clienteId: 8, finalizada: false, equipamentos: [] },
      { id: 3, numero: 3, clienteId: "7", finalizada: false, equipamentos: [] },
      { id: 4, numero: 4, clienteId: 7, finalizada: false, equipamentos: [] },
    ];
    const r = osDoCliente(d, 7);
    expect(r.abertas.map((o) => o.numero)).toEqual([4, 3]);
    expect(r.finalizadas.map((o) => o.numero)).toEqual([1]);
    expect(osDoCliente(d, 99)).toEqual({ abertas: [], finalizadas: [] });
  });
});

describe("status com switch Retirado", () => {
  it("separa e junta o status base e o switch", async () => {
    const { statusBase, estaRetirado, juntarStatus } = await import("./regras.js");
    expect(statusBase("Consertado e retirado")).toBe("Consertado");
    expect(estaRetirado("Consertado e retirado")).toBe(true);
    expect(estaRetirado("Consertado")).toBe(false);
    expect(juntarStatus("Recusado", true)).toBe("Recusado e retirado");
    expect(juntarStatus("Sem conserto", false)).toBe("Sem conserto");
    // status que não aceita "retirado" ignora o switch
    expect(juntarStatus("Em análise", true)).toBe("Em análise");
    expect(juntarStatus("Descartado", true)).toBe("Descartado");
  });
  it("lista mostra 8 status, e todo status juntado é um status válido", async () => {
    const { STATUS, STATUS_LISTA, PODE_RETIRAR, RETIRADOS } = await import("../constants.js");
    const { juntarStatus } = await import("./regras.js");
    expect(STATUS_LISTA).toHaveLength(8);
    STATUS_LISTA.forEach((s) => [false, true].forEach((r) => expect(STATUS).toContain(juntarStatus(s, r))));
    PODE_RETIRAR.forEach((s) => expect(RETIRADOS).toContain(juntarStatus(s, true)));
  });
});
