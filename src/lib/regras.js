// Regras de negócio do sistema (puras: recebem o "db" e devolvem resultados).
// Nada aqui mexe na tela; por isso é fácil testar (veja regras.test.js).

import { STATUS, RETIRADOS, COR_STATUS, GARANTIA_OPCOES, PODE_RETIRAR } from "../constants.js";
import { uid, iso, norm, same, diasEntre, parseMoeda, ptSort, deInput, dataBR, digitos } from "./utils.js";
import { ehControle } from "./catalogo.js";
import { copiarAtalhos } from "./atalhos.js";

// ---------- buscas por id ----------
export const acharCliente = (db, id) => db.clientes.find((c) => same(c.id, id));
export const acharOrdem = (db, id) => db.ordens.find((o) => same(o.id, id));
export const acharInsumo = (db, id) => db.estoque.find((i) => same(i.id, id));
export const acharProduto = (db, id) => db.produtos.find((i) => same(i.id, id));
// nome atual do item (se foi renomeado no estoque) ou o nome gravado na OS
export const nomeIns = (db, x) => acharInsumo(db, x.insumoId)?.nome ?? x.nome;
export const nomeProd = (db, x) => acharProduto(db, x.produtoId)?.nome ?? x.nome;

// Descrição curta do equipamento. Com aparelho preenchido, ele já diz o tipo e a marca
// ("PlayStation 5 CFI-1115A" em vez de "Console Sony PlayStation 5 CFI-1115A").
// O modelo "." (usado no catálogo quando não há modelo, ex.: notebooks) não aparece.
const textoModelo = (m) => (String(m ?? "").trim() === "." ? "" : m);
// Em controles o modelo é o da placa (campo `modeloPlaca`), usado quando `modelo` está vazio.
export const modeloDe = (e) => textoModelo(e.modelo) || (ehControle(e) ? e.modeloPlaca || "" : "");
export const descEq = (e) => (e.aparelho ? [e.aparelho, modeloDe(e)] : [e.equipamento, e.marca, modeloDe(e)]).filter(Boolean).join(" ");
export const equipResumo = (o) => o.equipamentos.map(descEq).join(" + ");

// ---------- valores ----------
// soma dos produtos vendidos junto do equipamento (têm preço próprio)
export const totalProdutos = (e) => (e.produtos || []).reduce((a, x) => a + x.quantidade * x.precoUnit, 0);
// valor realmente cobrado: serviço - desconto + produtos (null só quando não há serviço nem produto)
export function valorFinal(e) {
  const tp = totalProdutos(e);
  return e.valor == null ? tp || null : Math.max(0, e.valor - (e.desconto || 0)) + tp;
}
export const totalVenda = (v) => v.itens.reduce((a, x) => a + x.quantidade * x.precoUnit, 0);

// ---------- dias e cores ----------
export const diasStatus = (e) => diasEntre(new Date(e.statusAlteradoEm).getTime(), Date.now());
export const diasTotais = (o) =>
  diasEntre(new Date(o.abertaEm).getTime(), o.finalizada && o.finalizadaEm ? new Date(o.finalizadaEm).getTime() : Date.now());
export const corDe = (o, e) => (o.finalizada ? "cinza" : COR_STATUS[e.status] || "nenhuma");

// ---- status + switch "Retirado" ----
// O equipamento grava um status só ("Consertado e retirado"); a tela mostra o status base ("Consertado")
// no campo Status e o switch "Retirado" ligado.
const SUFIXO_RETIRADO = " e retirado";
// status sem o " e retirado" (o que aparece no campo Status)
export const statusBase = (s) => (s || "").replace(SUFIXO_RETIRADO, "");
// o switch "Retirado" está ligado?
export const estaRetirado = (s) => (s || "").endsWith(SUFIXO_RETIRADO);
// junta o status base com o switch; só Consertado, Recusado e Sem conserto aceitam "retirado"
export const juntarStatus = (base, retirado) => (retirado && PODE_RETIRAR.includes(base) ? base + SUFIXO_RETIRADO : base);

