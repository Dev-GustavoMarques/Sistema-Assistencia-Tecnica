import { describe, expect, it } from "vitest";
import { itensQueSairam, mesclarSaindo } from "./animacao.js";

const id = (x) => x.id;
const ids = (l) => l.map((x) => (x.saindo ? `-${x.k}` : x.k));

describe("listas animadas: itens que saem", () => {
  it("acha o que saiu e a posição antiga", () => {
    const r = itensQueSairam([{ id: 1 }, { id: 2 }, { id: 3 }], [{ id: 1 }, { id: 3 }], id);
    expect(r).toEqual([{ item: { id: 2 }, k: "2", idx: 1 }]);
  });
  it("compara ids como texto", () => {
    expect(itensQueSairam([{ id: 1 }], [{ id: "1" }], id)).toEqual([]);
  });
  it("devolve o item que está saindo perto do lugar antigo", () => {
    const saindo = itensQueSairam([{ id: 1 }, { id: 2 }, { id: 3 }], [{ id: 1 }, { id: 3 }], id);
    expect(ids(mesclarSaindo([{ id: 1 }, { id: 3 }], saindo, id))).toEqual(["1", "-2", "3"]);
  });
  it("posição antiga além do fim vai para o fim; item que voltou não duplica", () => {
    const saindo = [{ item: { id: 9 }, k: "9", idx: 7 }, { item: { id: 1 }, k: "1", idx: 0 }];
    expect(ids(mesclarSaindo([{ id: 1 }, { id: 2 }], saindo, id))).toEqual(["1", "2", "-9"]);
  });
});
