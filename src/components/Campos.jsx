import { useState } from "react";
import { maskMoeda, lerInteiro } from "../lib/utils.js";

// <select> que fica acinzentado enquanto o valor está vazio (opção "placeholder" selecionada)
export function Select({ value, className = "", children, ...resto }) {
  const v = value ?? "";
  return (
    <select value={v} className={(v === "" ? "vazio-sel " : "") + className} {...resto}>
      {children}
    </select>
  );
}

// Campo de dinheiro com máscara "app de banco": o usuário digita só números e ele formata (1 -> 0,01)
export function CampoMoeda({ value, onChange, ...resto }) {
  return <input inputMode="numeric" placeholder="0,00" value={value} onChange={(e) => onChange(maskMoeda(e.target.value))} {...resto} />;
}

// Campo de quantidade inteira que só confirma o valor ao sair do campo (ou Enter).
// Se o valor for inválido, volta ao anterior e chama onErro.
export function CampoQtd({ valor, onConfirmar, onErro, style }) {
  const [txt, setTxt] = useState(null); // null = mostrando o valor vindo de fora
  function confirmar() {
    if (txt === null) return;
    const q = lerInteiro(txt);
    setTxt(null);
    if (q === null || q <= 0) return onErro?.("Quantidade inválida: use um número inteiro maior que zero.");
    onConfirmar(q);
  }
  return (
    <input
      type="number"
      min="1"
      style={style}
      value={txt ?? valor}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={confirmar}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  );
}
