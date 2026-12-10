// Exportar e importar backup (arquivo JSON).

import { KEY } from "../constants.js";
import { iso } from "./utils.js";
import { normalizar, sanitizarEstoque } from "./model.js";

const z = (n) => String(n).padStart(2, "0");
export const stamp = (d) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}`;

// Monta o objeto que vai para o arquivo. Precisa conter TODAS as chaves do banco.
export const dadosDoBackup = (db) => ({
  versao: 2,
  exportadoEm: iso(),
  estoque: db.estoque,
  produtos: db.produtos,
  clientes: db.clientes,
  catalogo: db.catalogo,
  ordens: db.ordens,
  vendas: db.vendas,
  anotacoes: db.anotacoes,
  config: db.config,
});

// Faz o navegador baixar o arquivo .json
export function baixarBackup(db) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(new Blob([JSON.stringify(dadosDoBackup(db), null, 2)], { type: "application/json" }));
  a.href = url;
  a.download = `estoque_os_${stamp(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// Lê o texto de um arquivo e devolve { novo, antigo, ignorados } ou lança Error se for inválido.
// antigo = true quando é o formato antigo (lista só de insumos).
export function lerBackup(texto, dbAtual) {
  const j = JSON.parse(texto);
  if (!Array.isArray(j) && !(j && typeof j === "object" && ["estoque", "clientes", "ordens", "catalogo"].some((k) => k in j)))
    throw new Error("não parece um backup deste sistema");
  const antigo = Array.isArray(j);
  const novo = antigo ? normalizar({ ...dbAtual, estoque: j }) : normalizar(j);
  const ignorados = sanitizarEstoque(antigo ? j : j.estoque).ignorados;
  return { novo, antigo, ignorados };
}

// Guarda uma cópia do estado atual antes de importar (para poder voltar atrás manualmente)
export function guardarCopiaAntesDeImportar(db) {
  try {
    localStorage.setItem(KEY + "_antes_da_importacao", JSON.stringify(db));
  } catch (e) {
    /* sem espaço: segue sem a cópia */
  }
}
