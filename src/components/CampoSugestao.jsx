import { useId, useRef, useState } from "react";
import { norm } from "../lib/utils.js";
import { usePiscaAuto, useSuspensa } from "./animacao.jsx";

// Campo de texto com lista de sugestões própria (no lugar do <datalist> do navegador, que não dá para estilizar).
// - Ao clicar no campo, abre a lista com todas as opções; ao digitar, filtra pelo que foi digitado.
// - Setas ↑/↓ andam pela lista, Enter escolhe, Esc fecha. Clicar numa opção escolhe.
// - O texto continua livre: dá para digitar algo que não está na lista.
// - A lista abre e fecha com animação (e abre para cima se não couber embaixo).
// - Se o valor mudar sem a pessoa digitar (ex.: escolheu o aparelho e a marca veio junto), o campo pisca em azul.
// Props: rotulo, value, onChange(texto), opcoes (lista de textos), placeholder, id (opcional).
export default function CampoSugestao({ rotulo, value, onChange, opcoes, placeholder, id }) {
  const idAuto = useId();
  const idCampo = id || `cs${idAuto}`;
  const idLista = `${idCampo}-lista`;
  const caixa = useRef(null);
  const s = useSuspensa(caixa);
  const aberta = s.aberta;
  const pisca = usePiscaAuto(value ?? "");
  // texto usado para filtrar: só vale depois que a pessoa digita (ao abrir, mostra tudo)
  const [filtro, setFiltro] = useState("");
  const [ativa, setAtiva] = useState(-1); // opção destacada pelo teclado
  const lista = useRef(null);

  const q = norm(filtro);
  const visiveis = q ? opcoes.filter((o) => norm(o).includes(q)) : opcoes;
  const mostrar = aberta && visiveis.length > 0;
  // continua na tela um instante depois de fechar, para a animação de saída
  const montada = s.montada && visiveis.length > 0;

  function abrir() {
    setFiltro("");
    setAtiva(-1);
    s.abrir();
  }
  function escolher(o) {
    pisca.digitou(o); // foi a pessoa que escolheu: este campo não pisca
    onChange(o);
    s.fechar();
  }
  // mantém a opção destacada visível quando a lista rola
  function destacar(n) {
    setAtiva(n);
    requestAnimationFrame(() => lista.current?.children[n]?.scrollIntoView({ block: "nearest" }));
  }
  function teclas(ev) {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      if (!aberta) return abrir();
      const n = visiveis.length;
      if (!n) return;
      destacar(ev.key === "ArrowDown" ? (ativa + 1) % n : (ativa - 1 + n) % n);
    } else if (ev.key === "Enter" && mostrar && ativa >= 0) {
      ev.preventDefault(); // não envia formulário nem clica em outro botão
      escolher(visiveis[ativa]);
    } else if (ev.key === "Escape" && aberta) {
      ev.stopPropagation();
      s.fechar();
    }
  }

  return (
    <div className="cs">
      <label htmlFor={idCampo}>{rotulo}</label>
      <div className="cs-caixa" ref={caixa}>
        <input
          id={idCampo}
          ref={pisca.ref}
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={idLista}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={placeholder}
          value={value ?? ""}
          onFocus={abrir}
          onClick={() => !aberta && abrir()}
          onBlur={s.fechar}
          onKeyDown={teclas}
          onChange={(ev) => {
            pisca.digitou(ev.target.value);
            onChange(ev.target.value);
            setFiltro(ev.target.value);
            setAtiva(-1);
            if (!aberta) s.abrir();
          }}
        />
        {/* setinha decorativa: gira quando a lista abre */}
        <span className={`cs-seta ${mostrar ? "aberta" : ""}`} aria-hidden="true">▾</span>
        {montada && (
          <ul className={`cs-lista ${s.fechando ? "fechando" : ""} ${s.acima ? "acima" : ""}`} id={idLista} role="listbox" ref={lista}>
            {visiveis.map((o, k) => (
              <li
                key={o}
                role="option"
                aria-selected={norm(o) === norm(value)}
                className={`cs-op ${k === ativa ? "ativa" : ""} ${norm(o) === norm(value) ? "escolhida" : ""}`}
                // mousedown + preventDefault: escolhe antes de o campo perder o foco (que fecharia a lista)
                onMouseDown={(ev) => { ev.preventDefault(); escolher(o); }}
                onMouseEnter={() => setAtiva(k)}
              >
                {o}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
