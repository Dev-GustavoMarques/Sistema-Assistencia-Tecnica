// Lógica dos atalhos da OS de Controle: marcar/desmarcar opções e manter os campos de texto em dia.
// Tudo aqui é função pura (recebe dados, devolve dados), por isso é fácil de testar.
//
// O que é guardado em cada equipamento:
//   atalhos = {
//     tipo: "controle",
//     marcados: [ids],                    // defeitos, diagnósticos e recusas marcados, na ordem do clique
//     modelos: { [id]: "K-Silver" | "TMR" },
//     lados: { [id]: ["esq", "dir"] },    // itens com Esquerda/Direita
//     botoes: { [id]: ["ps-x", ...] },    // defeitos com a caixa "Quais botões?"
//   }
//
// Como o texto é mantido: cada item marcado gera uma frase (que depende do lado, modelo, botões e
// das recusas). A cada mudança, o sistema compara as frases de antes com as de depois e troca no texto
// só o que mudou — o resto do que a pessoa digitou fica como está.

import { BOTOES_CONTROLE, DEFEITOS_CONTROLE, DIAGNOSTICOS_CONTROLE, RECUSAS_CONTROLE } from "../data/frasesControle.js";

// campo da OS que cada lista preenche
const CAMPO = { defeito: "relato", diagnostico: "problema", recusa: "relato" };
const ORDEM_LADOS = ["esq", "dir"];

// todos os itens num lugar só, cada um sabendo de que lista é e que campo preenche
const TODOS = [
  ...DEFEITOS_CONTROLE.map((i) => ({ ...i, lista: "defeito", campo: CAMPO.defeito })),
  ...DIAGNOSTICOS_CONTROLE.map((i) => ({ ...i, lista: "diagnostico", campo: CAMPO.diagnostico })),
  ...RECUSAS_CONTROLE.itens.map((i) => ({ ...i, lista: "recusa", campo: CAMPO.recusa })),
];
const POR_ID = new Map(TODOS.map((i) => [i.id, i]));
export const todosItens = () => TODOS;
export const itemDe = (id) => POR_ID.get(id);

// botões da caixa "Quais botões?", com a plataforma de cada um
const BOTOES = new Map(BOTOES_CONTROLE.flatMap((p) => p.grupos.flatMap((g) => g.itens.map((b) => [b.id, { ...b, plataforma: p.id }]))));
export const botaoDe = (id) => BOTOES.get(id);

export const atalhosVazio = () => ({ tipo: "controle", marcados: [], modelos: {}, lados: {}, botoes: {} });

// Cópia independente (o formulário e a OS salva não podem dividir as mesmas listas)
export function copiarAtalhos(a) {
  const copiaListas = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, [...v]]));
  return { tipo: "controle", marcados: [...(a.marcados || [])], modelos: { ...(a.modelos || {}) }, lados: copiaListas(a.lados), botoes: copiaListas(a.botoes) };
}

const ladosDe = (at, id) => at.lados?.[id] || [];
const botoesDe = (at, id) => at.botoes?.[id] || [];
const marcado = (at, id) => (at.marcados || []).includes(id);
// "a, b e c"
export const listaPt = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0] || "");
// qual das 4 versões da frase usar para os lados escolhidos
const chaveLados = (l) => (l.length >= 2 ? "ambos" : l[0] || "nenhum");

// ---- recusas ("Cliente não quer fazer…") ----

// Lados recusados de uma peça: null = peça não recusada. Recusa sem lado escolhido vale para os dois.
export function ladosRecusados(at, peca) {
  const r = RECUSAS_CONTROLE.itens.find((x) => x.peca === peca);
  if (!r || !marcado(at, r.id)) return null;
  const l = ladosDe(at, r.id);
  return new Set(l.length ? l : ORDEM_LADOS);
}

