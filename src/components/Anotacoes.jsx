import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import { uid, iso, same } from "../lib/utils.js";
import { acharCliente, corDe } from "../lib/regras.js";
import { editarAnotacao, listaAnotacoes, removerAnotacao } from "../lib/anotacoes.js";
import { classeItem, useComSaida } from "./animacao.jsx";
import ResumoOS from "./ResumoOS.jsx";

// filtros da lista: [id, texto do botão, chave da contagem]
const FILTROS = [
  ["todas", "Todas", "todas"],
  ["os", "Das OS", "os"],
  ["livres", "Livres", "livres"],
];

const dataHora = (s) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

// Aba "Anotações": anotações livres (texto com data) e as observações das OS, enviadas pelo
// botão "📝 Observação" dos cards da lista de OS. Tocar no card de uma observação abre a OS.
export default function Anotacoes({ onAbrirOS }) {
  const { db, update, msg, confirmar } = useApp();
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState("todas");
  // anotação em edição: { id, texto } (null = nenhuma)
  const [edicao, setEdicao] = useState(null);
  const { lista, contagem } = listaAnotacoes(db, filtro);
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

  function salvarEdicao() {
    if (!edicao.texto.trim()) return msg("A anotação não pode ficar vazia. Para apagar, use Remover.");
    update((d) => editarAnotacao(d, edicao.id, edicao.texto));
    setEdicao(null);
    msg("Anotação atualizada.");
  }

  async function excluir(a, o) {
    const r = await confirmar(
      o
        ? { titulo: `Remover a observação da OS ${o.numero}?`, ok: "Remover", perigo: true, texto: "A OS continua como está; só a observação sai." }
        : { titulo: "Excluir anotação?", ok: "Excluir", perigo: true, texto: "" }
    );
    if (!r.ok) return;
    if (edicao && same(edicao.id, a.id)) setEdicao(null);
    update((d) => removerAnotacao(d, a.id));
  }

  // texto da anotação ou, em edição, o campo para editar (entra com animação)
  function corpo(a, rotulo) {
    if (!edicao || !same(edicao.id, a.id)) return <p className="na-texto">{a.texto}</p>;
    return (
      <div className="an-entra" onClick={(ev) => ev.stopPropagation()} onKeyDown={(ev) => ev.stopPropagation()}>
        <label htmlFor={`naEd${a.id}`}>{rotulo}</label>
        <textarea id={`naEd${a.id}`} rows={4} maxLength={2000} autoFocus value={edicao.texto} onChange={(ev) => setEdicao({ ...edicao, texto: ev.target.value })} />
      </div>
    );
  }

  // botões do rodapé; os cliques não sobem para o card (senão abririam a OS)
  function acoes(a, o) {
    const parar = (ev) => ev.stopPropagation();
    const editando = edicao && same(edicao.id, a.id);
    return (
      <div className="na-acoes" onClick={parar} onKeyDown={parar}>
        {o && !editando && <span className="na-dica">Toque no card para abrir e editar a OS</span>}
        {editando ? (
          <>
            <button type="button" className="pequeno" onClick={() => setEdicao(null)}>Cancelar</button>
            <button type="button" className="pequeno primario" onClick={salvarEdicao}>Salvar</button>
          </>
        ) : (
          <>
            <button type="button" className="pequeno" onClick={() => setEdicao({ id: a.id, texto: a.texto })}>{o ? "Editar observação" : "Editar"}</button>
            <button type="button" className="pequeno perigo" onClick={() => excluir(a, o)}>{o ? "Remover" : "Excluir"}</button>
          </>
        )}
      </div>
    );
  }

  const quando = (a) => `${dataHora(a.criadaEm)}${a.editadaEm ? ` · editada ${dataHora(a.editadaEm)}` : ""}`;

  function cartao(a, saindo, k) {
    const o = a.osId != null ? db.ordens.find((x) => same(x.id, a.osId)) : null;
    // anotação livre (ou observação de uma OS que foi excluída)
    if (!o)
      return (
        <div className={`card ${classeItem(saindo, k)}`} key={a.id}>
          <div className="mudo">{quando(a)}</div>
          {corpo(a, "Anotação")}
          {acoes(a, null)}
        </div>
      );
    const c = acharCliente(db, o.clienteId);
    const editando = edicao && same(edicao.id, a.id);
    // enquanto edita a observação, tocar no card não abre a OS
    const abrir = () => !editando && onAbrirOS(o.id);
    return (
      <div
        className={`card na-os ${editando ? "na-editando" : ""} ${classeItem(saindo, k)}`}
        key={a.id}
        role="button"
        tabIndex={0}
        title={editando ? undefined : "Abrir a OS"}
        onClick={abrir}
        onKeyDown={(ev) => { if (ev.target === ev.currentTarget && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); abrir(); } }}
      >
        <div className="na-cab">
          <strong>OS {o.numero}</strong>
          {/* um selo de status por equipamento, com a cor do status (a mesma da lista de OS) */}
          {o.equipamentos.map((e) => <span key={e.eid} className={`na-st c-${corDe(o, e)}`}>{o.finalizada ? `Finalizada · ${e.status}` : e.status}</span>)}
          <span className="mudo">{c ? c.nome : "(cliente removido)"}</span>
        </div>
        <div className="mudo na-quando">Observação de {quando(a)}</div>
        {corpo(a, "Observação")}
        {o.equipamentos.map((e) => <ResumoOS key={e.eid} o={o} e={e} />)}
        {acoes(a, o)}
      </div>
    );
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
      <div className="na-filtro" role="group" aria-label="Mostrar anotações">
        {FILTROS.map(([id, rot, k]) => (
          <button type="button" key={id} className={filtro === id ? "na-on" : ""} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
            {rot} ({contagem[k]})
          </button>
        ))}
      </div>
      {notas.length ? (
        notas.map(({ item: a, saindo }, k) => cartao(a, saindo, k))
      ) : (
        <div className="card mudo an-entra">
          {filtro === "os" ? "Nenhuma observação de OS. Use o botão “📝 Observação” nos cards das OS em aberto." : filtro === "livres" ? "Nenhuma anotação livre." : "Nenhuma anotação ainda."}
        </div>
      )}
    </section>
  );
}
