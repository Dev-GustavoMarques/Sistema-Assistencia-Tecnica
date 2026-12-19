// Funções do formulário da OS: criar equipamento em branco, converter para/do formato da tela e calcular o total.

import { STATUS } from "../constants.js";
import { uid, maskMoeda, parseMoeda, same } from "./utils.js";
import { totalProdutos } from "./regras.js";
import { atalhosVazio, copiarAtalhos } from "./atalhos.js";

// Equipamento em branco (formato do formulário: valores em texto)
export const novoEquip = () => ({
  aberto: true,
  eid: uid(),
  equipamento: "",
  marca: "",
  aparelho: "",
  modelo: "",
  serie: "",
  cor: "",
  modeloPlaca: "",
  tecnicoId: "",
  relato: "",
  problema: "",
  servico: "",
  valorTxt: "",
  descontoTxt: "",
  pago: false,
  garantiaDias: 90,
  pagamento: "",
  insumos: [],
  produtos: [],
  status: STATUS[0],
});

// Equipamento em branco já ajustado ao tipo escolhido (Controle e Console também ganham os atalhos;
// Notebook, Desktop e Geral não têm atalhos)
export function equipDoTipo(tipo) {
  const e = novoEquip();
  if (NOME_POR_TIPO[tipo]) e.equipamento = NOME_POR_TIPO[tipo];
  if (tipo === "controle" || tipo === "console") e.atalhos = atalhosVazio(tipo);
  return e;
}

// Equipamento salvo -> formato do formulário
export const paraForm = (e) => ({
  ...e,
  tecnicoId: e.tecnicoId ?? "",
  valorTxt: e.valor != null ? maskMoeda(String(e.valor)) : "",
  descontoTxt: e.desconto ? maskMoeda(String(e.desconto)) : "",
  pago: !!e.pago,
  garantiaDias: e.garantiaDias === undefined ? 90 : e.garantiaDias,
  insumos: e.insumos.map((x) => ({ ...x })),
  produtos: (e.produtos || []).map((x) => ({ ...x })),
  ...(e.atalhos ? { atalhos: copiarAtalhos(e.atalhos) } : {}),
});

// Nome do equipamento que já vem preenchido em cada tipo de OS nova ("geral" não preenche nada)
const NOME_POR_TIPO = { controle: "Controle", console: "Console", notebook: "Notebook", desktop: "Desktop" };

// Estado inicial do formulário. o = OS existente (ou null para nova); idx = equipamento a deixar aberto;
// tipo = tipo escolhido na tela "Nova OS" (só vale para OS nova)
export function formDeOS(o, idx, tipo) {
  return {
    id: o ? o.id : null,
    clienteId: o ? o.clienteId : null,
    acessorios: o?.acessorios ?? "",
    equips: o ? o.equipamentos.map((e, k) => ({ ...paraForm(e), aberto: o.equipamentos.length === 1 || k === idx })) : [equipDoTipo(tipo)],
    fin: !!(o && o.finalizada),
  };
}

// Total da OS enquanto o usuário digita (só aparece com mais de um equipamento)
export function totalDoFormulario(equips) {
  const vs = equips
    .map((e) => {
      const tp = totalProdutos(e);
      if (e.valorTxt.trim() === "") return tp || null;
      const v = parseMoeda(e.valorTxt),
        d = e.descontoTxt.trim() === "" ? 0 : parseMoeda(e.descontoTxt);
      return Number.isNaN(v) || Number.isNaN(d) ? null : Math.max(0, v - d) + tp;
    })
    .filter((v) => v != null);
  return equips.length > 1 && vs.length ? vs.reduce((a, b) => a + b, 0) : null;
}

// Equipamento já gravado (versão salva) de uma OS
export const equipSalvo = (os, eid) => os?.equipamentos.find((x) => same(x.eid, eid));
