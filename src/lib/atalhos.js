// Lógica dos atalhos de frases da OS (Controle e Console): marcar/desmarcar opções e manter os campos de
// texto em dia. Tudo aqui é função pura (recebe dados, devolve dados), por isso é fácil de testar.
//
// O que é guardado em cada equipamento:
//   atalhos = {
//     tipo: "controle" | "console",       // qual arquivo de frases vale (frasesControle.js ou frasesConsole.js)
//     marcados: [ids],                    // defeitos, diagnósticos e recusas marcados, na ordem do clique
//     modelos: { [id]: "K-Silver" | "1 TB" | ... }, // escolha única grudada no botão
//     lados: { [id]: ["esq", "dir"] },    // itens com Esquerda/Direita (só Controle)
//     botoes: { [id]: ["ps-x", ...] },    // defeitos com a caixa "Quais botões?" (só Controle)
//   }
//
// Como o texto é mantido: cada item marcado gera uma frase (que depende do lado, modelo, botões e
// das recusas). A cada mudança, o sistema compara as frases de antes com as de depois e troca no texto
// só o que mudou — o resto do que a pessoa digitou fica como está.
//
// As operações recebem `estado` = o equipamento ({ relato, problema, atalhos, aparelho }). O campo
// "Aparelho" só importa no Console: ele muda a ordem das sugestões e esconde itens de outro console.

import { BOTOES_CONTROLE, DEFEITOS_CONTROLE, DIAGNOSTICOS_CONTROLE, RECUSAS_CONTROLE } from "../data/frasesControle.js";
import { DEFEITOS_CONSOLE, DIAGNOSTICOS_CONSOLE, RECUSAS_CONSOLE } from "../data/frasesConsole.js";
import { ehConsole, ehControle } from "./catalogo.js";

// campo da OS que cada lista preenche
const CAMPO = { defeito: "relato", diagnostico: "problema", recusa: "relato" };
const ORDEM_LADOS = ["esq", "dir"];

// Junta as três listas de um arquivo de frases, cada item sabendo de que lista é e que campo preenche
function montar(defeitos, diagnosticos, recusas) {
  const todos = [
    ...defeitos.map((i) => ({ ...i, lista: "defeito", campo: CAMPO.defeito })),
    ...diagnosticos.map((i) => ({ ...i, lista: "diagnostico", campo: CAMPO.diagnostico })),
    ...recusas.itens.map((i) => ({ ...i, lista: "recusa", campo: CAMPO.recusa })),
  ];
  return { todos, porId: new Map(todos.map((i) => [i.id, i])), fraseRecusa: recusas.frase };
}
// um conjunto de frases por tipo de OS
const CONJUNTOS = {
  controle: montar(DEFEITOS_CONTROLE, DIAGNOSTICOS_CONTROLE, RECUSAS_CONTROLE),
  console: montar(DEFEITOS_CONSOLE, DIAGNOSTICOS_CONSOLE, RECUSAS_CONSOLE),
};
export const TIPOS_ATALHOS = Object.keys(CONJUNTOS);
const conj = (tipo) => CONJUNTOS[tipo] || CONJUNTOS.controle;
const tipoDe = (at) => (CONJUNTOS[at?.tipo] ? at.tipo : "controle");

// Todos os itens de um tipo (defeitos, diagnósticos e recusas), na ordem do arquivo de frases
export const todosItens = (tipo = "controle") => conj(tipo).todos;
export const itemDe = (id, tipo = "controle") => conj(tipo).porId.get(id);

// botões da caixa "Quais botões?" (só Controle), com a plataforma de cada um
const BOTOES = new Map(BOTOES_CONTROLE.flatMap((p) => p.grupos.flatMap((g) => g.itens.map((b) => [b.id, { ...b, plataforma: p.id }]))));
export const botaoDe = (id) => BOTOES.get(id);

export const atalhosVazio = (tipo = "controle") => ({ tipo: CONJUNTOS[tipo] ? tipo : "controle", marcados: [], modelos: {}, lados: {}, botoes: {} });

// Cópia independente (o formulário e a OS salva não podem dividir as mesmas listas)
export function copiarAtalhos(a) {
  const copiaListas = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, [...v]]));
  return { tipo: tipoDe(a), marcados: [...(a.marcados || [])], modelos: { ...(a.modelos || {}) }, lados: copiaListas(a.lados), botoes: copiaListas(a.botoes) };
}

// Que atalhos o equipamento usa: os que já têm algo marcado continuam do tipo em que foram marcados
// (para dar para desmarcar); senão, vale o tipo do equipamento. Outros equipamentos (Notebook, Geral...)
// não têm atalhos: devolve null.
export function tipoDeAtalhos(e) {
  if (e?.atalhos?.marcados?.length && CONJUNTOS[e.atalhos.tipo]) return e.atalhos.tipo;
  if (ehControle(e || {})) return "controle";
  if (ehConsole(e || {})) return "console";
  return null;
}