// Como a recusa afeta um item: { total } quando o item inteiro foi recusado; { lados } = lados riscados
export function efeitoRecusa(at, item) {
  if (!item?.peca || item.lista === "recusa") return { total: false, lados: new Set() };
  const rec = ladosRecusados(at, item.peca);
  if (!rec) return { total: false, lados: new Set() };
  if (!item.lados) return { total: true, lados: new Set() };
  // sem lado escolhido, o serviço vale para os dois lados: recusar um deixa só o outro
  const base = ladosDe(at, item.id).length ? ladosDe(at, item.id) : ORDEM_LADOS;
  const sobra = base.filter((l) => !rec.has(l));
  return { total: sobra.length === 0, lados: new Set(base.filter((l) => rec.has(l))) };
}

// ---- frases ----

// Frase de um item no estado atual ("" quando não gera frase: item recusado ou recusa, que vira frase única)
export function fraseDe(item, at) {
  if (!item || item.lista === "recusa") return "";
  const ef = efeitoRecusa(at, item);
  if (ef.total) return "";
  if (item.botoes) {
    const bs = botoesDe(at, item.id).map(botaoDe).filter(Boolean);
    if (!bs.length) return item.frase.nenhum;
    if (bs.length === 1) return item.frase.um.replace("{botao}", bs[0].nome);
    return item.frase.varios.replace("{botoes}", listaPt(bs.map((b) => b.curto)));
  }
  const modelo = at.modelos?.[item.id];
  if (item.lados) {
    let l = ladosDe(at, item.id);
    if (ef.lados.size) l = (l.length ? l : ORDEM_LADOS).filter((x) => !ef.lados.has(x));
    return item.frase[chaveLados(l)].replace("{modelo}", modelo ? ` (${modelo})` : "");
  }
  // itens antigos de magnético guardavam o modelo numa frase própria
  if (modelo && item.fraseComModelo) return item.fraseComModelo.replace("{modelo}", modelo);
  return item.frase;
}

// Frase única das recusas: "Cliente não quer trocar o analógico direito e a manta."
export function fraseRecusas(at) {
  const pecas = (at.marcados || [])
    .map(itemDe)
    .filter((i) => i?.lista === "recusa")
    .map((i) => (i.lados ? i.texto[chaveLados(ladosDe(at, i.id))] : i.texto));
  return pecas.length ? RECUSAS_CONTROLE.frase.replace("{pecas}", listaPt(pecas)) : "";
}

