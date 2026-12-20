// Testes dos atalhos da OS de Console: arquivo de frases, sugestões por aparelho (PS4, PS5, Xbox...),
// opções de escolha única (cooler, HD), recusas, troca de tipo e gravação na OS e no backup.
import { describe, it, expect } from "vitest";
import {
  alternarItem, escolherModelo, atalhosVazio, sanitizarAtalhos, todosItens, itemDe, sugestoesDe, recusasVisiveis,
  efeitoRecusa, plataformaConsole, disponivel, tipoDeAtalhos,
} from "./atalhos.js";
import { DEFEITOS_CONSOLE, DIAGNOSTICOS_CONSOLE, RECUSAS_CONSOLE, NOMES_PLATAFORMA } from "../data/frasesConsole.js";

// aparelhos com lista própria de sugestões (a `base` vale para PS4 e para o que não for reconhecido)
const PLATAFORMAS = Object.keys(NOMES_PLATAFORMA);
// item do console pelo id
const item = (id) => itemDe(id, "console");
// equipamento de teste: só os campos que os atalhos usam
const estado = (o = {}) => ({ relato: "", problema: "", aparelho: "", atalhos: atalhosVazio("console"), ...o });
// aplica o resultado de uma operação, como a tela faz
const aplica = (e, r) => ({ ...e, ...r.patch });
// aplica várias operações em sequência: [função, ...argumentos]
const passos = (e, ...ops) => ops.reduce((acc, [f, ...a]) => aplica(acc, f(acc, ...a)), e);

describe("arquivo de frases do console", () => {
  it("tem ids únicos, rótulo em todos os itens e 8 defeitos direto na tela", () => {
    const itens = todosItens("console");
    expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
    itens.forEach((i) => {
      expect(i.id).toMatch(/^[a-z0-9-]+$/);
      expect(i.rotulo.trim()).not.toBe("");
      (i.so || []).forEach((p) => expect(PLATAFORMAS).toContain(p));
    });
    expect(DEFEITOS_CONSOLE.filter((d) => d.principal)).toHaveLength(8);
  });
  it("cada item tem a frase no formato que precisa", () => {
    todosItens("console").forEach((i) => {
      if (i.lista === "recusa") return expect(typeof i.texto).toBe("string");
      if (i.modelos && typeof i.frase === "object") {
        // uma frase por opção, mais a frase sem escolha
        expect(Object.keys(i.frase).sort()).toEqual(["nenhum", ...i.modelos].sort());
      } else if (i.modelos) expect(i.frase).toContain("{modelo}");
      else expect(typeof i.frase).toBe("string");
    });
  });
  it("as sugestões de cada aparelho apontam para diagnósticos que existem nele", () => {
    DEFEITOS_CONSOLE.forEach((d) => {
      const listas = Array.isArray(d.sugere) ? { base: d.sugere } : d.sugere;
      expect(listas.base, `${d.id} precisa da lista base`).toBeDefined();
      Object.entries(listas).forEach(([plat, ids]) => {
        expect(["base", ...PLATAFORMAS]).toContain(plat);
        ids.forEach((g) => {
          expect(item(g)?.lista, `${d.id} → ${g}`).toBe("diagnostico");
          // a lista própria de um aparelho não pode sugerir algo de outro console (ex.: CXD no Xbox)
          if (plat !== "base") expect(disponivel(item(g), plat), `${d.id}/${plat} → ${g}`).toBe(true);
        });
      });
    });
  });
  it("toda peça de diagnóstico ou de defeito tem a sua recusa", () => {
    const pecas = new Set(RECUSAS_CONSOLE.itens.map((r) => r.peca));
    DIAGNOSTICOS_CONSOLE.filter((g) => g.peca).forEach((g) => expect(pecas.has(g.peca), g.id).toBe(true));
    DEFEITOS_CONSOLE.forEach((d) => (d.recusas || []).forEach((p) => expect(pecas.has(p), `${d.id} → ${p}`).toBe(true)));
  });
});

