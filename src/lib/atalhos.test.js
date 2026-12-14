import { describe, it, expect } from "vitest";
import { alternarItem, escolherModelo, atalhosVazio, sanitizarAtalhos, todosItens, fraseDe, tirarFrase, juntarFrase } from "./atalhos.js";
import { DEFEITOS_CONTROLE, DIAGNOSTICOS_CONTROLE } from "../data/frasesControle.js";

const estado = (o = {}) => ({ relato: "", problema: "", atalhos: atalhosVazio(), ...o });
const aplica = (e, r) => ({ ...e, ...r.patch });

describe("arquivo de frases", () => {
  it("tem ids únicos, rótulo e frase em todos os itens", () => {
    const itens = todosItens();
    expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
    itens.forEach((i) => {
      expect(i.id).toMatch(/^[a-z0-9-]+$/);
      expect(i.rotulo.trim()).not.toBe("");
      expect(i.frase.trim()).not.toBe("");
    });
  });
  it("itens com modelo têm uma frase com {modelo}", () => {
    todosItens().filter((i) => i.modelos).forEach((i) => expect(i.fraseComModelo).toContain("{modelo}"));
  });
  it("tem as 12 opções de defeito e as 14 de diagnóstico combinadas", () => {
    expect(DEFEITOS_CONTROLE.flatMap((g) => g.itens)).toHaveLength(12);
    expect(DIAGNOSTICOS_CONTROLE.flatMap((g) => g.itens)).toHaveLength(14);
  });
});

describe("marcar e desmarcar", () => {
  it("defeito vai para 'relato' e diagnóstico para 'problema'", () => {
    let e = estado();
    e = aplica(e, alternarItem(e, "nao-carrega"));
    e = aplica(e, alternarItem(e, "troca-bateria"));
    expect(e.relato).toBe("Controle não carrega.");
    expect(e.problema).toBe("Bateria desgastada: necessária a troca.");
    expect(e.atalhos.marcados).toEqual(["nao-carrega", "troca-bateria"]);
  });
  it("várias frases ficam na ordem em que foram marcadas, separadas por espaço", () => {
    let e = estado();
    e = aplica(e, alternarItem(e, "nao-liga"));
    e = aplica(e, alternarItem(e, "sujo"));
    expect(e.relato).toBe("Controle não liga. Controle sujo.");
  });
  it("desmarcar tira só a frase e preserva o que foi digitado à mão", () => {
    let e = estado({ relato: "Cliente caiu o controle." });
    e = aplica(e, alternarItem(e, "nao-liga"));
    e = aplica(e, alternarItem(e, "sujo"));
    const r = alternarItem(e, "nao-liga");
    e = aplica(e, r);
    expect(e.relato).toBe("Cliente caiu o controle. Controle sujo.");
    expect(r.aviso).toBe("");
    expect(e.atalhos.marcados).toEqual(["sujo"]);
  });
  it("frase editada à mão: desmarca, não mexe no texto e avisa", () => {
    let e = estado();
    e = aplica(e, alternarItem(e, "nao-liga"));
    e = { ...e, relato: "Controle não liga mais, de jeito nenhum." };
    const r = alternarItem(e, "nao-liga");
    expect(r.patch.relato).toBe("Controle não liga mais, de jeito nenhum.");
    expect(r.aviso).toContain("Não liga");
    expect(r.patch.atalhos.marcados).toEqual([]);
  });
  it("ignora id desconhecido e equipamento sem atalhos", () => {
    expect(alternarItem(estado(), "nao-existe").patch).toEqual({});
    expect(alternarItem({ relato: "", problema: "" }, "nao-liga").patch).toEqual({});
  });
});

