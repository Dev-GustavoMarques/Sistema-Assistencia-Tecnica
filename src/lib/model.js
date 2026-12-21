// Modelo de dados: como o "banco" é criado, limpo (sanitizado), migrado e guardado no navegador.

import { logoValida } from "./logo.js";
import { KEY, KEY_ANTIGA, STATUS, STATUS_ANTIGOS, GARANTIA_OPCOES, PAGTO, MODELO_AVISO } from "../constants.js";
import { uid, iso, norm, fmtTel, fmtCnpj, inteiro } from "./utils.js";
import { sanitizarAtalhos } from "./atalhos.js";

// Banco vazio (estado inicial de um sistema novo)
export const vazio = () => ({
  estoque: [], // insumos (peças, químicos, consumíveis)
  produtos: [], // produtos para revenda
  clientes: [],
  // catálogo em 4 níveis: equipamento (tipo: Console, Controle...) > marca > aparelho (PlayStation 5...) > modelo (CFI-1115A...)
  // aparelhos: { id, nome, equipamentoId, marcaId } · modelos: { id, nome, aparelhoId }
  catalogo: { equipamentos: [], marcas: [], aparelhos: [], modelos: [], tecnicos: [] },
  ordens: [],
  vendas: [],
  anotacoes: [],
  config: {
    proximoNumero: 1,
    proximoVenda: 1,
    nomeLoja: "",
    cnpj: "",
    logo: "",
    condicoesEntrada: "", // uma condição por linha; fica só no navegador (não vai para o código público)
    lembretes: ["12:00", "17:00"],
    ultimoBackupEm: null,
    dispensados: [],
    modeloAviso: MODELO_AVISO,
  },
});

// ---------- sanitizadores: limpam dados vindos de arquivos importados ----------

// insumos usados numa OS: descarta sem insumoId ou com quantidade <= 0
export function sanitizarInsumosOS(lista) {
  return (Array.isArray(lista) ? lista : [])
    .map((x) =>
      x && typeof x === "object" ? { insumoId: x.insumoId, nome: String(x.nome ?? ""), quantidade: inteiro(x.quantidade) } : null,
    )
    .filter((x) => x && x.insumoId != null && x.quantidade > 0);
}

// produtos vendidos junto de um serviço (ou numa venda avulsa): têm preço próprio
export function sanitizarProdutosOS(lista) {
  return (Array.isArray(lista) ? lista : [])
    .map((x) =>
      x && typeof x === "object"
        ? {
            produtoId: x.produtoId,
            nome: String(x.nome ?? ""),
            quantidade: inteiro(x.quantidade),
            precoUnit: ((n) => (Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0))(Number(x.precoUnit)),
          }
        : null,
    )
    .filter((x) => x && x.produtoId != null && x.quantidade > 0);
}

function sanitizarHistorico(h) {
  return Array.isArray(h)
    ? h
        .filter((x) => x && (x.tipo === "entrada" || x.tipo === "saida"))
        .map((x) => ({
          data: String(x.data ?? ""),
          tipo: x.tipo,
          quantidade: inteiro(x.quantidade),
          motivo: String(x.motivo ?? ""),
          saldo: x.saldo === undefined ? undefined : inteiro(x.saldo),
        }))
    : [];
}

// Insumos: nome único (sem diferenciar acento/maiúsculas), id único, números inteiros
export function sanitizarEstoque(dados) {
  const ids = new Set(),
    nomes = new Set(),
    saida = [];
  let ignorados = 0;
  for (const d of Array.isArray(dados) ? dados : []) {
    if (!d || typeof d !== "object") {
      ignorados++;
      continue;
    }
    const nome = String(d.nome ?? "").trim();
    if (!nome || nomes.has(norm(nome))) {
      ignorados++;
      continue;
    }
    nomes.add(norm(nome));
    let id = Number(d.id);
    while (!Number.isFinite(id) || ids.has(id)) id = uid();
    ids.add(id);
    saida.push({
      id,
      nome,
      categoria: String(d.categoria ?? "").trim(),
      subcategoria: String(d.subcategoria ?? "").trim(),
      quantidade: inteiro(d.quantidade),
      minimo: inteiro(d.minimo),
      historico: sanitizarHistorico(d.historico),
    });
  }
  return { itens: saida, ignorados };
}

