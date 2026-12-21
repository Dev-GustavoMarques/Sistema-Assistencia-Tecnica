// Regras das anotações (sem nada de tela).
// Uma anotação é { id, texto, criadaEm, editadaEm?, osId? }.
// - Sem osId: anotação livre, escrita direto na aba Anotações.
// - Com osId: observação de uma OS, criada pelo botão "📝 Observação" do card da OS.
//   Cada OS tem no máximo uma observação: escrever de novo edita a mesma, em vez de criar outra.
import { uid, iso, same } from "./utils.js";
import { descEq, diasStatus } from "./regras.js";

// observação ligada à OS (ou undefined se a OS não tem)
export const notaDaOS = (db, osId) => db.anotacoes.find((a) => a.osId != null && same(a.osId, osId));

// cria a observação da OS ou, se ela já existe, troca o texto e marca a hora da edição.
// Texto vazio apaga a observação (é o mesmo que "Remover"). Altera `d` (rascunho do update).
export function salvarObsOS(d, osId, texto) {
  const t = String(texto || "").trim();
  const atual = notaDaOS(d, osId);
  if (!t) {
    if (atual) d.anotacoes = d.anotacoes.filter((a) => a !== atual);
    return null;
  }
  if (atual) {
    atual.texto = t;
    atual.editadaEm = iso();
    return atual;
  }
  const nova = { id: uid(), texto: t, criadaEm: iso(), osId };
  d.anotacoes.push(nova);
  return nova;
}

// troca o texto de qualquer anotação (livre ou de OS); marca a hora da edição
export function editarAnotacao(d, id, texto) {
  const a = d.anotacoes.find((x) => same(x.id, id));
  const t = String(texto || "").trim();
  if (!a || !t) return false;
  a.texto = t;
  a.editadaEm = iso();
  return true;
}

export function removerAnotacao(d, id) {
  d.anotacoes = d.anotacoes.filter((a) => !same(a.id, id));
}

// Lista para a aba Anotações: mais nova primeiro (pela última edição), com o filtro
// "todas" | "os" | "livres". Observação cuja OS não existe mais conta como livre.
export function listaAnotacoes(db, filtro = "todas") {
  const temOS = (a) => a.osId != null && db.ordens.some((o) => same(o.id, a.osId));
  const quando = (a) => String(a.editadaEm || a.criadaEm);
  const todas = [...db.anotacoes].sort((a, b) => quando(b).localeCompare(quando(a)));
  const contagem = { todas: todas.length, os: todas.filter(temOS).length };
  contagem.livres = contagem.todas - contagem.os;
  const lista = filtro === "os" ? todas.filter(temOS) : filtro === "livres" ? todas.filter((a) => !temOS(a)) : todas;
  return { lista, contagem };
}

// Resumo de um equipamento da OS, mostrado nos cards com o "Resumo" ligado e na aba Anotações.
// Campo vazio vira "" (a tela mostra "—").
export function resumoEquip(o, e) {
  const n = diasStatus(e);
  return {
    aparelho: descEq(e),
    defeito: (e.relato || "").trim(),
    diagnostico: (e.problema || "").trim(),
    acessorios: (o.acessorios || "").trim(),
    entrada: `${new Date(o.abertaEm).toLocaleDateString("pt-BR")} · há ${n} dia${n === 1 ? "" : "s"} neste status`,
  };
}