const ladosDe = (at, id) => at.lados?.[id] || [];
const botoesDe = (at, id) => at.botoes?.[id] || [];
const marcado = (at, id) => (at.marcados || []).includes(id);
// "a, b e c"
export const listaPt = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0] || "");
// qual das 4 versões da frase usar para os lados escolhidos
const chaveLados = (l) => (l.length >= 2 ? "ambos" : l[0] || "nenhum");

// ---- aparelho (só Console) ----

// Console pelo texto do campo "Aparelho": "ps5", "ps4", "ps3", "xbox" (One e Series), "x360" ou "" (vazio,
// PS2, Switch ou desconhecido). Vale o nome do catálogo ("PlayStation 4") e o apelido ("PS4").
export function plataformaConsole(aparelho) {
  const a = (aparelho || "").toLowerCase();
  if (/playstation\s*5|\bps\s?5\b/.test(a)) return "ps5";
  if (/playstation\s*4|\bps\s?4\b/.test(a)) return "ps4";
  if (/playstation\s*3|\bps\s?3\b/.test(a)) return "ps3";
  if (/360/.test(a)) return "x360";
  if (/xbox/.test(a)) return "xbox";
  return "";
}
// plataforma que vale para as sugestões deste estado ("" no Controle, que usa a caixa de botões)
const plataformaDe = (at, aparelho) => (tipoDe(at) === "console" ? plataformaConsole(aparelho) : "");

// O item aparece neste aparelho? (campo `so` do arquivo de frases; aparelho desconhecido mostra tudo)
export const disponivel = (item, plataforma) => !!item && (!item.so || !plataforma || item.so.includes(plataforma));

// ---- recusas ("Cliente não quer fazer…") ----

// Lados recusados de uma peça: null = peça não recusada. Recusa sem lado escolhido vale para os dois.
export function ladosRecusados(at, peca) {
  const r = conj(tipoDe(at)).todos.find((x) => x.lista === "recusa" && x.peca === peca);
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
  // uma frase para cada opção (ex.: cooler "Parado" ou "Barulho"); sem escolha, a frase `nenhum`
  if (typeof item.frase === "object") return item.frase[modelo] || item.frase.nenhum;
  // frase com {modelo} (ex.: "HD com defeito (1 TB).")
  return item.frase.replace("{modelo}", modelo ? ` (${modelo})` : "");
}

// Frase única das recusas: "Cliente não quer trocar o analógico direito e a manta."
export function fraseRecusas(at) {
  const tipo = tipoDe(at);
  const pecas = (at.marcados || [])
    .map((id) => itemDe(id, tipo))
    .filter((i) => i?.lista === "recusa")
    .map((i) => (i.lados ? i.texto[chaveLados(ladosDe(at, i.id))] : i.texto));
  return pecas.length ? conj(tipo).fraseRecusa.replace("{pecas}", listaPt(pecas)) : "";
}