// Produtos para revenda: igual ao estoque de insumos, mas com preço de venda
export function sanitizarProdutos(dados) {
  const ids = new Set(),
    nomes = new Set(),
    saida = [];
  for (const d of Array.isArray(dados) ? dados : []) {
    if (!d || typeof d !== "object") continue;
    const nome = String(d.nome ?? "").trim();
    if (!nome || nomes.has(norm(nome))) continue;
    nomes.add(norm(nome));
    let id = Number(d.id);
    while (!Number.isFinite(id) || ids.has(id)) id = uid();
    ids.add(id);
    const pv = Number(d.precoVenda);
    saida.push({
      id,
      nome,
      categoria: String(d.categoria ?? "").trim(),
      subcategoria: String(d.subcategoria ?? "").trim(),
      precoVenda: Number.isFinite(pv) ? Math.max(0, Math.round(pv)) : 0,
      quantidade: inteiro(d.quantidade),
      minimo: inteiro(d.minimo),
      historico: sanitizarHistorico(d.historico),
    });
  }
  return saida;
}

// Vendas avulsas: sempre à vista, pagamento validado, cliente opcional
export function sanitizarVendas(dados, clientesValidos) {
  const ids = new Set(),
    saida = [];
  for (const d of Array.isArray(dados) ? dados : []) {
    if (!d || typeof d !== "object") continue;
    const numero = Number.isFinite(+d.numero) ? Math.floor(+d.numero) : null;
    if (numero == null) continue;
    let id = Number(d.id);
    while (!Number.isFinite(id) || ids.has(id)) id = uid();
    ids.add(id);
    const itens = sanitizarProdutosOS(d.itens);
    if (!itens.length) continue;
    const clienteId = d.clienteId != null && clientesValidos.has(d.clienteId) ? d.clienteId : null;
    const pagamento = PAGTO.includes(d.pagamento) ? d.pagamento : PAGTO[0];
    saida.push({ id, numero, data: String(d.data || iso()), clienteId, itens, pagamento, cancelada: !!d.cancelada, canceladaEm: d.canceladaEm || null });
  }
  return saida;
}

