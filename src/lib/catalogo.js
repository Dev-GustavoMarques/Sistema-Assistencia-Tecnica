// Regras do catálogo em 4 níveis (aba Cadastros e campos do equipamento na OS).
//   Equipamento (tipo: Console, Controle, Notebook...)
//   └ Marca (Sony, Microsoft...)
//     └ Aparelho (PlayStation 5, DualSense...)  -> { id, nome, equipamentoId, marcaId }
//       └ Modelo (CFI-1115A, BDM-030...)        -> { id, nome, aparelhoId }
// Nada aqui mexe na tela: recebe o catálogo e devolve listas/textos (veja catalogo.test.js).

import { norm, ptSort, same } from "./utils.js";

// Item da lista com esse nome (sem diferenciar acento e maiúsculas), ou undefined
export const acharPorNome = (lista, nome) => {
  const n = norm(nome);
  return n ? lista.find((x) => norm(x.nome) === n) : undefined;
};
// Nome do item com esse id ("?" se ele não existe mais)
export const nomeDe = (lista, id) => lista.find((x) => same(x.id, id))?.nome ?? "?";

const nomesOrdenados = (itens) => [...new Set(itens.map((x) => x.nome))].sort(ptSort);

// Sugestões para os campos do equipamento na OS, conforme o que já foi digitado.
// Cada nível filtra o seguinte, mas só quando o texto bate com um item do catálogo:
// texto livre (algo fora do catálogo) não esconde nada, para não travar quem digita.
export function sugestoes(cat, e) {
  const eq = acharPorNome(cat.equipamentos, e.equipamento),
    ma = acharPorNome(cat.marcas, e.marca);
  const doTipo = eq ? cat.aparelhos.filter((a) => same(a.equipamentoId, eq.id)) : cat.aparelhos;
  // marcas que têm aparelho do tipo escolhido; se o tipo não tem nenhum aparelho, mostra todas
  const idsMarca = new Set(doTipo.map((a) => String(a.marcaId)));
  const marcas = eq && idsMarca.size ? cat.marcas.filter((m) => idsMarca.has(String(m.id))) : cat.marcas;
  const aparelhos = ma ? doTipo.filter((a) => same(a.marcaId, ma.id)) : doTipo;
  // modelos só aparecem quando o aparelho é um do catálogo
  const ap = acharPorNome(aparelhos, e.aparelho) || acharPorNome(cat.aparelhos, e.aparelho);
  const modelos = ap ? cat.modelos.filter((m) => same(m.aparelhoId, ap.id)) : [];
  return { equipamentos: nomesOrdenados(cat.equipamentos), marcas: nomesOrdenados(marcas), aparelhos: nomesOrdenados(aparelhos), modelos: nomesOrdenados(modelos) };
}

// Ao escolher um aparelho do catálogo, o tipo e a marca já ficam definidos:
// devolve { equipamento, marca } para preencher os campos, ou null se o aparelho não está no catálogo.
export function dadosDoAparelho(cat, nomeAparelho) {
  const ap = acharPorNome(cat.aparelhos, nomeAparelho);
  if (!ap) return null;
  const eq = cat.equipamentos.find((x) => same(x.id, ap.equipamentoId)),
    ma = cat.marcas.find((x) => same(x.id, ap.marcaId));
  return { equipamento: eq?.nome ?? "", marca: ma?.nome ?? "" };
}

// Motivo para não excluir um item (algo ainda depende dele), ou "" se pode excluir.
// Assim não sobram aparelhos sem tipo/marca nem modelos sem aparelho.
export function bloqueioExclusao(cat, chave, id) {
  if (chave === "equipamentos" && cat.aparelhos.some((a) => same(a.equipamentoId, id))) return "Há aparelhos ligados a este equipamento.";
  if (chave === "marcas" && cat.aparelhos.some((a) => same(a.marcaId, id))) return "Há aparelhos ligados a esta marca.";
  if (chave === "aparelhos" && cat.modelos.some((m) => same(m.aparelhoId, id))) return "Há modelos ligados a este aparelho.";
  return "";
}

