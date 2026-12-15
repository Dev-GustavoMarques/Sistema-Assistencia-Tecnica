import { describe, expect, it } from "vitest";
import { vazio, normalizar } from "./model.js";
import { bloqueioExclusao, dadosDoAparelho, erroNovoAparelho, erroNovoModelo, sugestoes } from "./catalogo.js";
import { descEq } from "./regras.js";

// catálogo de teste (dados inventados): 2 tipos, 2 marcas, 3 aparelhos, 3 modelos
function cat() {
  const c = vazio().catalogo;
  c.equipamentos = [{ id: 1, nome: "Console" }, { id: 2, nome: "Controle" }, { id: 3, nome: "Desktop" }];
  c.marcas = [{ id: 10, nome: "Sony" }, { id: 11, nome: "Microsoft" }];
  c.aparelhos = [
    { id: 100, nome: "PlayStation 5", equipamentoId: 1, marcaId: 10 },
    { id: 101, nome: "Xbox Series", equipamentoId: 1, marcaId: 11 },
    { id: 102, nome: "DualSense", equipamentoId: 2, marcaId: 10 },
  ];
  c.modelos = [
    { id: 1000, nome: "CFI-1115A", aparelhoId: 100 },
    { id: 1001, nome: "S", aparelhoId: 101 },
    { id: 1002, nome: "BDM-030", aparelhoId: 102 },
  ];
  return c;
}

describe("sugestões dos campos do equipamento", () => {
  it("sem nada digitado, mostra tudo (menos modelos)", () => {
    const s = sugestoes(cat(), { equipamento: "", marca: "", aparelho: "", modelo: "" });
    expect(s.marcas).toEqual(["Microsoft", "Sony"]);
    expect(s.aparelhos).toEqual(["DualSense", "PlayStation 5", "Xbox Series"]);
    expect(s.modelos).toEqual([]);
  });
  it("o tipo filtra marcas e aparelhos; a marca filtra os aparelhos", () => {
    const s = sugestoes(cat(), { equipamento: "controle", marca: "", aparelho: "" });
    expect(s.marcas).toEqual(["Sony"]);
    expect(s.aparelhos).toEqual(["DualSense"]);
    expect(sugestoes(cat(), { equipamento: "Console", marca: "SONY", aparelho: "" }).aparelhos).toEqual(["PlayStation 5"]);
  });
  it("tipo sem aparelhos cadastrados não esconde as marcas", () => {
    expect(sugestoes(cat(), { equipamento: "Desktop", marca: "", aparelho: "" }).marcas).toEqual(["Microsoft", "Sony"]);
  });
  it("texto fora do catálogo não filtra nada", () => {
    expect(sugestoes(cat(), { equipamento: "Fonte", marca: "", aparelho: "" }).aparelhos).toHaveLength(3);
  });
  it("modelos aparecem quando o aparelho é do catálogo", () => {
    expect(sugestoes(cat(), { equipamento: "", marca: "", aparelho: "playstation 5" }).modelos).toEqual(["CFI-1115A"]);
  });
});

describe("cadastro e exclusão no catálogo", () => {
  it("escolher o aparelho define tipo e marca", () => {
    expect(dadosDoAparelho(cat(), "dualsense")).toEqual({ equipamento: "Controle", marca: "Sony" });
    expect(dadosDoAparelho(cat(), "Outro")).toBeNull();
  });
  it("não exclui o que tem itens ligados", () => {
    expect(bloqueioExclusao(cat(), "equipamentos", 1)).toMatch(/aparelhos/);
    expect(bloqueioExclusao(cat(), "marcas", 11)).toMatch(/aparelhos/);
    expect(bloqueioExclusao(cat(), "aparelhos", 100)).toMatch(/modelos/);
    expect(bloqueioExclusao(cat(), "equipamentos", 3)).toBe("");
    expect(bloqueioExclusao(cat(), "modelos", 1000)).toBe("");
  });
  it("valida aparelho e modelo novos (campos e repetidos)", () => {
    expect(erroNovoAparelho(cat(), { nome: "PlayStation 4", equipamentoId: 1, marcaId: "" })).toMatch(/Escolha/);
    expect(erroNovoAparelho(cat(), { nome: "playstation 5", equipamentoId: 1, marcaId: 10 })).toMatch(/já está/);
    expect(erroNovoAparelho(cat(), { nome: "PlayStation 4", equipamentoId: "1", marcaId: "10" })).toBe("");
    expect(erroNovoModelo(cat(), { nome: "cfi-1115a", aparelhoId: 100 })).toMatch(/já está/);
    expect(erroNovoModelo(cat(), { nome: "CFI-1115A", aparelhoId: 101 })).toBe("");
    expect(erroNovoModelo(cat(), { nome: " ", aparelhoId: 101 })).toMatch(/Escolha/);
  });
});

describe("migração do catálogo antigo (3 níveis)", () => {
  it("modelos antigos viram aparelhos e a lista de modelos começa vazia", () => {
    const d = normalizar({ catalogo: { equipamentos: [{ id: 1, nome: "Console" }], marcas: [{ id: 2, nome: "Sony" }], modelos: [{ id: 3, nome: "PS5", equipamentoId: 1, marcaId: 2 }] } });
    expect(d.catalogo.aparelhos).toEqual([{ id: 3, nome: "PS5", equipamentoId: 1, marcaId: 2 }]);
    expect(d.catalogo.modelos).toEqual([]);
  });
  it("no formato novo, descarta modelo sem aparelho válido", () => {
    const d = normalizar({ catalogo: { aparelhos: [{ id: 3, nome: "PS5", equipamentoId: 1, marcaId: 2 }], modelos: [{ id: 4, nome: "CFI-1115A", aparelhoId: 3 }, { id: 5, nome: "X", aparelhoId: 99 }] } });
    expect(d.catalogo.modelos).toEqual([{ id: 4, nome: "CFI-1115A", aparelhoId: 3 }]);
  });
  it("OS antigas ganham o campo aparelho vazio", () => {
    const d = normalizar({ ordens: [{ numero: 1, equipamentos: [{ equipamento: "Console", marca: "Sony", modelo: "PS5", status: "Na bancada" }] }] });
    expect(d.ordens[0].equipamentos[0].aparelho).toBe("");
  });
});

describe("descrição do equipamento", () => {
  it("usa aparelho + modelo quando há aparelho, e esconde o modelo '.'", () => {
    expect(descEq({ equipamento: "Console", marca: "Sony", aparelho: "PlayStation 5", modelo: "CFI-1115A" })).toBe("PlayStation 5 CFI-1115A");
    expect(descEq({ equipamento: "Notebook", marca: "Dell", aparelho: "Dell Inspiron", modelo: "." })).toBe("Dell Inspiron");
    expect(descEq({ equipamento: "Console", marca: "Sony", modelo: "PS5" })).toBe("Console Sony PS5");
  });
});
