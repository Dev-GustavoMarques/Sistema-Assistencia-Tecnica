// Testes das observações de OS na aba Anotações (lib/anotacoes.js) e de como o backup as guarda.
import { describe, expect, it } from "vitest";
import { editarAnotacao, listaAnotacoes, notaDaOS, removerAnotacao, resumoEquip, salvarObsOS } from "./anotacoes.js";
import { normalizar } from "./model.js";
import { dadosExemplo } from "./exemplo.js";

// dados de exemplo (inventados) com duas OS para ligar observações
const base = () => {
  const d = dadosExemplo();
  d.anotacoes = [{ id: 1, texto: "Comprar pasta térmica.", criadaEm: "2026-01-01T10:00:00.000Z" }];
  return d;
};

describe("observação da OS", () => {
  it("cria uma observação ligada à OS", () => {
    const d = base(), os = d.ordens[0];
    salvarObsOS(d, os.id, "  Ligar antes de trocar a peça.  ");
    const n = notaDaOS(d, os.id);
    expect(n.texto).toBe("Ligar antes de trocar a peça.");
    expect(n.osId).toBe(os.id);
    expect(n.editadaEm).toBeUndefined();
  });

  it("escrever de novo edita a mesma observação (uma por OS) e marca a edição", () => {
    const d = base(), os = d.ordens[0];
    salvarObsOS(d, os.id, "Primeira.");
    salvarObsOS(d, os.id, "Primeira. Cliente ligou.");
    const daOS = d.anotacoes.filter((a) => a.osId === os.id);
    expect(daOS).toHaveLength(1);
    expect(daOS[0].texto).toBe("Primeira. Cliente ligou.");
    expect(daOS[0].editadaEm).toBeTruthy();
  });

  it("texto vazio apaga a observação", () => {
    const d = base(), os = d.ordens[0];
    salvarObsOS(d, os.id, "Algo.");
    salvarObsOS(d, os.id, "   ");
    expect(notaDaOS(d, os.id)).toBeUndefined();
    expect(d.anotacoes).toHaveLength(1); // a anotação livre continua
  });

  it("editar e remover funcionam pelo id", () => {
    const d = base(), os = d.ordens[0];
    const n = salvarObsOS(d, os.id, "Algo.");
    expect(editarAnotacao(d, n.id, "Outra coisa.")).toBe(true);
    expect(notaDaOS(d, os.id).texto).toBe("Outra coisa.");
    expect(editarAnotacao(d, n.id, "  ")).toBe(false); // não aceita texto vazio
    removerAnotacao(d, n.id);
    expect(notaDaOS(d, os.id)).toBeUndefined();
  });
});

describe("lista da aba Anotações", () => {
  it("filtra entre todas, das OS e livres, com a contagem de cada", () => {
    const d = base();
    salvarObsOS(d, d.ordens[0].id, "Obs A.");
    salvarObsOS(d, d.ordens[1].id, "Obs B.");
    expect(listaAnotacoes(d).contagem).toEqual({ todas: 3, os: 2, livres: 1 });
    expect(listaAnotacoes(d, "os").lista.every((a) => a.osId != null)).toBe(true);
    expect(listaAnotacoes(d, "livres").lista.map((a) => a.texto)).toEqual(["Comprar pasta térmica."]);
  });

  it("observação de OS que não existe mais conta como livre", () => {
    const d = base();
    d.anotacoes.push({ id: 9, texto: "Órfã.", criadaEm: "2026-01-02T10:00:00.000Z", osId: 999999 });
    expect(listaAnotacoes(d, "livres").lista.map((a) => a.texto)).toContain("Órfã.");
  });

  it("a editada por último vem primeiro", () => {
    const d = base();
    d.anotacoes.push({ id: 2, texto: "Nova.", criadaEm: "2026-01-05T10:00:00.000Z" });
    d.anotacoes[0].editadaEm = "2026-01-09T10:00:00.000Z";
    expect(listaAnotacoes(d).lista[0].texto).toBe("Comprar pasta térmica.");
  });
});

describe("resumo do equipamento", () => {
  it("junta aparelho, defeito, diagnóstico, acessórios e entrada", () => {
    const o = { abertaEm: "2026-01-10T12:00:00.000Z", acessorios: " Fonte " };
    const e = { equipamento: "PS5", relato: "Não liga.", problema: "", statusAlteradoEm: new Date().toISOString() };
    const r = resumoEquip(o, e);
    expect(r.aparelho).toBe("PS5");
    expect(r.defeito).toBe("Não liga.");
    expect(r.diagnostico).toBe("");
    expect(r.acessorios).toBe("Fonte");
    expect(r.entrada).toMatch(/há 0 dias neste status$/);
  });
});

describe("backup", () => {
  it("guarda osId e editadaEm; a anotação livre continua sem eles", () => {
    const d = base();
    salvarObsOS(d, d.ordens[0].id, "Obs.");
    salvarObsOS(d, d.ordens[0].id, "Obs editada.");
    const v = normalizar(JSON.parse(JSON.stringify(d)));
    const obs = v.anotacoes.find((a) => a.texto === "Obs editada.");
    expect(obs.osId).toBe(d.ordens[0].id);
    expect(obs.editadaEm).toBeTruthy();
    const livre = v.anotacoes.find((a) => a.id === 1);
    expect("osId" in livre).toBe(false);
  });
});