// ---------- movimentação de estoque ----------
// Altera a quantidade do item e registra no histórico (muda o objeto recebido)
export function movimentar(item, tipo, q, motivo) {
  item.quantidade += tipo === "entrada" ? q : -q;
  item.historico.push({ data: iso(), tipo, quantidade: q, motivo, saldo: item.quantidade });
}

// Compara o que a OS tinha com o que tem agora e diz o que precisa entrar/sair do estoque.
// campo: "insumos" ou "produtos"; idKey: "insumoId" ou "produtoId"
export function planoItens(antigas, novas, numero, campo, idKey) {
  const lista = (equips) => {
    const m = new Map();
    equips.forEach((e, pos) => (e[campo] || []).forEach((x) => m.set(e.eid + "|" + x[idKey], { ...x, pos })));
    return m;
  };
  const A = lista(antigas),
    N = lista(novas),
    multi = antigas.length > 1 || novas.length > 1,
    out = [];
  new Set([...A.keys(), ...N.keys()]).forEach((k) => {
    const a = A.get(k),
      n = N.get(k),
      qa = a ? a.quantidade : 0,
      qn = n ? n.quantidade : 0,
      base = n || a,
      d = qn - qa;
    if (!d) return;
    const rot = `OS ${numero}${multi ? ` equipamento ${base.pos + 1}` : ""}`;
    const item = { itemId: base[idKey], nome: base.nome };
    if (qn === 0) out.push({ ...item, tipo: "entrada", q: qa, motivo: `Estorno ${rot}` });
    else if (qa === 0) out.push({ ...item, tipo: "saida", q: qn, motivo: rot });
    else if (d > 0) out.push({ ...item, tipo: "saida", q: d, motivo: `${rot} (ajuste)` });
    else out.push({ ...item, tipo: "entrada", q: -d, motivo: `${rot} (ajuste)` });
  });
  // estornos (entradas) primeiro, para liberar estoque antes das saídas
  return out.sort((x, y) => (x.tipo === "entrada" ? 0 : 1) - (y.tipo === "entrada" ? 0 : 1));
}
export const planoInsumos = (a, n, num) => planoItens(a, n, num, "insumos", "insumoId");
export const planoProdutos = (a, n, num) => planoItens(a, n, num, "produtos", "produtoId");

// Confere se o estoque aguenta o plano. Devolve mensagem de erro ou null.
export function faltaEstoque(plano, buscar, rotulo) {
  const liquido = new Map();
  plano.forEach((p) => liquido.set(String(p.itemId), (liquido.get(String(p.itemId)) || 0) + (p.tipo === "saida" ? p.q : -p.q)));
  for (const [id, q] of liquido) {
    const it = buscar(id),
      disp = it ? it.quantidade : 0;
    if (q > disp) return `Estoque insuficiente de ${it ? it.nome : rotulo}: há ${disp} e a OS precisa de mais ${q}.`;
  }
  return null;
}

// ---------- salvar / finalizar / reabrir / excluir OS ----------
// Todas estas funções recebem o "draft" (cópia do banco) e podem alterá-lo.
// Se devolverem { erro }, a alteração é descartada.

