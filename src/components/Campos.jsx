import { Children, Fragment, isValidElement, useId, useRef, useState } from "react";
import { useSuspensa } from "./animacao.jsx";
import { maskMoeda, lerInteiro } from "../lib/utils.js";

// Lista de seleção estilizada e animada, no lugar do <select> do navegador (que não dá para estilizar).
// Mesmo jeito de usar do <select>: <Select value onChange> com <option> e <optgroup> dentro.
// onChange recebe { target: { value } }, então o código que lia ev.target.value continua igual.
// Teclado: setas abrem e andam, Enter/Espaço escolhem, Esc fecha, letra pula para a opção que começa com ela.
// Valor vazio ("") aparece em cinza, como placeholder. Dentro de <fieldset disabled> o botão fica travado.
export function Select({ value, onChange, className = "", children, id, style, ...resto }) {
  const v = value == null ? "" : String(value);
  const opcoes = lerOpcoes(children);
  const escolhida = opcoes.find((o) => !o.grupo && o.value === v) || opcoes.find((o) => !o.grupo);
  const caixa = useRef(null);
  const lista = useRef(null);
  const s = useSuspensa(caixa);
  const [ativa, setAtiva] = useState(-1);
  const idAuto = useId();
  const idLista = `ls${idAuto}`;
  const escolhiveis = opcoes.map((o, k) => (o.grupo || o.disabled ? -1 : k)).filter((k) => k >= 0);

  function abrir() {
    s.abrir();
    destacar(opcoes.indexOf(escolhida));
  }
  function destacar(k) {
    setAtiva(k);
    requestAnimationFrame(() => lista.current?.querySelector(`[data-k="${k}"]`)?.scrollIntoView({ block: "nearest" }));
  }
  function escolher(o) {
    s.fechar();
    if (o.value !== v) onChange?.({ target: { value: o.value } });
  }
  function andar(passo) {
    const pos = escolhiveis.indexOf(ativa);
    const n = escolhiveis.length;
    if (n) destacar(escolhiveis[pos < 0 ? 0 : (pos + passo + n) % n]);
  }
  function teclas(ev) {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      return s.aberta ? andar(ev.key === "ArrowDown" ? 1 : -1) : abrir();
    }
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (!s.aberta) return abrir();
      if (ativa >= 0) escolher(opcoes[ativa]);
      return;
    }
    if (ev.key === "Escape" && s.aberta) {
      ev.stopPropagation();
      return s.fechar();
    }
    if (ev.key === "Tab") return s.fechar();
    // letra: vai para a próxima opção que começa com ela
    if (ev.key.length === 1 && /\S/.test(ev.key)) {
      const l = ev.key.toLowerCase();
      const k = escolhiveis.find((k) => k > ativa && opcoes[k].label.toLowerCase().startsWith(l)) ?? escolhiveis.find((k) => opcoes[k].label.toLowerCase().startsWith(l));
      if (k != null) {
        if (!s.aberta) s.abrir();
        destacar(k);
      }
    }
  }

  return (
    <div className="ls" ref={caixa} style={style}>
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={s.aberta}
        aria-controls={idLista}
        className={`ls-botao ${v === "" ? "vazio" : ""} ${className}`}
        onClick={() => (s.aberta ? s.fechar() : abrir())}
        onKeyDown={teclas}
        onBlur={s.fechar}
        {...resto}
      >
        <span className="ls-texto">{escolhida ? escolhida.label : ""}</span>
        <span className="ls-seta" aria-hidden="true">▾</span>
      </button>
      {s.montada && (
        <ul className={`cs-lista ${s.fechando ? "fechando" : ""} ${s.acima ? "acima" : ""}`} id={idLista} role="listbox" ref={lista}
          // dentro de um <label>, o clique na opção "clicaria" o botão de novo e reabriria a lista
          onClick={(ev) => ev.preventDefault()}>
          {opcoes.map((o, k) =>
            o.grupo ? (
              <li key={`g${k}`} className="cs-grupo" role="presentation">{o.label}</li>
            ) : (
              <li
                key={`o${k}`}
                data-k={k}
                role="option"
                aria-selected={o === escolhida}
                aria-disabled={o.disabled || undefined}
                className={`cs-op ${k === ativa ? "ativa" : ""} ${o === escolhida ? "escolhida" : ""} ${o.disabled ? "desativada" : ""}`}
                // mousedown + preventDefault: escolhe antes de o botão perder o foco (que fecharia a lista)
                onMouseDown={(ev) => { ev.preventDefault(); if (!o.disabled) escolher(o); }}
                onMouseEnter={() => !o.disabled && setAtiva(k)}
              >
                {o.label}
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

// Texto puro de um conteúdo React (ex.: {nome} · {preço}) para mostrar e comparar
function textoDe(n) {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(textoDe).join("");
  return isValidElement(n) ? textoDe(n.props.children) : "";
}

// Transforma os <option>/<optgroup> filhos numa lista simples:
// { value, label, disabled } para opções e { grupo: true, label } para títulos de grupo.
function lerOpcoes(children, saida = []) {
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    if (c.type === "option") {
      const label = textoDe(c.props.children);
      saida.push({ value: String(c.props.value ?? label), label, disabled: !!c.props.disabled });
    } else if (c.type === "optgroup") {
      saida.push({ grupo: true, label: c.props.label });
      lerOpcoes(c.props.children, saida);
    } else if (c.type === Fragment) lerOpcoes(c.props.children, saida);
  });
  return saida;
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

// Switch liga/desliga (no lugar da caixinha de marcar). Por baixo é um <input type="checkbox" role="switch">,
// então funciona pelo teclado (Tab + Espaço), trava junto com o <fieldset disabled> e o leitor de tela anuncia
// "ligado/desligado". A bolinha desliza com animação (classes tg- em estilo.css).
//  checked/onChange - como no checkbox (onChange recebe true/false)
//  disabled         - apagado e sem clique; `dica` explica por quê (ex.: "só com Consertado...")
export function Interruptor({ checked, onChange, disabled, dica, children, className = "" }) {
  return (
    <label className={`tg ${checked ? "ligado" : ""} ${disabled ? "desativado" : ""} ${className}`}>
      <input type="checkbox" role="switch" checked={!!checked} disabled={disabled} onChange={(ev) => onChange(ev.target.checked)} />
      <span className="tg-trilho" aria-hidden="true" />
      <span className="tg-texto">
        {children}
        {dica && <small>{dica}</small>}
      </span>
    </label>
  );
}
