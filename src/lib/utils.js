// Funções pequenas e reutilizáveis (texto, datas, dinheiro, telefone).
// Nenhuma delas depende de React nem do banco de dados.

let uidN = 0;
// Gera um id numérico único (data em ms + contador)
export const uid = () => Date.now() * 1000 + (uidN++ % 1000);
export const iso = () => new Date().toISOString();

// Compara ids como texto (ids podem vir como número ou texto, do HTML ou de um arquivo importado)
export const same = (a, b) => String(a) === String(b);

// Texto sem acento e em minúsculas: usado em buscas e para detectar nomes repetidos
export const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export const digitos = (s) => String(s ?? "").replace(/\D/g, "");
export const dias = (n) => `${n} dia${n === 1 ? "" : "s"}`;
export const diasEntre = (a, b) => Math.max(0, Math.floor((b - a) / 864e5));
export const ptSort = (a, b) => String(a).localeCompare(String(b), "pt-BR");

export const fmtData = (i) => {
  const d = new Date(i);
  return isNaN(d) ? "—" : d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
};
export const dataBR = (d) => d.toLocaleDateString("pt-BR");
// Date -> "2026-12-08" (formato do <input type="date">)
export const dataInput = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// "2026-12-08" -> Date (no horário local) ou null
export const deInput = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
export const hojeLocal = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

// ---------- telefone ----------
export function fmtTel(s) {
  const d = digitos(s).slice(0, 11);
  if (d.length <= 2) return d ? "(" + d : "";
  const a = d.slice(0, 2),
    r = d.slice(2);
  if (d.length <= 6) return `(${a}) ${r}`;
  return d.length === 11 ? `(${a}) ${r.slice(0, 5)}-${r.slice(5)}` : `(${a}) ${r.slice(0, 4)}-${r.slice(4)}`;
}
export const telValido = (s) => [10, 11].includes(digitos(s).length);

// ---------- dinheiro (tudo é guardado em centavos) ----------
export const moeda = (c) => (c == null ? "—" : (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));

// "149,90" -> 14990 (centavos). Devolve NaN se o texto for inválido.
export function parseMoeda(t) {
  let s = String(t).replace(/[R$\s]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}

// Máscara "app de banco": cada dígito digitado entra pela direita (é sempre centavo)
export function maskMoeda(valor) {
  const d = String(valor ?? "")
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 9); // no máximo R$ 9.999.999,99
  if (!d) return "";
  const p = d.padStart(3, "0"),
    centavos = p.slice(-2),
    reaisBruto = p.slice(0, -2) || "0";
  const reais = reaisBruto.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${reais},${centavos}`;
}

// ---------- números inteiros ----------
export function inteiro(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}
// vazio -> 0; inteiro >= 0 -> número; qualquer outra coisa -> null (inválido)
export function lerInteiro(v) {
  if (String(v).trim() === "") return 0;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

// ---------- documentos impressos ----------

// "15094187000107" -> "15.094.187/0001-07" (aceita digitação parcial)
export function fmtCnpj(s) {
  const d = digitos(s).slice(0, 14);
  const p = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8), d.slice(8, 12), d.slice(12, 14)];
  let r = p[0];
  if (p[1]) r += "." + p[1];
  if (p[2]) r += "." + p[2];
  if (p[3]) r += "/" + p[3];
  if (p[4]) r += "-" + p[4];
  return r;
}
// número da OS com 6 dígitos, como nos comprovantes: 3913 -> "003913"
export const numOS = (n) => String(n).padStart(6, "0");
// "2026-12-10T11:24:00Z" -> "08:24" (horário do aparelho)
export const fmtHora = (i) => {
  const d = new Date(i);
  return isNaN(d) ? "—" : d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
};
export const fmtDia = (i) => {
  const d = new Date(i);
  return isNaN(d) ? "—" : dataBR(d);
};