// Valida um aparelho novo: devolve a mensagem de erro ou "".
// O mesmo nome pode existir em marcas diferentes, mas não repetido na mesma marca e tipo.
export function erroNovoAparelho(cat, { nome, equipamentoId, marcaId }) {
  if (!equipamentoId || !marcaId || !String(nome ?? "").trim()) return "Escolha equipamento, marca e informe o aparelho.";
  const rep = cat.aparelhos.some((a) => same(a.equipamentoId, equipamentoId) && same(a.marcaId, marcaId) && norm(a.nome) === norm(nome));
  return rep ? "Esse aparelho já está cadastrado." : "";
}

// Valida um modelo novo: precisa de aparelho e não pode repetir dentro do mesmo aparelho.
export function erroNovoModelo(cat, { nome, aparelhoId }) {
  if (!aparelhoId || !String(nome ?? "").trim()) return "Escolha o aparelho e informe o modelo.";
  const rep = cat.modelos.some((m) => same(m.aparelhoId, aparelhoId) && norm(m.nome) === norm(nome));
  return rep ? "Esse modelo já está cadastrado neste aparelho." : "";
}

// O que cada coluna da aba Cadastros mostra, conforme o que está selecionado à esquerda.
//   sel   = { equipamentos, marcas, aparelhos } (ids; "" = nada selecionado)
//   todos = { marcas, aparelhos, modelos } (true = a pessoa pediu "mostrar todos" naquela coluna)
// Regras: sem seleção, tudo aparece. Equipamento filtra marcas (só as que têm aparelho daquele tipo)
// e aparelhos; marca filtra aparelhos; aparelho filtra modelos. Sem aparelho escolhido, os modelos
// são os dos aparelhos visíveis (assim, escolher "Console" mostra todos os modelos de console).
// `filtrada` diz se a coluna está filtrada, para a tela oferecer o botão "Todos".
export function colunasCatalogo(cat, sel = {}, todos = {}) {
  const porTipo = (a) => !sel.equipamentos || same(a.equipamentoId, sel.equipamentos);
  const porMarca = (a) => !sel.marcas || same(a.marcaId, sel.marcas);
  const ordem = (a, b) => ptSort(a.nome, b.nome);

  const filtraMarcas = !!sel.equipamentos && !todos.marcas;
  const idsMarca = new Set(cat.aparelhos.filter(porTipo).map((a) => String(a.marcaId)));
  const marcas = cat.marcas.filter((m) => !filtraMarcas || idsMarca.has(String(m.id))).sort(ordem);

  const filtraAparelhos = !!(sel.equipamentos || sel.marcas) && !todos.aparelhos;
  const aparelhos = cat.aparelhos.filter((a) => !filtraAparelhos || (porTipo(a) && porMarca(a))).sort(ordem);

  const filtraModelos = !!(sel.aparelhos || filtraAparelhos) && !todos.modelos;
  const idsAparelho = new Set(sel.aparelhos ? [String(sel.aparelhos)] : aparelhos.map((a) => String(a.id)));
  const nomeAparelho = (id) => cat.aparelhos.find((a) => same(a.id, id))?.nome ?? "";
  const modelos = cat.modelos
    .filter((m) => !filtraModelos || idsAparelho.has(String(m.aparelhoId)))
    .sort((a, b) => ptSort(nomeAparelho(a.aparelhoId), nomeAparelho(b.aparelhoId)) || ordem(a, b));

  return { marcas, aparelhos, modelos, filtrada: { marcas: filtraMarcas, aparelhos: filtraAparelhos, modelos: filtraModelos } };
}

// O equipamento é um controle? Nos controles o modelo é o da placa (BDM-030, JDM-055...),
// então a OS mostra um campo só ("Modelo", gravado em `modeloPlaca`) em vez de dois.
export const ehControle = (e) => norm(e.equipamento) === "controle";

// O equipamento é um console? A OS de console não tem o campo Cor e ganha os atalhos de console.
export const ehConsole = (e) => norm(e.equipamento) === "console";