// form = { id, clienteId, acessorios, equips: [ equipamentoDoFormulario ] }
export function aplicarSalvarOS(db, form) {
  if (!form.clienteId) return { erro: "Escolha ou cadastre um cliente." };
  const o = form.id ? acharOrdem(db, form.id) : null,
    numero = o ? o.numero : db.config.proximoNumero,
    agora = iso(),
    multi = form.equips.length > 1;
  const novos = [];
  for (let i = 0; i < form.equips.length; i++) {
    const f = form.equips[i],
      nm = multi ? `Equipamento ${i + 1}: ` : "";
    const err = (m) => ({ erro: nm + m, equipIdx: i });
    if (!f.equipamento.trim()) return err("informe o equipamento.");
    const vt = f.valorTxt.trim(),
      valor = vt === "" ? null : parseMoeda(vt);
    if (Number.isNaN(valor)) return err("valor inválido. Use, por exemplo, 149,90.");
    const dt = f.descontoTxt.trim(),
      desconto = dt === "" ? 0 : parseMoeda(dt);
    if (Number.isNaN(desconto)) return err("desconto inválido. Use, por exemplo, 10,00.");
    const velho = o ? o.equipamentos.find((x) => same(x.eid, f.eid)) : null;
    const e = {
      eid: f.eid,
      equipamento: f.equipamento.trim(),
      marca: f.marca.trim(),
      aparelho: (f.aparelho || "").trim(),
      modelo: f.modelo.trim(),
      serie: f.serie.trim(),
      cor: (f.cor || "").trim(),
      modeloPlaca: (f.modeloPlaca || "").trim(),
      tecnicoId: f.tecnicoId || null,
      relato: f.relato,
      problema: f.problema,
      servico: f.servico,
      valor,
      desconto,
      pago: !!f.pago,
      garantiaDias: f.garantiaDias === undefined ? 90 : f.garantiaDias,
      pagamento: f.pagamento,
      insumos: f.insumos.map((x) => ({ ...x })),
      produtos: f.produtos.map((x) => ({ ...x })),
      ...(f.atalhos ? { atalhos: copiarAtalhos(f.atalhos) } : {}),
      status: f.status,
      statusAlteradoEm: velho ? velho.statusAlteradoEm : agora,
      historicoStatus: velho ? velho.historicoStatus.slice() : [{ status: f.status, em: agora }],
    };
    if (velho && velho.status !== f.status) {
      e.statusAlteradoEm = agora;
      e.historicoStatus.push({ status: f.status, em: agora });
    }
    novos.push(e);
  }
  const antigos = o ? o.equipamentos : [];
  const plano = planoInsumos(antigos, novos, numero);
  const planoP = planoProdutos(antigos, novos, numero);
  const falta = faltaEstoque(plano, (id) => acharInsumo(db, id), "insumo") || faltaEstoque(planoP, (id) => acharProduto(db, id), "produto");
  if (falta) return { erro: falta };

  let os = o;
  if (!os) {
    os = { id: uid(), numero, abertaEm: agora, finalizada: false, finalizadaEm: null, equipamentos: [] };
    db.ordens.push(os);
    db.config.proximoNumero++;
  }
  Object.assign(os, { clienteId: form.clienteId, acessorios: (form.acessorios || "").trim(), equipamentos: novos });
  plano.forEach((p) => {
    const it = acharInsumo(db, p.itemId);
    if (it) movimentar(it, p.tipo, p.q, p.motivo);
  });
  planoP.forEach((p) => {
    const it = acharProduto(db, p.itemId);
    if (it) movimentar(it, p.tipo, p.q, p.motivo);
  });
  const baixos = [
    ...new Set(
      plano
        .filter((p) => p.tipo === "saida")
        .map((p) => acharInsumo(db, p.itemId))
        .filter((it) => it && it.quantidade < it.minimo)
        .map((it) => it.nome),
    ),
  ];
  return { os, aviso: baixos.length ? `Atenção, abaixo do mínimo: ${baixos.join(", ")}.` : "" };
}

// Confere se a OS pode ser finalizada. Devolve mensagem de erro ou null.
// Todo equipamento precisa estar encerrado: retirado ("… e retirado", o switch "Retirado" ligado) ou "Descartado".
export function validarFinalizacao(o) {
  const rot = (i) => (o.equipamentos.length > 1 ? `equipamento ${i + 1}` : "o equipamento");
  const pend = o.equipamentos.map((e, i) => [e, i]).filter(([e]) => !RETIRADOS.includes(e.status));
  if (pend.length) return `Para finalizar, todos precisam estar retirados (switch “Retirado” ligado) ou descartados. Faltam: ${pend.map(([, i]) => rot(i)).join(", ")}.`;
  const sem = o.equipamentos.map((e, i) => [e, i]).filter(([e]) => e.status === "Consertado e retirado" && (e.valor == null || !e.pagamento));
  if (sem.length) return `Informe valor e método de pagamento: ${sem.map(([, i]) => rot(i)).join(", ")}.`;
  return null;
}

export function finalizarOS(db, id) {
  const o = acharOrdem(db, id);
  o.finalizada = true;
  o.finalizadaEm = iso();
}

