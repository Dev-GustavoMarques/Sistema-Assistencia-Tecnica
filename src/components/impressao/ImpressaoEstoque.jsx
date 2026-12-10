import { calcPeriodo } from "../../lib/regras.js";
import { norm, ptSort } from "../../lib/utils.js";

// Folha impressa: relatório de estoque de insumos (itens a repor, movimento de 7 e 30 dias, estoque completo).
function Secao({ estoque, dias, rotulo }) {
  const r = calcPeriodo(estoque, dias),
    d = (t) => new Date(t).toLocaleDateString("pt-BR");
  return (
    <>
      <h2>Saídas e entradas — {rotulo}</h2>
      <p className="sub" style={{ margin: "0 0 6px" }}>{d(r.corte)} a {d(r.fim)}</p>
      <p className="totais"><strong className="s">{r.nSaida}</strong> produto(s) com saída · <strong className="e">{r.nEntrada}</strong> produto(s) com entrada</p>
      {r.linhas.length ? (
        <table>
          <thead><tr><th>Insumo</th><th className="num">Saídas</th><th className="num">Entradas</th></tr></thead>
          <tbody>
            {r.linhas.map((l) => (
              <tr key={l.nome}>
                <td>{l.nome}</td>
                <td className="num">{l.s ? <strong className="s">{l.s}</strong> : "—"}</td>
                <td className="num">{l.e ? <strong className="e">{l.e}</strong> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="vazio">Nenhuma movimentação neste período.</p>
      )}
    </>
  );
}

export default function ImpressaoEstoque({ db, agora }) {
  const itens = db.estoque;
  const ord = [...itens].sort(
    (a, b) => (norm(a.categoria) ? 0 : 1) - (norm(b.categoria) ? 0 : 1) || ptSort(a.categoria, b.categoria) || ptSort(a.subcategoria || "", b.subcategoria || "") || ptSort(a.nome, b.nome),
  );
  const repor = ord.filter((i) => i.quantidade < i.minimo),
    unidades = itens.reduce((t, i) => t + i.quantidade, 0);
  return (
    <>
      <h1>Relatório de estoque de insumos</h1>
      <p className="sub">
        {db.config.nomeLoja ? db.config.nomeLoja + " · " : ""}Gerado em {agora.toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" })}
      </p>
      <p className="totais"><strong>{itens.length}</strong> insumo(s) · <strong>{unidades}</strong> unidade(s) em estoque · <strong>{repor.length}</strong> abaixo do mínimo</p>
      <h2>Itens a repor</h2>
      {repor.length ? (
        <table>
          <thead><tr><th>Insumo</th><th>Categoria</th><th>Subcategoria</th><th className="num">Qtd</th><th className="num">Mín</th><th className="num">Faltam</th></tr></thead>
          <tbody>
            {repor.map((i) => (
              <tr key={i.id} className="baixo">
                <td>{i.nome}</td><td>{i.categoria || "—"}</td><td>{i.subcategoria || "—"}</td>
                <td className="num">{i.quantidade}</td><td className="num">{i.minimo}</td><td className="num">{i.minimo - i.quantidade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="vazio">Nenhum insumo abaixo do mínimo.</p>
      )}
      <Secao estoque={itens} dias={7} rotulo="últimos 7 dias" />
      <Secao estoque={itens} dias={30} rotulo="últimos 30 dias" />
      <h2>Estoque completo</h2>
      <table>
        <thead><tr><th>Insumo</th><th>Categoria</th><th>Subcategoria</th><th className="num">Qtd</th><th className="num">Mín</th><th>Situação</th></tr></thead>
        <tbody>
          {ord.map((i) => (
            <tr key={i.id} className={i.quantidade < i.minimo ? "baixo" : ""}>
              <td>{i.nome}</td><td>{i.categoria || "—"}</td><td>{i.subcategoria || "—"}</td>
              <td className="num">{i.quantidade}</td><td className="num">{i.minimo}</td>
              <td>{i.quantidade < i.minimo ? "Abaixo do mínimo" : "OK"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
