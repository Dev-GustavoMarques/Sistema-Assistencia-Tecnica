import { dataInput, deInput } from "../lib/utils.js";
import { moverRef } from "../lib/regras.js";

// Botões Dia / Semana / Mês / Personalizado + navegação por setas.
// Usado no histórico do estoque e nos relatórios de OS.
export default function SeletorPeriodo({ modo, setModo, refData, setRefData, de, setDe, ate, setAte, rotuloCustom = "Personalizado", classe = "modos" }) {
  const modos = [["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"], ["custom", rotuloCustom]];
  return (
    <>
      <div className={classe} style={classe === "modos" ? { marginBottom: 8 } : undefined}>
        {modos.map(([k, t]) => (
          <button key={k} type="button" className={modo === k ? "ativo" : ""} onClick={() => setModo(k)}>
            {t}
          </button>
        ))}
      </div>
      {modo !== "custom" ? (
        <div className="navper">
          <button type="button" aria-label="Anterior" onClick={() => setRefData(moverRef(modo, refData, -1))}>‹</button>
          <input
            type="date"
            aria-label="Data de referência"
            value={dataInput(refData)}
            onChange={(e) => {
              const d = deInput(e.target.value);
              if (d) setRefData(d);
            }}
          />
          <button type="button" aria-label="Próximo" onClick={() => setRefData(moverRef(modo, refData, 1))}>›</button>
        </div>
      ) : (
        <div className={classe === "seg" ? "custom" : "grid2"}>
          <div>
            <label>De</label>
            <input type="date" value={de} onChange={(e) => setDe(e.target.value)} />
          </div>
          <div>
            <label>Até</label>
            <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
          </div>
        </div>
      )}
    </>
  );
}