export function reabrirOS(db, id) {
  const o = acharOrdem(db, id),
    agora = iso();
  o.finalizada = false;
  o.finalizadaEm = null;
  o.equipamentos.forEach((e) => {
    e.statusAlteradoEm = agora;
    e.historicoStatus.push({ status: e.status, em: agora, nota: "reaberta" });
  });
}

// devolver = true devolve insumos e produtos ao estoque (estorno)
export function excluirOS(db, id, devolver) {
  const o = acharOrdem(db, id);
  if (devolver)
    o.equipamentos.forEach((e, i) => {
      const sufixo = o.equipamentos.length > 1 ? ` equipamento ${i + 1}` : "";
      e.insumos.forEach((x) => {
        const it = acharInsumo(db, x.insumoId);
        if (it) movimentar(it, "entrada", x.quantidade, `Estorno OS ${o.numero}${sufixo}`);
      });
      (e.produtos || []).forEach((x) => {
        const it = acharProduto(db, x.produtoId);
        if (it) movimentar(it, "entrada", x.quantidade, `Estorno OS ${o.numero}${sufixo}`);
      });
    });
  db.ordens = db.ordens.filter((x) => x !== o);
}

// ---------- vendas avulsas ----------
export function registrarVenda(db, { clienteId, itens, pagamento }) {
  const liquido = new Map();
  itens.forEach((x) => liquido.set(String(x.produtoId), (liquido.get(String(x.produtoId)) || 0) + x.quantidade));
  for (const [id, q] of liquido) {
    const it = acharProduto(db, id),
      disp = it ? it.quantidade : 0;
    if (q > disp) return { erro: `Estoque insuficiente de ${it ? it.nome : "produto"}: há ${disp} e a venda precisa de ${q}.` };
  }
  const numero = db.config.proximoVenda;
  const venda = { id: uid(), numero, data: iso(), clienteId: clienteId || null, itens: itens.map((x) => ({ ...x })), pagamento, cancelada: false, canceladaEm: null };
  venda.itens.forEach((x) => {
    const it = acharProduto(db, x.produtoId);
    if (it) movimentar(it, "saida", x.quantidade, `Venda ${numero}`);
  });
  db.vendas.push(venda);
  db.config.proximoVenda++;
  return { venda };
}

export function cancelarVenda(db, id) {
  const v = db.vendas.find((x) => same(x.id, id));
  v.itens.forEach((x) => {
    const it = acharProduto(db, x.produtoId);
    if (it) movimentar(it, "entrada", x.quantidade, `Estorno venda ${v.numero}`);
  });
  v.cancelada = true;
  v.canceladaEm = iso();
}

// ---------- migração: insumos da categoria "Produtos" -> produtos para revenda ----------
export const nomeExiste = (lista, nome, ignorarId) => lista.some((i) => !same(i.id, ignorarId) && norm(i.nome) === norm(nome));

// Item do estoque de insumos que na verdade é produto de revenda (sistema antigo: categoria "Produtos").
// Esses itens ficam fora da lista de insumos da OS; o certo é movê-los para "Produtos para revenda".
export const ehProdutoNoEstoque = (i) => norm(i.categoria) === norm("Produtos");
export function itensParaMigrar(db) {
  return db.estoque.filter(ehProdutoNoEstoque);
}
export function migrarEstoqueParaProdutos(db) {
  const alvos = itensParaMigrar(db);
  let movidos = 0;
  const ignorados = [];
  alvos.forEach((i) => {
    if (nomeExiste(db.produtos, i.nome)) {
      ignorados.push(i.nome);
      return;
    }
    db.produtos.push({
      id: uid(),
      nome: i.nome,
      categoria: i.subcategoria || "",
      subcategoria: "",
      precoVenda: 0,
      quantidade: i.quantidade,
      minimo: i.minimo,
      historico: i.historico.map((h) => ({ ...h })),
    });
    movidos++;
  });
  db.estoque = db.estoque.filter((i) => !alvos.includes(i) || ignorados.includes(i.nome));
  return { movidos, ignorados };
}

