// Lógica dos atalhos da OS de Controle: marcar/desmarcar opções e atualizar os campos de texto.
// Tudo aqui é função pura (recebe dados, devolve dados), por isso é fácil de testar.
//
// O que é guardado em cada equipamento:  atalhos = { tipo: "controle", marcados: [ids], modelos: { [id]: "K-Silver" | "TMR" } }

import { DEFEITOS_CONTROLE, DIAGNOSTICOS_CONTROLE } from "../data/frasesControle.js";

// campo da OS que cada lista preenche
const CAMPO = { defeitos: "relato", diagnosticos: "problema" };

// lista plana de todos os itens, com o campo de texto de cada um
const TODOS = [
  ...DEFEITOS_CONTROLE.flatMap((g) => g.itens.map((i) => ({ ...i, campo: CAMPO.defeitos }))),
  ...DIAGNOSTICOS_CONTROLE.flatMap((g) => g.itens.map((i) => ({ ...i, campo: CAMPO.diagnosticos }))),
];
export const todosItens = () => TODOS;
const achar = (id) => TODOS.find((i) => i.id === id);

export const atalhosVazio = () => ({ tipo: "controle", marcados: [], modelos: {} });

// Frase de um item. Com modelo escolhido (itens magnéticos), usa a frase que tem {modelo}.
export function fraseDe(item, modelo) {
  return item.modelos && modelo && item.fraseComModelo ? item.fraseComModelo.replace("{modelo}", modelo) : item.frase;
}

// ---- operações sobre o texto ----

// Acrescenta a frase no fim do texto, separada por um espaço
export function juntarFrase(texto, frase) {
  const t = (texto || "").trimEnd();
  return t ? `${t} ${frase}` : frase;
}

// Tira a primeira ocorrência exata da frase. Devolve { texto, achou }
export function tirarFrase(texto, frase) {
  const t = texto || "";
  const i = t.indexOf(frase);
  if (i < 0) return { texto: t, achou: false };
  const novo = `${t.slice(0, i).trimEnd()} ${t.slice(i + frase.length).trimStart()}`.trim();
  return { texto: novo, achou: true };
}

// Troca uma frase por outra no mesmo lugar; se a antiga não existir mais, acrescenta a nova no fim
export function trocarFrase(texto, antiga, nova) {
  const t = texto || "";
  const i = t.indexOf(antiga);
  return i < 0 ? juntarFrase(t, nova) : t.slice(0, i) + nova + t.slice(i + antiga.length);
}

// ---- operações sobre a seleção ----
// `estado` = { relato, problema, atalhos }. As funções devolvem { patch, aviso }:
// patch = campos para aplicar no equipamento (só o que mudou); aviso = texto para mostrar ao usuário (ou "").

export function alternarItem(estado, id) {
  const item = achar(id);
  const at = estado.atalhos;
  if (!item || !at) return { patch: {}, aviso: "" };
  const marcado = at.marcados.includes(id);
  if (!marcado) {
    return {
      patch: { [item.campo]: juntarFrase(estado[item.campo], fraseDe(item, undefined)), atalhos: { ...at, marcados: [...at.marcados, id] } },
      aviso: "",
    };
  }
  const r = tirarFrase(estado[item.campo], fraseDe(item, at.modelos[id]));
  const { [id]: _tira, ...modelos } = at.modelos;
  return {
    patch: { [item.campo]: r.texto, atalhos: { ...at, marcados: at.marcados.filter((x) => x !== id), modelos } },
    aviso: r.achou ? "" : `A frase de "${item.rotulo}" foi editada no texto. Apague-a à mão se não for mais necessária.`,
  };
}

// Escolhe K-Silver ou TMR de um item já marcado: troca a frase no mesmo lugar do texto
export function escolherModelo(estado, id, modelo) {
  const item = achar(id);
  const at = estado.atalhos;
  if (!item || !item.modelos || !at || !at.marcados.includes(id) || !item.modelos.includes(modelo)) return { patch: {}, aviso: "" };
  const antiga = fraseDe(item, at.modelos[id]);
  const nova = fraseDe(item, modelo);
  return { patch: { [item.campo]: trocarFrase(estado[item.campo], antiga, nova), atalhos: { ...at, modelos: { ...at.modelos, [id]: modelo } } }, aviso: "" };
}

// Quantos itens de cada lista estão marcados (para o "3 marcados" do cabeçalho)
export const contarMarcados = (atalhos, grupos) => {
  const ids = new Set(grupos.flatMap((g) => g.itens.map((i) => i.id)));
  return (atalhos?.marcados || []).filter((id) => ids.has(id)).length;
};

// Limpa o que veio de um arquivo/backup: mantém só ids que existem e modelos válidos. Devolve null se não houver atalhos.
export function sanitizarAtalhos(a) {
  if (!a || a.tipo !== "controle") return null;
  const marcados = [...new Set(Array.isArray(a.marcados) ? a.marcados : [])].filter((id) => achar(id));
  const modelos = {};
  Object.entries(a.modelos && typeof a.modelos === "object" ? a.modelos : {}).forEach(([id, m]) => {
    const item = achar(id);
    if (item?.modelos?.includes(m) && marcados.includes(id)) modelos[id] = m;
  });
  return { tipo: "controle", marcados, modelos };
}
