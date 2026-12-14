import { acharCliente, descEq, valorFinal } from "../../lib/regras.js";
import { fmtData, moeda } from "../../lib/utils.js";

// Folha impressa: relatório de OS (entraram e saíram em um período).
const rotEq = (o, i) => `OS ${o.numero}${o.equipamentos.length > 1 ? ` equipamento ${i + 1}` : ""}`;

export default function ImpressaoRelatorioOS({ db, rot, r }) {
  return (
    <>
      <h1>{db.config.nomeLoja || "Assistência técnica"}</h1>
      <p className="sub"><strong>RELATÓRIO DE ORDENS DE SERVIÇO</strong> · {rot}</p>
      <h2>Resumo</h2>
      <p>
        Entraram: {r.entradas.length} OS ({r.nEqEnt} equipamento{r.nEqEnt === 1 ? "" : "s"})<br />
        Saíram: {r.saidas.length} equipamento{r.saidas.length === 1 ? "" : "s"} ({r.nOsSai} OS)<br />
        Valor dos serviços retirados: <strong>{moeda(r.total)}</strong>
        {r.pag.size ? (
          <>
            <br />
            Por pagamento: {[...r.pag.entries()].map(([k, c]) => `${k} ${moeda(c.v)} (${c.n})`).join(" · ")}
          </>
        ) : null}
      </p>
      <h2>Entraram ({r.entradas.length} OS)</h2>
      {r.entradas.length ? (
        <table>
          <tbody>
            {r.entradas.map((o) => (
              <tr key={o.id}>
                <td>{fmtData(o.abertaEm)}</td><td>OS {o.numero}</td><td>{acharCliente(db, o.clienteId)?.nome}</td><td>{o.equipamentos.map((e) => descEq(e) + (e.pagamento ? ` (${e.pagamento})` : "")).join(" + ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p>Nenhuma.</p>}
      <h2>Saíram ({r.saidas.length})</h2>
      {r.saidas.length ? (
        <table>
          <tbody>
            {r.saidas.map(({ o, e, i, t }) => (
              <tr key={o.id + "-" + e.eid}>
                <td>{fmtData(new Date(t).toISOString())}</td><td>{rotEq(o, i)}</td><td>{acharCliente(db, o.clienteId)?.nome}</td>
                <td>{descEq(e)}</td><td>{e.status}</td><td>{e.pagamento || "—"}</td><td style={{ textAlign: "right" }}>{moeda(valorFinal(e))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p>Nenhuma.</p>}
    </>
  );
}