describe("aparelho do console", () => {
  it("reconhece PlayStation e Xbox pelo campo Aparelho", () => {
    expect(plataformaConsole("PlayStation 5")).toBe("ps5");
    expect(plataformaConsole("PS4 Slim")).toBe("ps4");
    expect(plataformaConsole("ps3 super slim")).toBe("ps3");
    expect(plataformaConsole("Xbox Series S")).toBe("xbox");
    expect(plataformaConsole("Xbox One X")).toBe("xbox");
    expect(plataformaConsole("Xbox 360")).toBe("x360");
    expect(plataformaConsole("PlayStation 2")).toBe("");
    expect(plataformaConsole("Nintendo Switch")).toBe("");
    expect(plataformaConsole("")).toBe("");
    expect(plataformaConsole(undefined)).toBe("");
  });
  it("as sugestões mudam conforme o aparelho", () => {
    const at = atalhosVazio("console");
    expect(sugestoesDe(at, "nao-liga", "PlayStation 4")).toEqual(["fonte", "curto-12v", "regulador", "cxd", "poeira"]);
    expect(sugestoesDe(at, "nao-liga", "PlayStation 5")).toEqual(["fonte", "curto-12v", "metal-liquido"]);
    expect(sugestoesDe(at, "nao-liga", "Xbox Series X")).toEqual(["fonte", "curto-12v", "regulador", "memorias", "chipset"]);
    expect(sugestoesDe(at, "nao-liga", "Xbox 360")).toEqual(["regulador", "chipset", "curto-12v"]);
    expect(sugestoesDe(at, "sem-imagem", "PlayStation 5")[0]).toBe("conector-hdmi");
    expect(sugestoesDe(at, "sem-imagem", "Xbox One")[0]).toBe("hd");
    // aparelho vazio ou desconhecido usa a base
    expect(sugestoesDe(at, "nao-liga", "")).toEqual(sugestoesDe(at, "nao-liga", "PlayStation 4"));
    expect(sugestoesDe(at, "nao-liga", "PlayStation 2")).toEqual(sugestoesDe(at, "nao-liga", "PlayStation 4"));
  });
  it("a base não sugere item de outro console (CXD some no Xbox)", () => {
    const at = atalhosVazio("console");
    expect(sugestoesDe(at, "luz-erro", "PlayStation 4")).toEqual(["cxd", "ci-hdmi", "curto-12v"]);
    expect(sugestoesDe(at, "luz-erro", "Xbox One")).toEqual(["ci-hdmi", "curto-12v"]);
    expect(sugestoesDe(at, "aquecendo", "PlayStation 4")).toEqual(["cooler-defeito", "poeira"]);
    expect(sugestoesDe(at, "aquecendo", "PlayStation 5")).toEqual(["metal-liquido", "cooler-defeito", "poeira", "oxidacao"]);
  });
  it("metal líquido só no PS5 (e com o aparelho vazio, aparece)", () => {
    expect(disponivel(item("metal-liquido"), "ps5")).toBe(true);
    expect(disponivel(item("metal-liquido"), "ps4")).toBe(false);
    expect(disponivel(item("metal-liquido"), "")).toBe(true);
    expect(disponivel(item("chipset"), "ps4")).toBe(false);
    expect(disponivel(item("fonte"), "x360")).toBe(true);
  });
});

