import { useState } from "react";
import Dialog from "./Dialog.jsx";
import SeletorPeriodo from "./SeletorPeriodo.jsx";
import { useApp } from "../AppContext.jsx";
import { calcIntervalo, intervaloPor } from "../lib/regras.js";
import { dataInput, fmtData, hojeLocal } from "../lib/utils.js";

// Janela "Histórico de movimentações": entradas e saídas de insumos em um período.
export default function HistoricoPeriodo({ aberto, onFechar }) {
  return (
    <Dialog aberto={aberto} onFechar={onFechar} className="largo">
      <Corpo onFechar={onFechar} />
    </Dialog>
  );
}

function Corpo({ onFechar }) {
  const { db } = useApp();
  const [modo, setModo] = useState("dia");
  const [refData, setRefData] = useState(hojeLocal);
  const [de, setDe] = useState(() => { const h = hojeLocal(); return dataInput(new Date(h.getFullYear(), h.getMonth(), h.getDate() - 6)); });
  const [ate, setAte] = useState(() => dataInput(hojeLocal()));

  const iv = intervaloPor(modo, refData, de, ate);
  const r = iv.erro ? null : calcIntervalo(db.estoque, iv.ini.getTime(), iv.fim.getTime());
  const traco = <span className="mudo">—</span>;

  return (
    <div className="dlg-corpo">
      <h3>Histórico de movimentações</h3>
      <div style={{ marginTop: 10 }}>
        <SeletorPeriodo classe="seg" rotuloCustom="Período" modo={modo} setModo={setModo} refData={refData} setRefData={setRefData} de={de} setDe={setDe} ate={ate} setAte={setAte} />
      </div>
      <div className="mudo" style={{ marginTop: 8 }}>{iv.erro || iv.rot}</div>
      <div className="tots" style={{ marginTop: 8 }}>
        <div className="tot s"><b>{r ? r.nSaida : 0}</b>produto(s) com saída</div>
        <div className="tot e"><b>{r ? r.nEntrada : 0}</b>produto(s) com entrada</div>
      </div>
      <table>
        <thead><tr><th>Insumo</th><th className="num">Saídas</th><th className="num">Entradas</th></tr></thead>
        <tbody>
          {r && (r.linhas.length ? r.linhas.map((l) => (
            <tr key={l.nome}>
              <td>{l.nome}</td>
              <td className="num">{l.s ? <span className="saida-n">{l.s}</span> : traco}</td>
              <td className="num">{l.e ? <span className="entrada-n">{l.e}</span> : traco}</td>
            </tr>
          )) : <tr><td colSpan={3} className="mudo">Nenhuma movimentação neste período.</td></tr>)}
        </tbody>
      </table>
      <div className="subtitulo">Movimentações (mais recentes primeiro)</div>
      <table className="mov-tab">
        <thead><tr><th>Quando</th><th>Insumo</th><th>Tipo</th><th className="num">Qtd</th><th>Motivo</th></tr></thead>
        <tbody>
          {r && (r.movs.length ? r.movs.map((m, i) => (
            <tr key={i}>
              <td className="nw">{fmtData(new Date(m.t).toISOString())}</td>
              <td>{m.nome}</td>
              <td><span className={m.tipo === "saida" ? "saida-n" : "entrada-n"}>{m.tipo === "saida" ? "Saída" : "Entrada"}</span></td>
              <td className="num">{m.q}</td>
              <td>{m.motivo || traco}</td>
            </tr>
          )) : <tr><td colSpan={5} className="mudo">Sem movimentações.</td></tr>)}
        </tbody>
      </table>
      <p className="nota">
        Dia, semana (segunda a domingo) e mês seguem o calendário, no horário do seu aparelho. Quantidades em unidades. O estoque inicial informado no cadastro não conta como
        entrada. Saídas e estornos de OS entram aqui, com o número da OS no motivo.
      </p>
      <div className="rodape"><button type="button" onClick={onFechar}>Fechar</button></div>
    </div>
  );
}
