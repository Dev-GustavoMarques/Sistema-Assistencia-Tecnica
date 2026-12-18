// Testes dos atalhos da OS de Controle: frases geradas, lados, modelos, botões, recusas e limpeza de dados.
import { describe, it, expect } from "vitest";
import {
  alternarItem, alternarLado, escolherModelo, alternarBotao, limparBotoes, atalhosVazio, sanitizarAtalhos, todosItens, itemDe,
  botaoDe, sugestoesDe, plataformasDoAparelho, recusasVisiveis, efeitoRecusa, tirarFrase, juntarFrase, listaPt, copiarAtalhos,
} from "./atalhos.js";
import { BOTOES_CONTROLE, DEFEITOS_CONTROLE, DIAGNOSTICOS_CONTROLE } from "../data/frasesControle.js";

// equipamento de teste: só os campos que os atalhos usam
const estado = (o = {}) => ({ relato: "", problema: "", atalhos: atalhosVazio(), ...o });
// aplica o resultado de uma operação, como a tela faz
const aplica = (e, r) => ({ ...e, ...r.patch });
// aplica várias operações em sequência: [função, ...argumentos]
const passos = (e, ...ops) => ops.reduce((acc, [f, ...a]) => aplica(acc, f(acc, ...a)), e);

describe("arquivo de frases", () => {
  it("tem ids únicos e rótulo em todos os itens", () => {
    const itens = todosItens();
    expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
    itens.forEach((i) => {
      expect(i.id).toMatch(/^[a-z0-9-]+$/);
      expect(i.rotulo.trim()).not.toBe("");
    });
  });
  it("cada tipo de item tem as versões de frase que precisa", () => {
    todosItens().forEach((i) => {
      if (i.lista === "recusa") return expect(i.lados ? Object.keys(i.texto).sort() : typeof i.texto).toEqual(i.lados ? ["ambos", "dir", "esq", "nenhum"] : "string");
      if (i.lados) expect(Object.keys(i.frase).sort()).toEqual(["ambos", "dir", "esq", "nenhum"]);
      else if (i.botoes) {
        expect(i.frase.um).toContain("{botao}");
        expect(i.frase.varios).toContain("{botoes}");
      } else expect(typeof i.frase).toBe("string");
      if (i.modelos) Object.values(i.frase).forEach((f) => expect(f).toContain("{modelo}"));
    });
  });
  it("sugestões e botões apontam para diagnósticos que existem", () => {
    DEFEITOS_CONTROLE.forEach((d) => d.sugere.forEach((g) => expect(itemDe(g)?.lista).toBe("diagnostico")));
    BOTOES_CONTROLE.forEach((p) => p.grupos.forEach((g) => g.itens.forEach((b) => (b.sugere || []).forEach((s) => expect(itemDe(s)?.lista).toBe("diagnostico")))));
    DIAGNOSTICOS_CONTROLE.filter((g) => g.herdaLado).forEach((g) => expect(itemDe(g.herdaLado)?.lados).toBe(true));
  });
  it("mostra 8 defeitos direto na tela e ninguém sugere opção antiga", () => {
    expect(DEFEITOS_CONTROLE.filter((d) => d.principal)).toHaveLength(8);
    DEFEITOS_CONTROLE.forEach((d) => d.sugere.forEach((g) => expect(itemDe(g).antigo).toBeFalsy()));
  });
});

