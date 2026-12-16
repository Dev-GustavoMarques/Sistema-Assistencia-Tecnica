import { describe, expect, it } from "vitest";
import { LOGO_MAX, logoValida } from "./logo.js";

describe("logo da loja", () => {
  const ok = "data:image/png;base64,iVBORw0KGgo=";
  it("aceita PNG, JPEG e WebP em base64", () => {
    expect(logoValida(ok)).toBe(ok);
    expect(logoValida("data:image/jpeg;base64,/9j/4AAQ")).not.toBe("");
    expect(logoValida("data:image/webp;base64,UklGRg==")).not.toBe("");
  });
  it("recusa SVG, endereços da internet, textos e valores que não são texto", () => {
    expect(logoValida("data:image/svg+xml;base64,PHN2Zz4=")).toBe("");
    expect(logoValida("https://exemplo.com/logo.png")).toBe("");
    expect(logoValida("<img src=x onerror=alert(1)>")).toBe("");
    expect(logoValida(null)).toBe("");
    expect(logoValida(42)).toBe("");
  });
  it("recusa imagem acima do limite", () => {
    expect(logoValida("data:image/png;base64," + "A".repeat(LOGO_MAX))).toBe("");
  });
});