// Todas as frases do estado, na ordem dos cliques: [{ chave, campo, frase, rotulo }]
export function frasesDoEstado(at) {
  const tipo = tipoDe(at);
  const lista = [];
  let recusaJa = false;
  (at?.marcados || []).forEach((id) => {
    const item = itemDe(id, tipo);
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

// Diagnósticos sugeridos por um defeito. No Controle, os de botão mudam conforme os botões escolhidos;
// no Console, a lista e a ordem mudam conforme o campo "Aparelho" (e itens de outro console somem).
export function sugestoesDe(at, defId, aparelho = "") {
  const tipo = tipoDe(at);
  const item = itemDe(defId, tipo);
  if (!item || item.lista !== "defeito") return [];
  const plat = plataformaDe(at, aparelho);
  const base = Array.isArray(item.sugere) ? item.sugere : item.sugere?.[plat] || item.sugere?.base || [];
  const extra = item.botoes ? botoesDe(at, defId).flatMap((b) => botaoDe(b)?.sugere || []) : [];
  return [...new Set([...base, ...extra])].filter((id) => disponivel(itemDe(id, tipo), plat));
}

// Plataformas da caixa de botões do Controle pelo texto do campo "Aparelho": ["ps"], ["xbox"] ou as duas
export function plataformasDoAparelho(aparelho) {
  const a = (aparelho || "").toLowerCase();
  if (/xbox/.test(a)) return ["xbox"];
  if (/playstation|dualsense|dualshock|\bps\s?\d?\b/.test(a)) return ["ps"];
  return ["ps", "xbox"];
}

// Peças que "Cliente não quer fazer" oferece: as ligadas ao que está marcado; sem nada marcado, todas.
// No Console, as de outro aparelho somem (menos as que já estão marcadas, para dar para desmarcar).
export function recusasVisiveis(at, aparelho = "") {
  const tipo = tipoDe(at);
  const plat = plataformaDe(at, aparelho);
  const pecas = new Set();
  (at.marcados || []).forEach((id) => {
    const i = itemDe(id, tipo);
    if (!i) return;
    if (i.peca) pecas.add(i.peca);
    (i.recusas || []).forEach((p) => pecas.add(p));
  });
  return conj(tipo).todos.filter((r) => r.lista === "recusa" && (marcado(at, r.id) || ((!pecas.size || pecas.has(r.peca)) && disponivel(r, plat))));
}

// ---- operações sobre a seleção ----
// Todas devolvem { patch, aviso } (veja reconciliar).
const nada = { patch: {}, aviso: "" };

// tira um item e tudo o que foi escolhido nele
function remover(at, id) {
  at.marcados = at.marcados.filter((x) => x !== id);
  delete at.modelos[id];
  delete at.lados[id];
  delete at.botoes[id];
}

export function alternarItem(estado, id) {
  const at = estado.atalhos;
  const item = itemDe(id, tipoDe(at));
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
    // desmarcar o defeito tira os diagnósticos que ele sugere na tela (no Console, os do aparelho atual),
    // menos os que outro defeito marcado também sugere
    const outros = new Set(novo.marcados.flatMap((x) => sugestoesDe(novo, x, estado.aparelho)));
    sugestoesDe(at, id, estado.aparelho).filter((g) => !outros.has(g)).forEach((g) => remover(novo, g));
  }
  return reconciliar(estado, novo);
}

// Liga/desliga Esquerda ou Direita de um item marcado
export function alternarLado(estado, id, lado) {
  const at = estado.atalhos;
  const item = itemDe(id, tipoDe(at));
  if (!item?.lados || !at || !marcado(at, id) || !ORDEM_LADOS.includes(lado)) return nada;
  const novo = copiarAtalhos(at);
  const atual = new Set(ladosDe(at, id));
  atual.has(lado) ? atual.delete(lado) : atual.add(lado);
  novo.lados[id] = ORDEM_LADOS.filter((l) => atual.has(l));
  if (!novo.lados[id].length) delete novo.lados[id];
  return reconciliar(estado, novo);
}

// Escolhe a opção grudada no botão (K-Silver/TMR, 500 GB/1 TB/2 TB, Parado/Barulho...);
// clicar de novo na mesma tira a escolha
export function escolherModelo(estado, id, modelo) {
  const at = estado.atalhos;
  const item = itemDe(id, tipoDe(at));
  if (!item?.modelos || !at || !marcado(at, id) || !item.modelos.includes(modelo)) return nada;
  const novo = copiarAtalhos(at);
  if (novo.modelos[id] === modelo) delete novo.modelos[id];
  else novo.modelos[id] = modelo;
  return reconciliar(estado, novo);
}

// Liga/desliga um botão na caixa "Quais botões?"
export function alternarBotao(estado, id, botao) {
  const at = estado.atalhos;
  const item = itemDe(id, tipoDe(at));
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

// Limpa o que veio de um arquivo/backup: mantém só ids, lados, modelos e botões válidos para o tipo.
// Devolve null se não houver atalhos (ou se o tipo for desconhecido).
export function sanitizarAtalhos(a) {
  if (!a || !CONJUNTOS[a.tipo]) return null;
  const tipo = a.tipo;
  const item = (id) => itemDe(id, tipo);
  const marcados = [...new Set(Array.isArray(a.marcados) ? a.marcados : [])].filter((id) => item(id));
  const obj = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
  const modelos = {};
  Object.entries(obj(a.modelos)).forEach(([id, m]) => {
    const it = item(id);
    const aceita = it?.modelos?.includes(m) || (it?.fraseComModelo && typeof m === "string" && m.trim());
    if (aceita && marcados.includes(id)) modelos[id] = m;
  });
  const lados = {};
  Object.entries(obj(a.lados)).forEach(([id, l]) => {
    if (!item(id)?.lados || !marcados.includes(id) || !Array.isArray(l)) return;
    const ok = ORDEM_LADOS.filter((x) => l.includes(x));
    if (ok.length) lados[id] = ok;
  });
  const botoes = {};
  Object.entries(obj(a.botoes)).forEach(([id, l]) => {
    if (!item(id)?.botoes || !marcados.includes(id) || !Array.isArray(l)) return;
    const ok = [...new Set(l)].filter((b) => botaoDe(b));
    if (ok.length) botoes[id] = ok;
  });
  return { tipo, marcados, modelos, lados, botoes };
}