describe("marcar e desmarcar", () => {
  it("defeito vai para 'relato' e diagnóstico para 'problema', na ordem dos cliques", () => {
    const e = passos(estado(), [alternarItem, "nao-carrega"], [alternarItem, "nao-liga"], [alternarItem, "ci-carga"]);
    expect(e.relato).toBe("Controle não carrega. Controle não liga.");
    expect(e.problema).toBe("CI de carga com defeito: necessária a troca.");
    expect(e.atalhos.marcados).toEqual(["nao-carrega", "nao-liga", "ci-carga"]);
  });
  it("desmarcar tira só a sua frase e preserva o que foi digitado", () => {
    let e = estado({ relato: "Caiu no chão." });
    e = passos(e, [alternarItem, "sujo"], [alternarItem, "nao-liga"]);
    expect(e.relato).toBe("Caiu no chão. Controle sujo. Controle não liga.");
    e = aplica(e, alternarItem(e, "sujo"));
    expect(e.relato).toBe("Caiu no chão. Controle não liga.");
  });
  it("avisa quando a frase foi editada e não dá para tirar sozinho", () => {
    let e = aplica(estado(), alternarItem(estado(), "sujo"));
    e = { ...e, relato: "Controle muito sujo." };
    const r = alternarItem(e, "sujo");
    expect(r.patch.atalhos.marcados).toEqual([]);
    expect(r.patch.relato).toBeUndefined();
    expect(r.aviso).toContain('"Sujo"');
  });
  it("ignora id desconhecido e equipamento sem atalhos", () => {
    expect(alternarItem(estado(), "fantasma")).toEqual({ patch: {}, aviso: "" });
    expect(alternarItem({ relato: "", problema: "" }, "nao-liga")).toEqual({ patch: {}, aviso: "" });
  });
  it("desmarcar o defeito tira os diagnósticos dele, menos os que outro defeito marcado sugere", () => {
    let e = passos(estado(), [alternarItem, "botao-falha"], [alternarItem, "nao-liga"], [alternarItem, "troca-manta"], [alternarItem, "contatos-placa"], [alternarItem, "sem-conserto"]);
    e = aplica(e, alternarItem(e, "botao-falha"));
    // "Trocar manta" também é sugerido por "Não liga": fica. "Contatos da placa" era só do botão: sai.
    expect(e.atalhos.marcados).toEqual(["nao-liga", "troca-manta", "sem-conserto"]);
    expect(e.problema).toBe("Necessária a troca da manta. Controle sem conserto.");
    e = aplica(e, alternarItem(e, "nao-liga"));
    expect(e.atalhos.marcados).toEqual([]);
    expect(e.problema).toBe("");
  });
  it("copiarAtalhos não divide listas com o original", () => {
    const a = { ...atalhosVazio(), marcados: ["analogico"], lados: { analogico: ["esq"] } };
    const c = copiarAtalhos(a);
    c.lados.analogico.push("dir");
    expect(a.lados.analogico).toEqual(["esq"]);
  });
});

describe("Esquerda/Direita e modelo", () => {
  it("o lado troca a frase no mesmo lugar do texto", () => {
    let e = passos(estado({ relato: "Início." }), [alternarItem, "analogico"], [alternarItem, "sujo"]);
    expect(e.relato).toBe("Início. Analógico puxando sozinho. Controle sujo.");
    e = aplica(e, alternarLado(e, "analogico", "dir"));
    expect(e.relato).toBe("Início. Analógico direito puxando sozinho. Controle sujo.");
    e = aplica(e, alternarLado(e, "analogico", "esq"));
    expect(e.relato).toBe("Início. Analógicos esquerdo e direito puxando sozinhos. Controle sujo.");
    expect(e.atalhos.lados.analogico).toEqual(["esq", "dir"]); // sempre na ordem esquerda, direita
  });
  it("tampas: esquerda, direita e as duas", () => {
    let e = passos(estado(), [alternarItem, "trocar-tampas"], [alternarLado, "trocar-tampas", "esq"]);
    expect(e.relato).toBe("Trocar a tampa esquerda.");
    e = aplica(e, alternarLado(e, "trocar-tampas", "dir"));
    expect(e.relato).toBe("Trocar as duas tampas.");
  });
  it("'Trocar analógico' já vem com o lado do defeito", () => {
    const e = passos(estado(), [alternarItem, "analogico"], [alternarLado, "analogico", "esq"], [alternarItem, "troca-analogico"]);
    expect(e.atalhos.lados["troca-analogico"]).toEqual(["esq"]);
    expect(e.problema).toBe("Analógico esquerdo com defeito: necessária a troca.");
  });
  it("magnético: lado e modelo; clicar de novo no modelo tira a escolha", () => {
    let e = passos(estado(), [alternarItem, "magnetico"], [alternarLado, "magnetico", "dir"], [escolherModelo, "magnetico", "K-Silver"]);
    expect(e.problema).toBe("Necessária a instalação de analógico magnético direito (K-Silver).");
    e = aplica(e, escolherModelo(e, "magnetico", "TMR"));
    expect(e.problema).toBe("Necessária a instalação de analógico magnético direito (TMR).");
    e = aplica(e, escolherModelo(e, "magnetico", "TMR"));
    expect(e.problema).toBe("Necessária a instalação de analógico magnético direito.");
  });
  it("não aceita lado ou modelo inválido, nem item desmarcado", () => {
    const e = aplica(estado(), alternarItem(estado(), "magnetico"));
    expect(escolherModelo(e, "magnetico", "XYZ").patch).toEqual({});
    expect(escolherModelo(e, "nao-liga", "TMR").patch).toEqual({});
    expect(alternarLado(e, "magnetico", "meio").patch).toEqual({});
    expect(alternarLado(e, "nao-liga", "esq").patch).toEqual({});
    expect(alternarLado(estado(), "analogico", "esq").patch).toEqual({});
  });
});