describe("frases do console", () => {
  it("defeito vai para 'relato' e diagnóstico para 'problema'", () => {
    const e = passos(estado({ aparelho: "PlayStation 4" }), [alternarItem, "nao-liga"], [alternarItem, "fonte"], [alternarItem, "aquecendo"]);
    expect(e.relato).toBe("Console não liga. Mostra mensagem de aquecimento.");
    expect(e.problema).toBe("Fonte queimada.");
    expect(e.atalhos.tipo).toBe("console");
  });
  it("cooler: cada opção tem a sua frase e trocar a opção troca a frase no lugar", () => {
    let e = passos(estado({ relato: "Cliente trouxe sem caixa." }), [alternarItem, "cooler"], [alternarItem, "nao-liga"]);
    expect(e.relato).toBe("Cliente trouxe sem caixa. Cooler com problema. Console não liga.");
    e = aplica(e, escolherModelo(e, "cooler", "Parado"));
    expect(e.relato).toBe("Cliente trouxe sem caixa. Cooler parado. Console não liga.");
    e = aplica(e, escolherModelo(e, "cooler", "Barulho"));
    expect(e.relato).toBe("Cliente trouxe sem caixa. Cooler barulhento (acelerado). Console não liga.");
    // clicar de novo na mesma opção tira a escolha
    e = aplica(e, escolherModelo(e, "cooler", "Barulho"));
    expect(e.relato).toBe("Cliente trouxe sem caixa. Cooler com problema. Console não liga.");
    expect(escolherModelo(e, "cooler", "Quebrado").patch).toEqual({});
  });
  it("HD: o tamanho entra entre parênteses", () => {
    let e = passos(estado(), [alternarItem, "nao-inicia"], [alternarItem, "hd"]);
    expect(e.problema).toBe("HD com defeito.");
    e = aplica(e, escolherModelo(e, "hd", "1 TB"));
    expect(e.problema).toBe("HD com defeito (1 TB).");
  });
  it("desmarcar o defeito tira as sugestões dele para o aparelho atual, menos as de outro defeito marcado", () => {
    let e = passos(estado({ aparelho: "PlayStation 4" }), [alternarItem, "nao-liga"], [alternarItem, "fonte"], [alternarItem, "cxd"], [alternarItem, "sem-imagem"], [alternarItem, "regulador"]);
    e = aplica(e, alternarItem(e, "nao-liga"));
    // "regulador" também é sugerido por "Sem imagem": fica
    expect(e.atalhos.marcados).toEqual(["sem-imagem", "regulador"]);
    expect(e.problema).toBe("Regulador de tensão (circuito PWM) com defeito.");
  });
  it("diagnóstico de outro aparelho fica marcado se o aparelho mudou (aparece como 'também marcados')", () => {
    let e = passos(estado({ aparelho: "PlayStation 5" }), [alternarItem, "aquecendo"], [alternarItem, "metal-liquido"]);
    e = { ...e, aparelho: "PlayStation 4" };
    e = aplica(e, alternarItem(e, "aquecendo"));
    expect(e.atalhos.marcados).toEqual(["metal-liquido"]);
  });
});

describe("Cliente não quer fazer (console)", () => {
  it("recusar a fonte vai para o relato e risca a troca da fonte", () => {
    let e = passos(estado({ aparelho: "PlayStation 4" }), [alternarItem, "nao-liga"], [alternarItem, "fonte"], [alternarItem, "recusa-fonte"]);
    expect(e.relato).toBe("Console não liga. Cliente não quer trocar a fonte.");
    expect(e.problema).toBe("");
    expect(efeitoRecusa(e.atalhos, item("fonte")).total).toBe(true);
    e = aplica(e, alternarItem(e, "recusa-pasta"));
    expect(e.relato).toBe("Console não liga. Cliente não quer trocar a fonte e a pasta térmica.");
    // desfazer a recusa devolve a frase do diagnóstico
    e = passos(e, [alternarItem, "recusa-pasta"], [alternarItem, "recusa-fonte"]);
    expect(e.relato).toBe("Console não liga.");
    expect(e.problema).toBe("Fonte queimada.");
  });
  it("oferece as peças do que está marcado, e o metal líquido só no PS5", () => {
    expect(recusasVisiveis(atalhosVazio("console"), "PlayStation 4")).toHaveLength(6);
    expect(recusasVisiveis(atalhosVazio("console"), "PlayStation 5")).toHaveLength(7);
    expect(recusasVisiveis(atalhosVazio("console"), "")).toHaveLength(7);
    const ps4 = passos(estado({ aparelho: "PlayStation 4" }), [alternarItem, "aquecendo"]);
    expect(recusasVisiveis(ps4.atalhos, ps4.aparelho).map((r) => r.id)).toEqual(["recusa-cooler", "recusa-pasta"]);
    expect(recusasVisiveis(ps4.atalhos, "PlayStation 5").map((r) => r.id)).toEqual(["recusa-cooler", "recusa-pasta", "recusa-metal"]);
  });
});

