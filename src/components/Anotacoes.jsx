import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import { uid, iso } from "../lib/utils.js";
import { classeItem, useComSaida } from "./animacao.jsx";

// Aba "Anotações": texto livre com data.
export default function Anotacoes() {
  const { db, update, msg, confirmar } = useApp();
  const [texto, setTexto] = useState("");
  const lista = [...db.anotacoes].sort((a, b) => String(b.criadaEm).localeCompare(String(a.criadaEm)));
  // anotação nova entra deslizando; a excluída encolhe e some
  const notas = useComSaida(lista, (a) => a.id);

  function salvar() {
    const t = texto.trim();
    if (!t) return msg("Escreva algo antes de salvar.");
    update((d) => {
      d.anotacoes.push({ id: uid(), texto: t, criadaEm: iso() });
    });
    setTexto("");
    msg("Anotação salva.");
  }

  async function excluir(id) {
    const r = await confirmar({ titulo: "Excluir anotação?", ok: "Excluir", perigo: true, texto: "" });
    if (!r.ok) return;
    update((d) => {
      d.anotacoes = d.anotacoes.filter((a) => String(a.id) !== String(id));
    });
  }

  return (
    <section id="vAnot">
      <div className="card">
        <label htmlFor="anotTexto">Nova anotação</label>
        <textarea id="anotTexto" rows={4} maxLength={2000} placeholder="Escreva aqui..." value={texto} onChange={(e) => setTexto(e.target.value)} />
        <div className="rodape">
          <button type="button" className="primario" onClick={salvar}>
            Salvar anotação
          </button>
        </div>
      </div>
      {notas.length ? (
        notas.map(({ item: a, saindo }, k) => (
          <div className={`card ${classeItem(saindo, k)}`} key={a.id}>
            <div className="mudo">{new Date(a.criadaEm).toLocaleString("pt-BR")}</div>
            <p style={{ whiteSpace: "pre-wrap" }}>{a.texto}</p>
            <div className="rodape">
              <button type="button" className="pequeno perigo" onClick={() => excluir(a.id)}>
                Excluir
              </button>
            </div>
          </div>
        ))
      ) : (
        <div className="card mudo an-entra">Nenhuma anotação ainda.</div>
      )}
    </section>
  );
}