// ---------- migração de OS ----------
// Converte OS no formato antigo (um equipamento só, campos na OS) para o novo (lista `equipamentos`).
// OS que já estão no formato novo passam por aqui para receber valores padrão nos campos que faltam.
export function migrarOS(o) {
  const t = (x) => String(x ?? ""),
    arr = (x) => (Array.isArray(x) ? x : []),
    base = o.abertaEm || iso();
  const eq =
    Array.isArray(o.equipamentos) && o.equipamentos.length
      ? o.equipamentos
      : [{ equipamento: o.equipamento, marca: o.marca, modelo: o.modelo, serie: o.serie }];
  // formato antigo: relato, problema, serviço, valor, pagamento, insumos, técnico e status ficavam na OS inteira
  // eslint-disable-next-line no-unused-vars
  const { equipamento, marca, modelo, serie, corManual, relato, problema, servico, valor, pagamento, insumos, tecnicoId, status, statusAlteradoEm, historicoStatus, ...r } = o;
  // converte nomes antigos de status ("Na bancada", "Consertado"...) para os atuais
  const nomeStatus = (s) => STATUS_ANTIGOS[s] ?? s;
  const stAntigo = STATUS.includes(nomeStatus(status)) ? nomeStatus(status) : STATUS[0],
    stEm = statusAlteradoEm || base;
  const equipamentos = eq.map((e, i) => {
    const novo = e.status !== undefined,
      st = novo ? (STATUS.includes(nomeStatus(e.status)) ? nomeStatus(e.status) : STATUS[0]) : stAntigo;
    const v = novo ? e.valor : i === 0 ? valor : null,
      vn = v == null || v === "" ? null : Math.max(0, Math.round(+v));
    const dv = novo ? e.desconto : null,
      dn = dv == null || dv === "" ? 0 : Math.max(0, Math.round(+dv));
    const gd = novo ? e.garantiaDias : undefined,
      garantiaDias = gd === null ? null : GARANTIA_OPCOES.includes(gd) ? gd : 90;
    const pgto = t(novo ? e.pagamento : i === 0 ? pagamento : "");
    const atalhos = sanitizarAtalhos(novo ? e.atalhos : null);
    return {
      eid: e.eid ?? uid(),
      equipamento: t(e.equipamento),
      marca: t(e.marca),
      aparelho: t(e.aparelho), // nível novo do catálogo; OS antigas ficam com ""
      modelo: t(e.modelo),
      serie: t(e.serie),
      cor: t(e.cor),
      modeloPlaca: t(e.modeloPlaca),
      tecnicoId: (novo ? e.tecnicoId : tecnicoId) ?? null,
      relato: t(novo ? e.relato : i === 0 ? relato : ""),
      problema: t(novo ? e.problema : i === 0 ? problema : ""),
      servico: t(novo ? e.servico : i === 0 ? servico : ""),
      valor: Number.isFinite(vn) ? vn : null,
      desconto: Number.isFinite(dn) ? dn : 0,
      pago: !!(novo && e.pago),
      garantiaDias,
      pagamento: PAGTO.includes(pgto) ? pgto : "",
      insumos: sanitizarInsumosOS(novo ? e.insumos : i === 0 ? insumos : []),
      produtos: sanitizarProdutosOS(novo ? e.produtos : []),
      ...(atalhos ? { atalhos } : {}),
      status: st,
      statusAlteradoEm: (novo ? e.statusAlteradoEm : stEm) || base,
      // o histórico também passa para os nomes novos
      historicoStatus: arr(novo ? e.historicoStatus : i === 0 ? historicoStatus : []).map((h) => (h && typeof h === "object" ? { ...h, status: nomeStatus(h.status) } : h)),
    };
  });
  return { ...r, equipamentos };
}