// ---------- categorias (filtros do estoque) ----------
// [[chaveNormalizada, nomeOriginal], ...] ordenado
export function categoriasDe(itens) {
  const m = new Map();
  itens.forEach((i) => {
    const k = norm(i.categoria);
    if (k && !m.has(k)) m.set(k, i.categoria);
  });
  return [...m.entries()].sort((a, b) => ptSort(a[1], b[1]));
}
export function subcategoriasDe(itens) {
  const m = new Map();
  itens.forEach((i) => {
    const k = norm(i.subcategoria);
    if (k && !m.has(k)) m.set(k, i.subcategoria);
  });
  return [...m.values()].sort(ptSort);
}

// Aplica busca + filtros da tela de estoque
export function filtrarItens(itens, { busca, cat, sub, soBaixo }) {
  const palavras = norm(busca).split(/\s+/).filter(Boolean);
  return itens
    .filter((i) => {
      if (soBaixo && !(i.quantidade < i.minimo)) return false;
      if (cat === "__sem") {
        if (norm(i.categoria) !== "") return false;
      } else if (cat && norm(i.categoria) !== cat) return false;
      if (sub === "__sem") {
        if (norm(i.subcategoria) !== "") return false;
      } else if (sub && norm(i.subcategoria) !== sub) return false;
      const alvo = norm(i.nome + " " + i.categoria + " " + (i.subcategoria || ""));
      return palavras.every((p) => alvo.includes(p));
    })
    .sort((a, b) => ptSort(a.nome, b.nome));
}

// ---------- períodos (histórico de estoque e relatórios) ----------
// Devolve { ini, fim, rot } (fim exclusivo) ou { erro }
export function intervaloPor(modo, ref, deTxt, ateTxt) {
  const y = ref.getFullYear(),
    m = ref.getMonth(),
    d = ref.getDate();
  if (modo === "dia")
    return { ini: new Date(y, m, d), fim: new Date(y, m, d + 1), rot: ref.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }) };
  if (modo === "semana") {
    // semana de segunda a domingo
    const ini = new Date(y, m, d - ((ref.getDay() + 6) % 7)),
      fim = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 7);
    return { ini, fim, rot: `Semana de ${dataBR(ini)} a ${dataBR(new Date(fim.getFullYear(), fim.getMonth(), fim.getDate() - 1))}` };
  }
  if (modo === "mes") return { ini: new Date(y, m, 1), fim: new Date(y, m + 1, 1), rot: ref.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) };
  const de = deInput(deTxt),
    ate = deInput(ateTxt);
  if (!de || !ate) return { erro: "Informe as duas datas." };
  if (de > ate) return { erro: "A data inicial é depois da data final." };
  return { ini: de, fim: new Date(ate.getFullYear(), ate.getMonth(), ate.getDate() + 1), rot: `${dataBR(de)} a ${dataBR(ate)}` };
}
// Move a data de referência para o período anterior (-1) ou seguinte (+1)
export function moverRef(modo, ref, n) {
  const y = ref.getFullYear(),
    m = ref.getMonth(),
    d = ref.getDate();
  if (modo === "mes") return new Date(y, m + n, 1);
  return new Date(y, m, d + n * (modo === "semana" ? 7 : 1));
}

// Soma entradas e saídas de cada insumo entre dois instantes (ini inclusive, fim exclusivo)
export function calcIntervalo(estoque, ini, fim) {
  const linhas = [],
    movs = [];
  estoque.forEach((i) => {
    let e = 0,
      s = 0;
    i.historico.forEach((h) => {
      const t = new Date(h.data).getTime();
      if (isNaN(t) || t < ini || t >= fim || h.motivo === "Estoque inicial") return;
      if (h.tipo === "entrada") e += h.quantidade;
      else s += h.quantidade;
      movs.push({ t, nome: i.nome, tipo: h.tipo, q: h.quantidade, motivo: h.motivo || "" });
    });
    if (e || s) linhas.push({ nome: i.nome, e, s });
  });
  linhas.sort((a, b) => (b.s > 0) - (a.s > 0) || b.s - a.s || b.e - a.e || ptSort(a.nome, b.nome));
  movs.sort((a, b) => b.t - a.t);
  return { linhas, movs, nSaida: linhas.filter((l) => l.s > 0).length, nEntrada: linhas.filter((l) => l.e > 0).length };
}
export function calcPeriodo(estoque, diasAtras) {
  const fim = Date.now(),
    corte = fim - diasAtras * 86400000;
  return { ...calcIntervalo(estoque, corte, fim + 1), fim, corte };
}

