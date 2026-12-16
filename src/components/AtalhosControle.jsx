import { useEffect, useState } from "react";
import { DEFEITOS_CONTROLE, DIAGNOSTICOS_CONTROLE } from "../data/frasesControle.js";
import { alternarItem, contarMarcados, escolherModelo } from "../lib/atalhos.js";

// true quando a tela tem 900 px ou mais (mesmo ponto de corte do menu lateral)
function useTelaGrande() {
  const consulta = "(min-width: 900px)";
  const [grande, setGrande] = useState(() => typeof matchMedia === "function" && matchMedia(consulta).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const m = matchMedia(consulta);
    const f = () => setGrande(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return grande;
}

// Painel de atalhos da OS de Controle. Cada clique já atualiza os campos de texto do equipamento (via setEq).
// Telas grandes: lista de caixas agrupada em 2 colunas. Telas pequenas: botões (chips) que ligam/desligam.
export default function AtalhosControle({ e, i, setEq, travado }) {
  const grande = useTelaGrande();
  const [aviso, setAviso] = useState("");
  const at = e.atalhos;

  const aplicar = (r) => {
    if (Object.keys(r.patch).length) setEq(i, r.patch);
    setAviso(r.aviso);
  };
  const alternar = (id) => aplicar(alternarItem(e, id));
  const modelo = (id, m) => aplicar(escolherModelo(e, id, m));

  const secao = (titulo, grupos, dica) => (
    // recolhidas por padrão: a pessoa abre só a que precisa
    <details className="at-secao">
      <summary>
        {titulo} <span className="mudo">{contarMarcados(at, grupos) ? `· ${contarMarcados(at, grupos)} marcado(s)` : ""}</span>
        <span className="nota" style={{ display: "block", margin: 0 }}>{dica}</span>
      </summary>
      <div className={grande ? "at-colunas" : ""}>
        {grupos.map((g) => (
          <div key={g.grupo} className="at-grupo">
            <div className="at-grupo-t">{g.grupo}</div>
            <div className={grande ? "at-lista" : "at-chips"}>{g.itens.map((it) => (grande ? linha(it) : chip(it)))}</div>
          </div>
        ))}
      </div>
    </details>
  );

  const seletorModelo = (it, marcado) =>
    it.modelos && marcado ? (
      <span className="at-modelos">
        {it.modelos.map((m) => (
          <button key={m} type="button" disabled={travado} className={at.modelos[it.id] === m ? "ativo" : ""} aria-pressed={at.modelos[it.id] === m} onClick={() => modelo(it.id, m)}>{m}</button>
        ))}
      </span>
    ) : null;

  const linha = (it) => {
    const marcado = at.marcados.includes(it.id);
    return (
      <div key={it.id} className="at-linha">
        <label className="at-check">
          <input type="checkbox" checked={marcado} disabled={travado} onChange={() => alternar(it.id)} /> {it.rotulo}
        </label>
        {seletorModelo(it, marcado)}
      </div>
    );
  };

  const chip = (it) => {
    const marcado = at.marcados.includes(it.id);
    return (
      <span key={it.id} className="at-chip-grupo">
        <button type="button" disabled={travado} className={`at-chip${marcado ? " ativo" : ""}`} aria-pressed={marcado} onClick={() => alternar(it.id)}>{it.rotulo}</button>
        {seletorModelo(it, marcado)}
      </span>
    );
  };

  return (
    // o painel entra deslizando ao clicar em "Usar atalhos de Controle"
    <div className="at-painel an-entra">
      {secao("Defeitos", DEFEITOS_CONTROLE, "preenche \"O que o cliente disse\"")}
      {secao("Diagnósticos", DIAGNOSTICOS_CONTROLE, "preenche \"Problema constatado\"")}
      {aviso && <div className="erro at-aviso" role="status">{aviso}</div>}
    </div>
  );
}