describe("caixa de botões", () => {
  it("frase com nenhum, um e vários botões", () => {
    let e = aplica(estado(), alternarItem(estado(), "botao-falha"));
    expect(e.relato).toBe("Botão não funciona.");
    e = aplica(e, alternarBotao(e, "botao-falha", "ps-x"));
    expect(e.relato).toBe("Botão X não funciona.");
    e = passos(e, [alternarBotao, "botao-falha", "ps-l2"], [alternarBotao, "botao-falha", "ps-cima"]);
    expect(e.relato).toBe("Botões não funcionam: X, L2 e seta para cima.");
    e = aplica(e, limparBotoes(e, "botao-falha"));
    expect(e.relato).toBe("Botão não funciona.");
  });
  it("os botões escolhidos mudam as sugestões de diagnóstico", () => {
    let e = aplica(estado(), alternarItem(estado(), "botao-falha"));
    expect(sugestoesDe(e.atalhos, "botao-falha")).toEqual(["troca-manta", "contatos-placa", "borracha-botoes"]);
    e = passos(e, [alternarBotao, "botao-falha", "xbox-rb"], [alternarBotao, "botao-falha", "ps-touchpad"]);
    expect(sugestoesDe(e.atalhos, "botao-falha")).toEqual(["troca-manta", "contatos-placa", "borracha-botoes", "troca-plastico-lb-rb", "troca-peca-rb", "flat-touchpad"]);
  });
  it("não aceita botão inexistente nem defeito sem caixa", () => {
    const e = aplica(estado(), alternarItem(estado(), "botao-falha"));
    expect(alternarBotao(e, "botao-falha", "ps-zz").patch).toEqual({});
    expect(alternarBotao(e, "nao-liga", "ps-x").patch).toEqual({});
    expect(botaoDe("xbox-a").plataforma).toBe("xbox");
  });
  it("o campo Aparelho decide PlayStation, Xbox ou os dois", () => {
    expect(plataformasDoAparelho("DualSense")).toEqual(["ps"]);
    expect(plataformasDoAparelho("Controle PS4")).toEqual(["ps"]);
    expect(plataformasDoAparelho("DualShock 4")).toEqual(["ps"]);
    expect(plataformasDoAparelho("Controle Xbox")).toEqual(["xbox"]);
    expect(plataformasDoAparelho("")).toEqual(["ps", "xbox"]);
    expect(plataformasDoAparelho("Controle genérico")).toEqual(["ps", "xbox"]);
  });
});

describe("Cliente não quer fazer", () => {
  it("vira uma frase em 'O que o cliente disse' e tira o serviço recusado do diagnóstico", () => {
    let e = passos(estado(), [alternarItem, "analogico"], [alternarLado, "analogico", "esq"], [alternarLado, "analogico", "dir"], [alternarItem, "troca-analogico"], [alternarItem, "troca-manta"]);
    expect(e.problema).toBe("Analógicos esquerdo e direito com defeito: necessária a troca. Necessária a troca da manta.");
    e = passos(e, [alternarItem, "recusa-analogico"], [alternarLado, "recusa-analogico", "dir"]);
    expect(e.relato).toBe("Analógicos esquerdo e direito puxando sozinhos. Cliente não quer trocar o analógico direito.");
    // "Analógico" sem lado recusa os dois (a frase sai); ao escolher "Direita", a do esquerdo volta no fim
    expect(e.problema).toBe("Necessária a troca da manta. Analógico esquerdo com defeito: necessária a troca.");
    expect([...efeitoRecusa(e.atalhos, itemDe("troca-analogico")).lados]).toEqual(["dir"]);
    e = aplica(e, alternarItem(e, "recusa-manta"));
    expect(e.relato).toBe("Analógicos esquerdo e direito puxando sozinhos. Cliente não quer trocar o analógico direito e a manta.");
    expect(e.problema).toBe("Analógico esquerdo com defeito: necessária a troca.");
    // desfazer a recusa devolve as frases
    e = passos(e, [alternarItem, "recusa-manta"], [alternarItem, "recusa-analogico"]);
    expect(e.relato).toBe("Analógicos esquerdo e direito puxando sozinhos.");
    expect(e.problema).toContain("Analógicos esquerdo e direito com defeito");
    expect(e.problema).toContain("Necessária a troca da manta.");
  });
  it("recusa sem lado vale para as duas peças", () => {
    let e = passos(estado(), [alternarItem, "trocar-tampas"], [alternarLado, "trocar-tampas", "esq"], [alternarItem, "recusa-tampa"]);
    expect(e.relato).toBe("Cliente não quer trocar as tampas.");
    expect(efeitoRecusa(e.atalhos, itemDe("trocar-tampas")).total).toBe(true);
    e = aplica(e, alternarLado(e, "recusa-tampa", "dir"));
    expect(e.relato).toBe("Cliente não quer trocar a tampa direita. Trocar a tampa esquerda.");
  });
  it("oferece só as peças ligadas ao que está marcado", () => {
    expect(recusasVisiveis(atalhosVazio())).toHaveLength(6);
    const e = passos(estado(), [alternarItem, "analogico"], [alternarItem, "troca-bateria"]);
    expect(recusasVisiveis(e.atalhos).map((r) => r.id)).toEqual(["recusa-analogico", "recusa-tampa", "recusa-bateria"]);
  });
});