// ---------- relatório de OS ----------
// data em que o equipamento saiu: último registro de status "retirado" (ignora o registro de reabertura)
export function dataSaida(o, e) {
  const h = e.historicoStatus.filter((x) => RETIRADOS.includes(x.status) && !x.nota).at(-1);
  return h ? h.em : o.finalizadaEm || e.statusAlteradoEm;
}
// Grava os dias de garantia escolhidos ao gerar o PDF de saída. mapa = { [eid]: dias | null }.
// Só aceita os prazos da lista (ou null = sem garantia). Devolve quantos equipamentos mudaram.
export function definirGarantias(db, osId, mapa) {
  const o = acharOrdem(db, osId);
  if (!o) return 0;
  let n = 0;
  o.equipamentos.forEach((e) => {
    if (!(e.eid in mapa)) return;
    const v = mapa[e.eid];
    if (v !== null && !GARANTIA_OPCOES.includes(v)) return;
    if (e.garantiaDias !== v) n++;
    e.garantiaDias = v;
  });
  return n;
}
// texto de garantia (só para "Consertado e retirado" com garantia definida)
export function garantiaInfo(o, e) {
  if (e.status !== "Consertado e retirado" || e.garantiaDias == null) return "";
  const restam = e.garantiaDias - diasEntre(new Date(dataSaida(o, e)).getTime(), Date.now());
  const d = (n) => `${n} dia${n === 1 ? "" : "s"}`;
  return restam >= 0 ? ` · Garantia: ainda ${d(restam)}` : ` · Garantia expirada há ${d(-restam)}`;
}
export function calcRel(db, ini, fim) {
  const T = (x) => new Date(x).getTime();
  const entradas = db.ordens.filter((o) => T(o.abertaEm) >= ini && T(o.abertaEm) < fim).sort((a, b) => T(b.abertaEm) - T(a.abertaEm));
  const saidas = [];
  db.ordens.forEach((o) =>
    o.equipamentos.forEach((e, i) => {
      if (!RETIRADOS.includes(e.status)) return;
      const t = T(dataSaida(o, e));
      if (t >= ini && t < fim) saidas.push({ o, e, i, t });
    }),
  );
  saidas.sort((a, b) => b.t - a.t);
  const total = saidas.reduce((a, x) => a + (valorFinal(x.e) || 0), 0),
    pag = new Map();
  saidas.forEach((x) => {
    if (x.e.valor == null) return;
    const k = x.e.pagamento || "Sem pagamento informado",
      c = pag.get(k) || { n: 0, v: 0 };
    c.n++;
    c.v += valorFinal(x.e) || 0;
    pag.set(k, c);
  });
  return { entradas, saidas, total, pag, nEqEnt: entradas.reduce((a, o) => a + o.equipamentos.length, 0), nOsSai: new Set(saidas.map((x) => x.o.id)).size };
}

// ---------- OS de um cliente (janela do cliente na aba Clientes) ----------
// Separa em abertas e finalizadas, cada grupo da OS mais nova para a mais antiga (nº maior primeiro).
export function osDoCliente(db, clienteId) {
  const doCliente = db.ordens.filter((o) => same(o.clienteId, clienteId)).sort((a, b) => b.numero - a.numero);
  return { abertas: doCliente.filter((o) => !o.finalizada), finalizadas: doCliente.filter((o) => o.finalizada) };
}