// Recebe qualquer objeto (arquivo importado, dados antigos...) e devolve um banco válido e completo
export function normalizar(d) {
  const v = vazio();
  if (!d || typeof d !== "object") return v;
  const arr = (x) => (Array.isArray(x) ? x : []);
  v.estoque = sanitizarEstoque(d.estoque).itens;
  v.produtos = sanitizarProdutos(d.produtos);
  v.clientes = arr(d.clientes)
    .filter((c) => c && c.nome)
    .map((c) => ({ id: c.id ?? uid(), nome: String(c.nome), telefone: fmtTel(c.telefone), criadoEm: c.criadoEm || iso() }));
  const cat = d.catalogo || {};
  v.catalogo.equipamentos = arr(cat.equipamentos).filter((x) => x && x.nome).map((x) => ({ id: x.id ?? uid(), nome: String(x.nome) }));
  v.catalogo.marcas = arr(cat.marcas).filter((x) => x && x.nome).map((x) => ({ id: x.id ?? uid(), nome: String(x.nome) }));
  // Catálogo antigo (3 níveis) não tem `aparelhos`: lá, o "modelo" era o aparelho (ex.: Console · Sony · PS5).
  // Nesse caso os modelos antigos viram aparelhos (mesmo id e ligações) e a lista de modelos começa vazia.
  const formatoNovo = Array.isArray(cat.aparelhos);
  v.catalogo.aparelhos = arr(formatoNovo ? cat.aparelhos : cat.modelos)
    .filter((x) => x && x.nome)
    .map((x) => ({ id: x.id ?? uid(), nome: String(x.nome), equipamentoId: x.equipamentoId ?? null, marcaId: x.marcaId ?? null }));
  const idsAparelhos = new Set(v.catalogo.aparelhos.map((x) => String(x.id)));
  // modelo sem aparelho válido não tem onde aparecer na tela; por isso é descartado
  v.catalogo.modelos = formatoNovo
    ? arr(cat.modelos)
        .filter((x) => x && x.nome && idsAparelhos.has(String(x.aparelhoId)))
        .map((x) => ({ id: x.id ?? uid(), nome: String(x.nome), aparelhoId: x.aparelhoId }))
    : [];
  v.ordens = arr(d.ordens)
    .filter((o) => o && o.numero != null)
    .map(migrarOS)
    .map((o) => ({ ...o, id: o.id ?? uid(), abertaEm: o.abertaEm || iso() }));
  v.catalogo.tecnicos = arr(cat.tecnicos).filter((x) => x && x.nome).map((x) => ({ id: x.id ?? uid(), nome: String(x.nome) }));
  v.vendas = sanitizarVendas(d.vendas, new Set(v.clientes.map((c) => c.id)));
  v.anotacoes = arr(d.anotacoes)
    .filter((a) => a && typeof a.texto === "string")
    .map((a) => ({
      id: Number.isFinite(+a.id) ? +a.id : uid(),
      texto: a.texto,
      criadaEm: String(a.criadaEm || iso()),
      // hora da última edição e a OS da observação (botão "📝 Observação"); ausentes nas anotações livres
      ...(a.editadaEm ? { editadaEm: String(a.editadaEm) } : {}),
      ...(a.osId != null ? { osId: a.osId } : {}),
    }));
  const c = d.config || {};
  let l = arr(c.lembretes).filter((h) => /^\d{2}:\d{2}$/.test(h)).slice(0, 2);
  if (!l.length) l = ["12:00"];
  v.config = {
    // o próximo número nunca pode ser menor que o das OS/vendas que já existem
    proximoNumero: Math.max(1, Math.floor(+c.proximoNumero || 1), ...v.ordens.map((o) => o.numero + 1)),
    proximoVenda: Math.max(1, Math.floor(+c.proximoVenda || 1), ...v.vendas.map((x) => x.numero + 1)),
    nomeLoja: String(c.nomeLoja ?? ""),
    cnpj: fmtCnpj(c.cnpj),
    logo: logoValida(c.logo), // imagem da loja nos comprovantes ("" = sem logo)
    condicoesEntrada: typeof c.condicoesEntrada === "string" ? c.condicoesEntrada.slice(0, 4000) : "",
    lembretes: l,
    ultimoBackupEm: c.ultimoBackupEm || null,
    dispensados: arr(c.dispensados),
    modeloAviso: typeof c.modeloAviso === "string" && c.modeloAviso.trim() ? c.modeloAviso : MODELO_AVISO,
  };
  return v;
}

// ---------- armazenamento no navegador (localStorage) ----------

// Lê os dados salvos. Devolve { db, aviso } onde aviso é null ou { texto, erro }.
export function carregar(storage = globalThis.localStorage) {
  let bruto = null;
  try {
    bruto = storage.getItem(KEY);
    if (bruto) return { db: normalizar(JSON.parse(bruto)), aviso: null };
    // primeira abertura: traz o estoque do sistema anterior, se existir neste navegador
    const antigo = storage.getItem(KEY_ANTIGA);
    if (antigo) {
      const db = normalizar({ estoque: JSON.parse(antigo) });
      try {
        storage.setItem(KEY, JSON.stringify(db));
      } catch (_) {
        /* sem espaço: segue sem salvar */
      }
      return { db, aviso: { texto: `Estoque do sistema anterior carregado (${db.estoque.length} insumos). Exporte um backup.`, erro: false } };
    }
    return { db: vazio(), aviso: null };
  } catch (e) {
    // dados corrompidos: guarda uma cópia para não perder nada e começa vazio
    try {
      if (bruto) storage.setItem(KEY + "_corrompido", bruto);
    } catch (_) {
      /* ignora */
    }
    return { db: vazio(), aviso: { texto: `Os dados salvos não puderam ser lidos. Uma cópia foi guardada em "${KEY}_corrompido".`, erro: true } };
  }
}

// Grava no navegador. Devolve true se deu certo.
export function salvarLocal(db, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(db));
    return true;
  } catch (e) {
    return false;
  }
}