describe("tipo de atalhos e dados gravados", () => {
  it("o painel segue o campo Equipamento; atalhos já marcados mantêm o tipo deles", () => {
    expect(tipoDeAtalhos({ equipamento: "Console" })).toBe("console");
    expect(tipoDeAtalhos({ equipamento: " controle " })).toBe("controle");
    // OS Geral, Notebook e Desktop não têm atalhos
    expect(tipoDeAtalhos({ equipamento: "Notebook" })).toBeNull();
    expect(tipoDeAtalhos({ equipamento: "" })).toBeNull();
    expect(tipoDeAtalhos({ equipamento: "Console", atalhos: atalhosVazio("controle") })).toBe("console");
    // trocou o equipamento depois de marcar: o painel antigo continua, para as frases poderem ser desmarcadas
    expect(tipoDeAtalhos({ equipamento: "Console", atalhos: { ...atalhosVazio("controle"), marcados: ["sujo"] } })).toBe("controle");
    expect(tipoDeAtalhos({ equipamento: "Notebook", atalhos: { ...atalhosVazio("console"), marcados: ["nao-liga"] } })).toBe("console");
  });
  it("sanitizarAtalhos do console descarta ids e opções que não são dele", () => {
    const s = sanitizarAtalhos({
      tipo: "console",
      marcados: ["nao-liga", "analogico", "cooler", "hd", "fantasma", "hd"],
      modelos: { cooler: "Parado", hd: "3 TB", "nao-liga": "1 TB" },
      lados: { "nao-liga": ["esq"] },
      botoes: { "nao-liga": ["ps-x"] },
    });
    expect(s).toEqual({ tipo: "console", marcados: ["nao-liga", "cooler", "hd"], modelos: { cooler: "Parado" }, lados: {}, botoes: {} });
  });
  it("OS de console nasce com atalhos vazios; a OS Geral, sem atalhos", async () => {
    const { equipDoTipo } = await import("./formOS.js");
    expect(equipDoTipo("console").atalhos).toEqual(atalhosVazio("console"));
    expect(equipDoTipo("console").equipamento).toBe("Console");
    expect(equipDoTipo("geral").atalhos).toBeUndefined();
    expect(equipDoTipo("notebook").atalhos).toBeUndefined();
  });
  it("salvar e o backup mantêm os atalhos do console", async () => {
    const { vazio, migrarOS } = await import("./model.js");
    const { equipDoTipo } = await import("./formOS.js");
    const { aplicarSalvarOS } = await import("./regras.js");
    const { dadosDoBackup, lerBackup } = await import("./backup.js");
    const d = vazio();
    d.clientes.push({ id: 1, nome: "Cliente Teste", telefone: "(11) 90000-0000" });
    const est = passos({ ...equipDoTipo("console"), aparelho: "PlayStation 5" }, [alternarItem, "cooler"], [escolherModelo, "cooler", "Barulho"], [alternarItem, "metal-liquido"]);
    const r = aplicarSalvarOS(d, { id: null, clienteId: 1, acessorios: "", equips: [est] });
    expect(r.erro).toBeUndefined();
    const salvo = r.os.equipamentos[0];
    expect(salvo.atalhos).toEqual({ tipo: "console", marcados: ["cooler", "metal-liquido"], modelos: { cooler: "Barulho" }, lados: {}, botoes: {} });
    expect(salvo.relato).toBe("Cooler barulhento (acelerado).");
    const volta = lerBackup(JSON.stringify(dadosDoBackup(d)), vazio());
    expect(JSON.stringify(volta).includes("metal-liquido")).toBe(true);
    expect(migrarOS(r.os).equipamentos[0].atalhos.marcados).toEqual(["cooler", "metal-liquido"]);
  });
});
