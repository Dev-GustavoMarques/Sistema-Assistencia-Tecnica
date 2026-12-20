import { describe, expect, it } from "vitest";
import { carregar, migrarOS, normalizar, salvarLocal, vazio } from "./model.js";
import { dadosExemplo } from "./exemplo.js";
import { lerBackup } from "./backup.js";
import { KEY } from "../constants.js";

// "localStorage" falso para os testes
const falso = (inicial = {}) => {
  const m = new Map(Object.entries(inicial));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
};

describe("migrarOS", () => {
  it("converte o formato antigo (um equipamento só) para a lista de equipamentos", () => {
    const o = migrarOS({ id: 1, numero: 7, clienteId: 2, abertaEm: "2026-01-01T10:00:00Z", equipamento: "Console", marca: "Sony", modelo: "PS5", valor: 15000, pagamento: "Pix", status: "Consertado", relato: "Não liga" });
    expect(o.equipamentos).toHaveLength(1);
    const e = o.equipamentos[0];
    expect(e).toMatchObject({ equipamento: "Console", modelo: "PS5", valor: 15000, pagamento: "Pix", status: "Consertado", relato: "Não liga", garantiaDias: 90, desconto: 0 });
    expect(e.insumos).toEqual([]);
    expect(o.equipamento).toBeUndefined();
  });
  it("completa campos que faltam em OS do formato novo, sem perder dados", () => {
    const o = migrarOS({ id: 1, numero: 1, equipamentos: [{ eid: 5, equipamento: "Controle", status: "Na bancada", cor: "Branco", garantiaDias: null }] });
    expect(o.equipamentos[0]).toMatchObject({ eid: 5, cor: "Branco", garantiaDias: null, modeloPlaca: "" });
  });
  it("converte os nomes antigos de status (e do histórico) para os atuais", () => {
    const hist = [{ status: "Na bancada", em: "2026-01-01T10:00:00Z" }, { status: "Pronto para retirada", em: "2026-01-05T10:00:00Z" }, { status: "Não autorizado e retirado", em: "2026-01-06T10:00:00Z" }];
    const o = migrarOS({ id: 1, numero: 1, equipamentos: [{ eid: 1, status: "Não autorizado e retirado", historicoStatus: hist }, { eid: 2, status: "Na bancada" }, { eid: 3, status: "Pronto para retirada" }, { eid: 4, status: "Não autorizado" }] });
    expect(o.equipamentos.map((e) => e.status)).toEqual(["Recusado e retirado", "Em análise", "Consertado", "Recusado"]);
    expect(o.equipamentos[0].historicoStatus.map((h) => h.status)).toEqual(["Em análise", "Consertado", "Recusado e retirado"]);
    // "Consertado" (nome de antes de "Pronto para retirada") continua "Consertado", agora um nome válido
    expect(migrarOS({ id: 2, numero: 2, equipamento: "Console", status: "Consertado" }).equipamentos[0].status).toBe("Consertado");
  });
});

describe("normalizar", () => {
  it("devolve banco vazio para lixo", () => {
    expect(normalizar(null)).toEqual(vazio());
    expect(normalizar("x").ordens).toEqual([]);
  });
  it("ignora insumos repetidos ou sem nome e força números inteiros", () => {
    const d = normalizar({ estoque: [{ id: 1, nome: "Pasta", quantidade: "3.7", minimo: -2 }, { id: 2, nome: "pasta" }, { id: 3, nome: "  " }, null] });
    expect(d.estoque).toHaveLength(1);
    expect(d.estoque[0]).toMatchObject({ nome: "Pasta", quantidade: 3, minimo: 0 });
  });
  it("o próximo número nunca é menor que o das OS existentes", () => {
    const d = normalizar({ ordens: [{ id: 1, numero: 41, equipamentos: [] }], config: { proximoNumero: 2 } });
    expect(d.config.proximoNumero).toBe(42);
  });
  it("dados de exemplo são válidos e estáveis ao normalizar de novo", () => {
    const d = dadosExemplo();
    expect(d.ordens).toHaveLength(5);
    expect(normalizar(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});

describe("armazenamento", () => {
  it("salva e carrega", () => {
    const st = falso();
    const d = dadosExemplo();
    expect(salvarLocal(d, st)).toBe(true);
    expect(carregar(st).db.ordens).toHaveLength(5);
  });
  it("dados corrompidos: guarda cópia e começa vazio", () => {
    const st = falso({ [KEY]: "{quebrado" });
    const r = carregar(st);
    expect(r.db.ordens).toEqual([]);
    expect(r.aviso.erro).toBe(true);
    expect(st._m.get(KEY + "_corrompido")).toBe("{quebrado");
  });
  it("traz o estoque do sistema antigo na primeira abertura", () => {
    const st = falso({ estoque_v1: JSON.stringify([{ id: 1, nome: "Cabo", quantidade: 2, minimo: 1, historico: [] }]) });
    const r = carregar(st);
    expect(r.db.estoque).toHaveLength(1);
    expect(r.aviso.texto).toMatch(/1 insumos/);
  });
});

describe("importação de backup", () => {
  it("rejeita arquivo que não é do sistema", () => {
    expect(() => lerBackup('{"a":1}', vazio())).toThrow();
    expect(() => lerBackup("não é json", vazio())).toThrow();
  });
  it("formato antigo (lista de insumos) só troca o estoque", () => {
    const atual = dadosExemplo();
    const r = lerBackup(JSON.stringify([{ id: 9, nome: "Novo", quantidade: 1, minimo: 0 }]), atual);
    expect(r.antigo).toBe(true);
    expect(r.novo.estoque.map((i) => i.nome)).toEqual(["Novo"]);
    expect(r.novo.ordens).toHaveLength(atual.ordens.length);
  });
});

describe("CNPJ da loja", () => {
  it("começa vazio e é formatado ao importar", () => {
    expect(normalizar({}).config.cnpj).toBe("");
    expect(normalizar({ config: { cnpj: "11222333000181" } }).config.cnpj).toBe("11.222.333/0001-81");
  });
});

describe("condições do comprovante de entrada", () => {
  it("começam vazias e são mantidas ao importar", () => {
    expect(normalizar({}).config.condicoesEntrada).toBe("");
    expect(normalizar({ config: { condicoesEntrada: "1\n2" } }).config.condicoesEntrada).toBe("1\n2");
    expect(normalizar({ config: { condicoesEntrada: 5 } }).config.condicoesEntrada).toBe("");
  });
});