// ---------- clientes repetidos ----------
// Nome comparado sem acento, sem diferença de maiúsculas e com espaços repetidos reduzidos a um,
// para "José  da Silva" e "jose da silva" contarem como o mesmo nome.
const nomeComparavel = (s) => norm(s).replace(/\s+/g, " ");
// Clientes que já têm o mesmo nome OU o mesmo telefone do cadastro que está sendo salvo.
// `ignorarId` é o próprio cliente (na edição ele não conta como repetido de si mesmo).
// Devolve [{ c, nome, telefone }], com `nome`/`telefone` = true no que coincidiu.
export function clientesRepetidos(clientes, nome, telefone, ignorarId = null) {
  const n = nomeComparavel(nome),
    t = digitos(telefone);
  return clientes
    .filter((c) => ignorarId == null || !same(c.id, ignorarId))
    .map((c) => ({ c, nome: !!n && nomeComparavel(c.nome) === n, telefone: !!t && digitos(c.telefone) === t }))
    .filter((x) => x.nome || x.telefone);
}

// ---------- avisos de OS paradas ----------
// OS elegível: não finalizada, algum equipamento parado há 30+ dias e sem aviso nos últimos 30 dias
export function osParaAviso(o) {
  if (o.finalizada || !o.equipamentos.length) return null;
  const eq = o.equipamentos.reduce((a, b) => (diasStatus(b) > diasStatus(a) ? b : a));
  const dias = diasStatus(eq);
  if (dias < 30) return null;
  if (o.avisadoEm && diasEntre(new Date(o.avisadoEm).getTime(), Date.now()) < 30) return null;
  return { eq, dias };
}
// Lista da aba Avisos, com filtro e ordem escolhidos na tela:
//   ordem "parada" = parada há mais tempo primeiro (padrão) · "antigas" = aberta há mais tempo primeiro
//   · "novas" = aberta mais recentemente primeiro. Empate: nº da OS.
//   equip = chave de equipamentosConhecidos(); a OS entra se algum equipamento dela casar.
// Devolve { lista: [{ o, a }], todas: [OS elegíveis sem o filtro de equipamento] }.
export function listaAvisos(db, { ordem = "parada", equip = "" } = {}) {
  const todas = db.ordens.map((o) => ({ o, a: osParaAviso(o) })).filter((x) => x.a);
  const aberta = (x) => new Date(x.o.abertaEm).getTime() || 0;
  const cmp = {
    parada: (x, y) => y.a.dias - x.a.dias,
    antigas: (x, y) => aberta(x) - aberta(y),
    novas: (x, y) => aberta(y) - aberta(x),
  }[ordem] || ((x, y) => y.a.dias - x.a.dias);
  const lista = todas.filter((x) => x.o.equipamentos.some((e) => casaEquip(e, equip))).sort((x, y) => cmp(x, y) || x.o.numero - y.o.numero);
  return { lista, todas: todas.map((x) => x.o) };
}
// Link do WhatsApp que abre a conversa com o cliente já com a mensagem escrita (wa.me).
// O WhatsApp não envia nada sozinho: a pessoa ainda confere e aperta "enviar".
// Telefone brasileiro com DDD (10 ou 11 dígitos) ganha o código do país 55; se já vier com 55 (12 ou 13
// dígitos), fica como está. Sem DDD ou com tamanho estranho, devolve null (não dá para saber o número certo).
export function linkWhatsApp(telefone, texto) {
  let n = digitos(telefone).replace(/^0+/, ""); // tira zeros de discagem, ex.: "011 9..." ou "0 11 9..."
  if (n.length === 10 || n.length === 11) n = "55" + n;
  else if (!((n.length === 12 || n.length === 13) && n.startsWith("55"))) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto ?? "")}`;
}
export function textoAviso(db, o, eq, dias) {
  const c = acharCliente(db, o.clienteId),
    nome = c ? c.nome.split(" ")[0] : "";
  const aparelho = descEq(eq) || "aparelho";
  return db.config.modeloAviso
    .replaceAll("{cliente}", nome)
    .replaceAll("{aparelho}", aparelho)
    .replaceAll("{numero}", String(o.numero))
    .replaceAll("{dias}", String(dias));
}

// ---------- lista de OS (filtros e busca) ----------
// Opções do filtro "equipamento": os tipos (Console, Controle...) e os aparelhos (PlayStation 5...).
// Devolve [[chave, nome, grupo]], com chave "t:<tipo>" ou "a:<aparelho>" (texto normalizado) e
// grupo "tipo" ou "aparelho", para a tela separar as duas listas.
// `ordens`: de quais OS tirar os nomes. Sem ele, usa todas as OS e também o catálogo
// (lista de OS); a aba Avisos passa só as OS da lista dela, para não oferecer filtro vazio.
export function equipamentosConhecidos(db, ordens = null) {
  const tipos = new Map(),
    aparelhos = new Map();
  const add = (m, nome) => {
    if (nome && !m.has(norm(nome))) m.set(norm(nome), nome);
  };
  if (!ordens) {
    db.catalogo.equipamentos.forEach((e) => add(tipos, e.nome));
    (db.catalogo.aparelhos || []).forEach((a) => add(aparelhos, a.nome));
  }
  (ordens || db.ordens).forEach((o) =>
    o.equipamentos.forEach((e) => {
      add(tipos, e.equipamento);
      add(aparelhos, e.aparelho);
    }),
  );
  const lista = (m, p, grupo) => [...m.entries()].sort((a, b) => ptSort(a[1], b[1])).map(([k, n]) => [p + k, n, grupo]);
  return [...lista(tipos, "t:", "tipo"), ...lista(aparelhos, "a:", "aparelho")];
}
// O equipamento passa no filtro? (chave vinda de equipamentosConhecidos; "" = todos)
export function casaEquip(e, chave) {
  if (!chave) return true;
  if (chave.startsWith("a:")) return norm(e.aparelho) === chave.slice(2);
  return norm(e.equipamento) === chave.replace(/^t:/, "");
}
// Busca da lista de OS. Cada palavra digitada precisa casar com algum campo:
// - só números: nº da OS ou telefone do cliente;
// - texto: nome do cliente;
// - e, com 4 caracteres ou mais, o nº de série de qualquer equipamento da OS.
// O serial é comparado sem espaços, traços e pontos ("S01-F12" acha "s01f12"), porque
// cada um digita de um jeito. O mínimo de 4 caracteres evita que buscar "12" (nº de OS)
// traga todas as OS cujo serial tenha "12" no meio.
const soAlfaNum = (s) => norm(s).replace(/[^a-z0-9]/g, "");
export function casaBusca(db, o, q) {
  const tokens = norm(q).split(/\s+/).filter((t) => t && t !== "os" && t !== "#");
  const c = acharCliente(db, o.clienteId),
    nome = norm(c ? c.nome : ""),
    tel = String(c ? c.telefone : "").replace(/\D/g, "");
  const series = o.equipamentos.map((e) => soAlfaNum(e.serie)).filter(Boolean);
  return tokens.every((t) => {
    const s = soAlfaNum(t);
    if (s.length >= 4 && series.some((x) => x.includes(s))) return true;
    return /^\d+$/.test(t) ? String(o.numero).includes(t) || tel.includes(t) : nome.includes(t);
  });
}
// Monta os grupos (uma OS + seus equipamentos que passam nos filtros), já ordenados
export function gruposDaLista(db, { finalizadas, busca, status, equip, ordem, dir }) {
  const grupos = [];
  db.ordens
    .filter((o) => !!o.finalizada === finalizadas)
    .filter((o) => !busca.trim() || casaBusca(db, o, busca))
    .forEach((o) => {
      const itens = [];
      o.equipamentos.forEach((e, i) => {
        if (status && e.status !== status) return;
        if (!casaEquip(e, equip)) return;
        itens.push({ e, i });
      });
      if (itens.length) grupos.push({ o, itens });
    });
  const chave = {
    numero: (g) => g.o.numero,
    aberta: (g) => new Date(g.o.abertaEm).getTime(),
    mudanca: (g) => Math.max(...g.itens.map((x) => new Date(x.e.statusAlteradoEm).getTime())),
    cliente: (g) => norm(acharCliente(db, g.o.clienteId)?.nome),
  }[ordem];
  grupos.sort((a, b) => {
    const x = chave(a),
      y = chave(b);
    let r = typeof x === "string" ? x.localeCompare(y) : x - y;
    if (dir === "desc") r = -r;
    return r || a.o.numero - b.o.numero;
  });
  return grupos;
}

export { STATUS };
