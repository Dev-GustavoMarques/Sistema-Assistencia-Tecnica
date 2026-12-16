// Regras de negócio do sistema (puras: recebem o "db" e devolvem resultados).
// Nada aqui mexe na tela; por isso é fácil testar (veja regras.test.js).

import { STATUS, RETIRADOS, COR_STATUS, GARANTIA_OPCOES } from "../constants.js";
import { uid, iso, norm, same, diasEntre, parseMoeda, ptSort, deInput, dataBR } from "./utils.js";

// ---------- buscas por id ----------
export const acharCliente = (db, id) => db.clientes.find((c) => same(c.id, id));
export const acharOrdem = (db, id) => db.ordens.find((o) => same(o.id, id));
export const acharInsumo = (db, id) => db.estoque.find((i) => same(i.id, id));
export const acharProduto = (db, id) => db.produtos.find((i) => same(i.id, id));
// nome atual do item (se foi renomeado no estoque) ou o nome gravado na OS
export const nomeIns = (db, x) => acharInsumo(db, x.insumoId)?.nome ?? x.nome;
export const nomeProd = (db, x) => acharProduto(db, x.produtoId)?.nome ?? x.nome;

export const descEq = (e) => [e.equipamento, e.marca, e.modelo].filter(Boolean).join(" ");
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
      modelo: f.modelo.trim(),
      serie: f.serie.trim(),
      cor: (f.cor || "").trim(),
      modeloPlaca: (f.modeloPlaca || "").trim(),
      enderecoBluetooth: (f.enderecoBluetooth || "").trim(),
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
      ...(f.atalhos ? { atalhos: { ...f.atalhos, marcados: [...f.atalhos.marcados], modelos: { ...f.atalhos.modelos } } } : {}),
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
// Todo equipamento precisa estar encerrado: retirado ("… e retirado") ou "Descartado".
export function validarFinalizacao(o) {
  const rot = (i) => (o.equipamentos.length > 1 ? `equipamento ${i + 1}` : "o equipamento");
  const pend = o.equipamentos.map((e, i) => [e, i]).filter(([e]) => !RETIRADOS.includes(e.status));
  if (pend.length) return `Para finalizar, todos precisam estar retirados (status “… e retirado”) ou descartados. Faltam: ${pend.map(([, i]) => rot(i)).join(", ")}.`;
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
export function equipamentosConhecidos(db) {
  const m = new Map();
  db.catalogo.equipamentos.forEach((e) => m.set(norm(e.nome), e.nome));
  db.ordens.forEach((o) =>
    o.equipamentos.forEach((e) => {
      if (e.equipamento && !m.has(norm(e.equipamento))) m.set(norm(e.equipamento), e.equipamento);
    }),
  );
  return [...m.entries()].sort((a, b) => ptSort(a[1], b[1]));
}
export function casaBusca(db, o, q) {
  const tokens = norm(q).split(/\s+/).filter((t) => t && t !== "os" && t !== "#");
  const c = acharCliente(db, o.clienteId),
    nome = norm(c ? c.nome : ""),
    tel = String(c ? c.telefone : "").replace(/\D/g, "");
  return tokens.every((t) => (/^\d+$/.test(t) ? String(o.numero).includes(t) || tel.includes(t) : nome.includes(t)));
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
        if (equip && norm(e.equipamento) !== equip) return;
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
