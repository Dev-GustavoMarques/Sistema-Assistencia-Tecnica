// Regras puras das animações de lista (sem React): o que sai da lista e onde ele fica enquanto some.
// A tela (components/animacao.jsx) usa isto para manter na tela, por um instante, os itens que saíram,
// com a classe de "saindo", em vez de sumirem de uma vez.

// Itens que estavam em `anteriores` e não estão em `novos`, com a posição antiga de cada um.
// `chave(item)` devolve o identificador (comparado como texto). Devolve [{ item, k, idx }].
export function itensQueSairam(anteriores, novos, chave) {
  const ficam = new Set(novos.map((x) => String(chave(x))));
  const saida = [];
  anteriores.forEach((item, idx) => {
    const k = String(chave(item));
    if (!ficam.has(k)) saida.push({ item, k, idx });
  });
  return saida;
}

// Junta a lista nova com os itens que estão saindo, cada um de volta perto da posição antiga,
// para a lista não "pular" enquanto eles somem. Devolve [{ item, k, saindo }].
export function mesclarSaindo(novos, saindo, chave) {
  const lista = novos.map((item) => ({ item, k: String(chave(item)), saindo: false }));
  const jaTem = new Set(lista.map((x) => x.k));
  [...saindo]
    .filter((s) => !jaTem.has(s.k)) // voltou para a lista antes de terminar de sair: fica o novo
    .sort((a, b) => a.idx - b.idx)
    .forEach((s) => lista.splice(Math.min(s.idx, lista.length), 0, { item: s.item, k: s.k, saindo: true }));
  return lista;
}