describe("OS antigas e dados importados", () => {
  it("opção antiga marcada ainda sai do texto ao desmarcar", () => {
    const e = estado({
      problema: "Necessária a instalação de analógico magnético esquerdo (TMR).",
      atalhos: { ...atalhosVazio(), marcados: ["magnetico-esq"], modelos: { "magnetico-esq": "TMR" } },
    });
    const r = alternarItem(e, "magnetico-esq");
    expect(r.patch.problema).toBe("");
    expect(r.aviso).toBe("");
  });
  it("juntarFrase, tirarFrase e listaPt", () => {
    expect(juntarFrase("", "A.")).toBe("A.");
    expect(juntarFrase("X. ", "A.")).toBe("X. A.");
    expect(tirarFrase("X. A. Y.", "A.")).toEqual({ texto: "X. Y.", achou: true });
    expect(tirarFrase("X.", "A.")).toEqual({ texto: "X.", achou: false });
    expect(listaPt(["a", "b", "c"])).toBe("a, b e c");
  });
  it("sanitizarAtalhos descarta o que for inválido e aceita nulos e o formato antigo", () => {
    expect(sanitizarAtalhos(null)).toBeNull();
    expect(sanitizarAtalhos({ tipo: "notebook", marcados: [] })).toBeNull();
    const s = sanitizarAtalhos({
      tipo: "controle",
      marcados: ["nao-liga", "nao-liga", "fantasma", "magnetico", "analogico", "botao-falha", "magnetico-esq"],
      modelos: { magnetico: "TMR", "nao-liga": "TMR", "magnetico-esq": "K-Silver" },
      lados: { analogico: ["dir", "esq", "meio"], "nao-liga": ["esq"], magnetico: [] },
      botoes: { "botao-falha": ["ps-x", "ps-x", "nada"], "nao-liga": ["ps-x"] },
    });
    expect(s).toEqual({
      tipo: "controle",
      marcados: ["nao-liga", "magnetico", "analogico", "botao-falha", "magnetico-esq"],
      modelos: { magnetico: "TMR", "magnetico-esq": "K-Silver" },
      lados: { analogico: ["esq", "dir"] },
      botoes: { "botao-falha": ["ps-x"] },
    });
    // formato antigo (sem lados e botões) continua valendo
    expect(sanitizarAtalhos({ tipo: "controle", marcados: ["sujo"], modelos: {} })).toEqual({ tipo: "controle", marcados: ["sujo"], modelos: {}, lados: {}, botoes: {} });
  });
});

describe("atalhos gravados na OS e no backup", () => {
  it("salvar grava os atalhos copiados e carregar limpa o que for inválido", async () => {
    const { vazio, migrarOS } = await import("./model.js");
    const { equipDoTipo } = await import("./formOS.js");
    const { aplicarSalvarOS } = await import("./regras.js");
    const { dadosDoBackup, lerBackup } = await import("./backup.js");
    const d = vazio();
    d.clientes.push({ id: 1, nome: "Maria Souza", telefone: "(11) 98888-1111" });
    const est = passos(equipDoTipo("controle"), [alternarItem, "magnetico"], [alternarLado, "magnetico", "esq"], [escolherModelo, "magnetico", "TMR"], [alternarItem, "botao-falha"], [alternarBotao, "botao-falha", "ps-x"]);
    const r = aplicarSalvarOS(d, { id: null, clienteId: 1, acessorios: "", equips: [est] });
    expect(r.erro).toBeUndefined();
    const salvo = r.os.equipamentos[0].atalhos;
    expect(salvo).toEqual({ tipo: "controle", marcados: ["magnetico", "botao-falha"], modelos: { magnetico: "TMR" }, lados: { magnetico: ["esq"] }, botoes: { "botao-falha": ["ps-x"] } });
    expect(salvo.lados).not.toBe(est.atalhos.lados); // cópia: mexer no formulário não altera a OS salva
    // backup ida e volta mantém os atalhos
    const volta = lerBackup(JSON.stringify(dadosDoBackup(d)), vazio());
    expect(JSON.stringify(volta).includes("botao-falha")).toBe(true);
    // dados importados com lixo são limpos; OS sem atalhos continuam sem
    const suja = migrarOS({ ...r.os, equipamentos: [{ ...r.os.equipamentos[0], atalhos: { tipo: "controle", marcados: ["fantasma"], modelos: {} } }, { ...r.os.equipamentos[0], eid: "x", atalhos: undefined }] });
    expect(suja.equipamentos[0].atalhos.marcados).toEqual([]);
    expect("atalhos" in suja.equipamentos[1]).toBe(false);
  });
});
