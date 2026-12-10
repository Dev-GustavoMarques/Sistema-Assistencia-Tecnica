import { describe, expect, it } from "vitest";
import { fmtTel, lerInteiro, maskMoeda, moeda, norm, parseMoeda, telValido } from "./utils.js";

describe("dinheiro", () => {
  it("máscara de centavos (cada dígito entra pela direita)", () => {
    expect(maskMoeda("1")).toBe("0,01");
    expect(maskMoeda("123")).toBe("1,23");
    expect(maskMoeda("12345")).toBe("123,45");
    expect(maskMoeda("1234567")).toBe("12.345,67");
    expect(maskMoeda("")).toBe("");
    expect(maskMoeda("abc")).toBe("");
  });
  it("converte texto em centavos", () => {
    expect(parseMoeda("149,90")).toBe(14990);
    expect(parseMoeda("1.234,50")).toBe(123450);
    expect(parseMoeda("R$ 10")).toBe(1000);
    expect(parseMoeda("abc")).toBeNaN();
  });
  it("formata centavos em reais", () => {
    expect(moeda(14990).replace(/\s/g, " ")).toBe("R$ 149,90");
    expect(moeda(null)).toBe("—");
  });
});

describe("telefone", () => {
  it("formata celular e fixo", () => {
    expect(fmtTel("11988887777")).toBe("(11) 98888-7777");
    expect(fmtTel("1133334444")).toBe("(11) 3333-4444");
    expect(fmtTel("")).toBe("");
  });
  it("valida DDD + número", () => {
    expect(telValido("(11) 98888-7777")).toBe(true);
    expect(telValido("98888-7777")).toBe(false);
  });
});

describe("texto e números", () => {
  it("norm ignora acento e maiúsculas", () => expect(norm("  Ação ÉÊ ")).toBe("acao ee"));
  it("lerInteiro", () => {
    expect(lerInteiro("")).toBe(0);
    expect(lerInteiro("5")).toBe(5);
    expect(lerInteiro("1.5")).toBeNull();
    expect(lerInteiro("-1")).toBeNull();
  });
});

import { fmtCnpj, numOS } from "./utils.js";

describe("documentos impressos", () => {
  it("formata o CNPJ, inclusive digitado aos poucos", () => {
    expect(fmtCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(fmtCnpj("1122")).toBe("11.22");
    expect(fmtCnpj("11.222.333/0001-81 sobra 99")).toBe("11.222.333/0001-81");
    expect(fmtCnpj("")).toBe("");
  });
  it("numera a OS com 6 dígitos", () => {
    expect(numOS(3913)).toBe("003913");
    expect(numOS(7)).toBe("000007");
    expect(numOS(1234567)).toBe("1234567");
  });
});