// Todas as frases do estado, na ordem dos cliques: [{ chave, campo, frase, rotulo }]
export function frasesDoEstado(at) {
  const lista = [];
  let recusaJa = false;
  (at?.marcados || []).forEach((id) => {
    const item = itemDe(id);
    if (!item) return;
    if (item.lista === "recusa") {
      // as recusas entram juntas, no lugar da primeira que foi marcada
      if (recusaJa) return;
      recusaJa = true;
      const frase = fraseRecusas(at);
      if (frase) lista.push({ chave: "recusas", campo: item.campo, frase, rotulo: "Cliente não quer fazer" });
      return;
    }
    const frase = fraseDe(item, at);
    if (frase) lista.push({ chave: id, campo: item.campo, frase, rotulo: item.rotulo });
  });
  return lista;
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

// Leva os campos de texto do estado antigo para o novo: tira, troca ou acrescenta só as frases que mudaram.
// Devolve { patch, aviso } — patch = campos para aplicar no equipamento; aviso = texto para a pessoa (ou "").
function reconciliar(estado, novoAt) {
  const antes = frasesDoEstado(estado.atalhos);
  const depois = frasesDoEstado(novoAt);
  const mapaDepois = new Map(depois.map((f) => [f.chave, f]));
  const textos = { relato: estado.relato || "", problema: estado.problema || "" };
  const acrescentar = new Set(depois.filter((f) => !antes.some((a) => a.chave === f.chave)).map((f) => f.chave));
  const editadas = [];
  antes.forEach((a) => {
    const d = mapaDepois.get(a.chave);
    if (d && d.campo === a.campo && d.frase === a.frase) return; // não mudou
    const t = textos[a.campo];
    const pos = t.indexOf(a.frase);
    if (d && d.campo === a.campo) {
      // mudou: troca no mesmo lugar; se a pessoa editou a frase, acrescenta a nova no fim e avisa
      if (pos >= 0) textos[a.campo] = t.slice(0, pos) + d.frase + t.slice(pos + a.frase.length);
      else {
        acrescentar.add(d.chave);
        editadas.push(a.rotulo);
      }
      return;
    }
    // saiu: tira do texto (se a pessoa editou a frase, não acha e avisa)
    const r = tirarFrase(t, a.frase);
    textos[a.campo] = r.texto;
    if (!r.achou) editadas.push(a.rotulo);
    if (d) acrescentar.add(d.chave);
  });
  depois.filter((f) => acrescentar.has(f.chave)).forEach((f) => (textos[f.campo] = juntarFrase(textos[f.campo], f.frase)));

  const patch = { atalhos: novoAt };
  ["relato", "problema"].forEach((c) => {
    if (textos[c] !== (estado[c] || "")) patch[c] = textos[c];
  });
  const aviso = editadas.length
    ? `A frase de ${listaPt(editadas.map((r) => `"${r}"`))} foi editada no texto. Confira o texto e apague à mão o que não servir mais.`
    : "";
  return { patch, aviso };
}

// ---- sugestões e o que mostrar ----

// Diagnósticos sugeridos por um defeito (os de botão mudam conforme os botões escolhidos)
export function sugestoesDe(at, defId) {
  const item = itemDe(defId);
  if (!item || item.lista !== "defeito") return [];
  const extra = item.botoes ? botoesDe(at, defId).flatMap((b) => botaoDe(b)?.sugere || []) : [];
  return [...new Set([...(item.sugere || []), ...extra])].filter((id) => itemDe(id));
}

// Plataformas da caixa de botões pelo texto do campo "Aparelho": ["ps"], ["xbox"] ou as duas
export function plataformasDoAparelho(aparelho) {
  const a = (aparelho || "").toLowerCase();
  if (/xbox/.test(a)) return ["xbox"];
  if (/playstation|dualsense|dualshock|\bps\s?\d?\b/.test(a)) return ["ps"];
  return ["ps", "xbox"];
}

// Peças que "Cliente não quer fazer" oferece: as ligadas ao que está marcado; sem nada marcado, todas
export function recusasVisiveis(at) {
  const pecas = new Set();
  (at.marcados || []).forEach((id) => {
    const i = itemDe(id);
    if (!i) return;
    if (i.peca) pecas.add(i.peca);
    (i.recusas || []).forEach((p) => pecas.add(p));
  });
  const todas = RECUSAS_CONTROLE.itens;
  return pecas.size ? todas.filter((r) => pecas.has(r.peca)) : todas;
}

// ---- operações sobre a seleção ----
// `estado` = { relato, problema, atalhos }. Todas devolvem { patch, aviso } (veja reconciliar).
const nada = { patch: {}, aviso: "" };

// tira um item e tudo o que foi escolhido nele
function remover(at, id) {
  at.marcados = at.marcados.filter((x) => x !== id);
  delete at.modelos[id];
  delete at.lados[id];
  delete at.botoes[id];
}

export function alternarItem(estado, id) {
  const item = itemDe(id);
  const at = estado.atalhos;
  if (!item || !at) return nada;
  const novo = copiarAtalhos(at);
  if (!marcado(at, id)) {
    novo.marcados.push(id);
    // ex.: "Trocar analógico" já vem com o lado escolhido em "Analógico puxando"
    if (item.herdaLado && marcado(at, item.herdaLado) && ladosDe(at, item.herdaLado).length) novo.lados[id] = [...ladosDe(at, item.herdaLado)];
    return reconciliar(estado, novo);
  }
  remover(novo, id);
  if (item.lista === "defeito") {
    // desmarcar o defeito tira os diagnósticos dele, menos os que outro defeito marcado também sugere
    const outros = new Set(novo.marcados.flatMap((x) => sugestoesDe(novo, x)));
    sugestoesDe(at, id).filter((g) => !outros.has(g)).forEach((g) => remover(novo, g));
  }
  return reconciliar(estado, novo);
}

// Liga/desliga Esquerda ou Direita de um item marcado
export function alternarLado(estado, id, lado) {
  const item = itemDe(id);
  const at = estado.atalhos;
  if (!item?.lados || !at || !marcado(at, id) || !ORDEM_LADOS.includes(lado)) return nada;
  const novo = copiarAtalhos(at);
  const atual = new Set(ladosDe(at, id));
  atual.has(lado) ? atual.delete(lado) : atual.add(lado);
  novo.lados[id] = ORDEM_LADOS.filter((l) => atual.has(l));
  if (!novo.lados[id].length) delete novo.lados[id];
  return reconciliar(estado, novo);
}

// Escolhe K-Silver ou TMR de um item marcado; clicar de novo no mesmo tira a escolha
export function escolherModelo(estado, id, modelo) {
  const item = itemDe(id);
  const at = estado.atalhos;
  if (!item?.modelos || !at || !marcado(at, id) || !item.modelos.includes(modelo)) return nada;
  const novo = copiarAtalhos(at);
  if (novo.modelos[id] === modelo) delete novo.modelos[id];
  else novo.modelos[id] = modelo;
  return reconciliar(estado, novo);
}

// Liga/desliga um botão na caixa "Quais botões?"
export function alternarBotao(estado, id, botao) {
  const item = itemDe(id);
  const at = estado.atalhos;
  if (!item?.botoes || !at || !marcado(at, id) || !botaoDe(botao)) return nada;
  const novo = copiarAtalhos(at);
  const atual = botoesDe(at, id);
  novo.botoes[id] = atual.includes(botao) ? atual.filter((b) => b !== botao) : [...atual, botao];
  if (!novo.botoes[id].length) delete novo.botoes[id];
  return reconciliar(estado, novo);
}

// Tira todos os botões escolhidos de um defeito (botão "Limpar" da caixa)
export function limparBotoes(estado, id) {
  const at = estado.atalhos;
  if (!at || !botoesDe(at, id).length) return nada;
  const novo = copiarAtalhos(at);
  delete novo.botoes[id];
  return reconciliar(estado, novo);
}

// Limpa o que veio de um arquivo/backup: mantém só ids, lados, modelos e botões válidos.
// Devolve null se não houver atalhos.
export function sanitizarAtalhos(a) {
  if (!a || a.tipo !== "controle") return null;
  const marcados = [...new Set(Array.isArray(a.marcados) ? a.marcados : [])].filter((id) => itemDe(id));
  const obj = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
  const modelos = {};
  Object.entries(obj(a.modelos)).forEach(([id, m]) => {
    const item = itemDe(id);
    const aceita = item?.modelos?.includes(m) || (item?.fraseComModelo && typeof m === "string" && m.trim());
    if (aceita && marcados.includes(id)) modelos[id] = m;
  });
  const lados = {};
  Object.entries(obj(a.lados)).forEach(([id, l]) => {
    if (!itemDe(id)?.lados || !marcados.includes(id) || !Array.isArray(l)) return;
    const ok = ORDEM_LADOS.filter((x) => l.includes(x));
    if (ok.length) lados[id] = ok;
  });
  const botoes = {};
  Object.entries(obj(a.botoes)).forEach(([id, l]) => {
    if (!itemDe(id)?.botoes || !marcados.includes(id) || !Array.isArray(l)) return;
    const ok = [...new Set(l)].filter((b) => botaoDe(b));
    if (ok.length) botoes[id] = ok;
  });
  return { tipo: "controle", marcados, modelos, lados, botoes };
}