describe("analógico magnético (K-Silver e TMR)", () => {
  it("sem modelo usa a frase simples; escolher o modelo troca a frase no mesmo lugar", () => {
    let e = estado({ problema: "Texto antes." });
    e = aplica(e, alternarItem(e, "magnetico-esq"));
    e = aplica(e, alternarItem(e, "troca-bateria"));
    expect(e.problema).toBe("Texto antes. Necessária a instalação de analógico magnético esquerdo. Bateria desgastada: necessária a troca.");
    e = aplica(e, escolherModelo(e, "magnetico-esq", "K-Silver"));
    expect(e.problema).toBe("Texto antes. Necessária a instalação de analógico magnético esquerdo (K-Silver). Bateria desgastada: necessária a troca.");
    e = aplica(e, escolherModelo(e, "magnetico-esq", "TMR"));
    expect(e.problema).toContain("esquerdo (TMR).");
    expect(e.problema).not.toContain("K-Silver");
    expect(e.atalhos.modelos["magnetico-esq"]).toBe("TMR");
  });
  it("esquerdo e direito têm modelos independentes", () => {
    let e = estado();
    e = aplica(e, alternarItem(e, "magnetico-esq"));
    e = aplica(e, alternarItem(e, "magnetico-dir"));
    e = aplica(e, escolherModelo(e, "magnetico-esq", "K-Silver"));
    e = aplica(e, escolherModelo(e, "magnetico-dir", "TMR"));
    expect(e.problema).toContain("esquerdo (K-Silver)");
    expect(e.problema).toContain("direito (TMR)");
  });
  it("desmarcar remove a frase com o modelo e esquece o modelo", () => {
    let e = estado();
    e = aplica(e, alternarItem(e, "magnetico-esq"));
    e = aplica(e, escolherModelo(e, "magnetico-esq", "TMR"));
    const r = alternarItem(e, "magnetico-esq");
    expect(r.patch.problema).toBe("");
    expect(r.patch.atalhos.modelos).toEqual({});
    expect(r.aviso).toBe("");
  });
  it("não aceita modelo inválido, item sem modelos nem item desmarcado", () => {
    let e = estado();
    e = aplica(e, alternarItem(e, "magnetico-esq"));
    expect(escolherModelo(e, "magnetico-esq", "XYZ").patch).toEqual({});
    expect(escolherModelo(e, "nao-liga", "TMR").patch).toEqual({});
    expect(escolherModelo(estado(), "magnetico-dir", "TMR").patch).toEqual({});
  });
});

describe("textos e limpeza de dados importados", () => {
  it("juntarFrase e tirarFrase", () => {
    expect(juntarFrase("", "A.")).toBe("A.");
    expect(juntarFrase("X. ", "A.")).toBe("X. A.");
    expect(tirarFrase("X. A. Y.", "A.")).toEqual({ texto: "X. Y.", achou: true });
    expect(tirarFrase("X.", "A.")).toEqual({ texto: "X.", achou: false });
  });
  it("fraseDe usa o modelo só em itens magnéticos", () => {
    const mag = todosItens().find((i) => i.id === "magnetico-esq");
    expect(fraseDe(mag, "TMR")).toContain("(TMR)");
    expect(fraseDe(mag, undefined)).not.toContain("(");
    const nl = todosItens().find((i) => i.id === "nao-liga");
    expect(fraseDe(nl, "TMR")).toBe(nl.frase);
  });
  it("sanitizarAtalhos descarta ids e modelos inválidos e aceita nulos", () => {
    expect(sanitizarAtalhos(null)).toBeNull();
    expect(sanitizarAtalhos({ tipo: "notebook", marcados: [] })).toBeNull();
    const s = sanitizarAtalhos({ tipo: "controle", marcados: ["nao-liga", "nao-liga", "fantasma", "magnetico-esq"], modelos: { "magnetico-esq": "TMR", "magnetico-dir": "TMR", "nao-liga": "TMR" } });
    expect(s).toEqual({ tipo: "controle", marcados: ["nao-liga", "magnetico-esq"], modelos: { "magnetico-esq": "TMR" } });
  });
});

describe("atalhos gravados na OS e no backup", () => {
  it("salvar grava os atalhos copiados e carregar limpa o que for inválido", async () => {
    const { vazio, migrarOS, normalizar } = await import("./model.js");
    const { equipDoTipo } = await import("./formOS.js");
    const { aplicarSalvarOS } = await import("./regras.js");
    const { dadosDoBackup, lerBackup } = await import("./backup.js");
    const d = vazio();
    d.clientes.push({ id: 1, nome: "Maria Souza", telefone: "(11) 98888-1111" });
    const e = equipDoTipo("controle");
    let est = { ...e, ...alternarItem(e, "magnetico-esq").patch };
    est = { ...est, ...escolherModelo(est, "magnetico-esq", "TMR").patch };
    const r = aplicarSalvarOS(d, { id: null, clienteId: 1, acessorios: "", equips: [est] });
    expect(r.erro).toBeUndefined();
    const salvo = r.os.equipamentos[0].atalhos;
    expect(salvo).toEqual({ tipo: "controle", marcados: ["magnetico-esq"], modelos: { "magnetico-esq": "TMR" } });
    expect(salvo).not.toBe(est.atalhos); // cópia: mexer no formulário não altera a OS salva
    // backup ida e volta mantém os atalhos
    const volta = lerBackup(JSON.stringify(dadosDoBackup(d)), vazio());
    expect(JSON.stringify(volta).includes("magnetico-esq")).toBe(true);
    // dados importados com lixo são limpos; OS sem atalhos continuam sem
    const suja = migrarOS({ ...r.os, equipamentos: [{ ...r.os.equipamentos[0], atalhos: { tipo: "controle", marcados: ["fantasma"], modelos: {} } }, { ...r.os.equipamentos[0], eid: "x", atalhos: undefined }] });
    expect(suja.equipamentos[0].atalhos.marcados).toEqual([]);
    expect("atalhos" in suja.equipamentos[1]).toBe(false);
    expect(typeof normalizar).toBe("function");
  });
});
