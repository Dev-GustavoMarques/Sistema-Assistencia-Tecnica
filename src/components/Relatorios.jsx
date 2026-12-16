import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import SeletorPeriodo from "./SeletorPeriodo.jsx";
import ImpressaoRelatorioOS from "./impressao/ImpressaoRelatorioOS.jsx";
import { acharCliente, calcRel, descEq, garantiaInfo, intervaloPor, valorFinal } from "../lib/regras.js";
import { dataInput, fmtData, hojeLocal, moeda } from "../lib/utils.js";

const rotEq = (o, i) => `OS ${o.numero}${o.equipamentos.length > 1 ? ` equipamento ${i + 1}` : ""}`;

// Aba "Relatórios": OS que entraram e equipamentos que saíram em um período, com valores.
export default function Relatorios() {
  const { db, msg, imprimir } = useApp();
  const [modo, setModo] = useState("dia");
  const [refData, setRefData] = useState(hojeLocal);
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");

  const iv = intervaloPor(modo, refData, de, ate);
  const r = iv.erro ? null : calcRel(db, iv.ini.getTime(), iv.fim.getTime());

  function pdf() {
    if (!r) return msg(iv.erro, true);
    const i = iv.ini, z = (n) => String(n).padStart(2, "0");
    imprimir(`relatorio-os_${i.getFullYear()}-${z(i.getMonth() + 1)}-${z(i.getDate())}`, <ImpressaoRelatorioOS db={db} rot={iv.rot} r={r} />);
  }

  const nEq = r ? r.nEqEnt : 0;
  return (
    <section id="vRel">
      <div className="card">
        <SeletorPeriodo modo={modo} setModo={setModo} refData={refData} setRefData={setRefData} de={de} setDe={setDe} ate={ate} setAte={setAte} />
        <div className="mudo" style={{ marginTop: 8 }}>{iv.erro || iv.rot}</div>
        <div className="tiles">
          <div className="tile t-e"><b>{r ? r.entradas.length : 0}</b><span>OS que entraram · {nEq} equipamento{nEq === 1 ? "" : "s"}</span></div>
          <div className="tile t-s"><b>{r ? r.saidas.length : 0}</b><span>equipamento{r && r.saidas.length === 1 ? "" : "s"} que saíram · {r ? r.nOsSai : 0} OS</span></div>
          <div className="tile t-v"><b>{moeda(r ? r.total : 0)}</b><span>valor dos serviços retirados</span></div>
        </div>
        <div className="mudo" style={{ fontSize: 14 }}>
          {r && r.pag.size ? <>Por pagamento: {[...r.pag.entries()].map(([k, c], idx) => <span key={k}>{idx ? " · " : ""}{k} <strong>{moeda(c.v)}</strong> ({c.n})</span>)}</> : null}
        </div>
        <div className="rodape" style={{ marginTop: 8 }}><button type="button" onClick={pdf}>PDF do relatório</button></div>
      </div>
      <div className="card">
        <h3>Entraram no período</h3>
        {r && r.entradas.length ? r.entradas.map((o) => {
          const c = acharCliente(db, o.clienteId);
          return (
            <div className="rel-item" key={o.id}>
              <div className="l1"><span className="mudo">{fmtData(o.abertaEm)}</span><strong>OS {o.numero}</strong><span>{c ? c.nome : "(cliente removido)"}</span></div>
              <div className="mudo">{o.equipamentos.map((e) => descEq(e) + (e.pagamento ? ` (${e.pagamento})` : "")).join(" + ")}</div>
            </div>
          );
        }) : <div className="mudo">Nenhuma OS entrou neste período.</div>}
      </div>
      <div className="card">
        <h3>Saíram no período</h3>
        {r && r.saidas.length ? r.saidas.map(({ o, e, i, t }) => {
          const c = acharCliente(db, o.clienteId);
          return (
            <div className="rel-item" key={o.id + "-" + e.eid}>
              <div className="l1">
                <span className="mudo">{fmtData(new Date(t).toISOString())}</span><strong>{rotEq(o, i)}</strong><span>{c ? c.nome : "(cliente removido)"}</span>
                <span className="val">{moeda(valorFinal(e))}</span>
              </div>
              <div className="mudo">
                {descEq(e)} · {e.status} · Pagamento: {e.pagamento || "—"}
                {e.status === "Consertado e retirado" ? (e.pago ? " · pago" : <> · <strong>pendente</strong></>) : ""}
                {garantiaInfo(o, e)}
              </div>
            </div>
          );
        }) : <div className="mudo">Nenhum equipamento saiu neste período.</div>}
        <p className="nota">
          “Saiu” = equipamento que passou para um status “… e retirado” ou “Descartado” dentro do período. O valor é o do serviço do equipamento, somado na data da retirada. É faturamento bruto: o sistema não
          guarda o custo dos insumos, então não é lucro.
        </p>
      </div>
    </section>
  );
}
