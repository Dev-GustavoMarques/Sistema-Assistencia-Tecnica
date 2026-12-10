import { acharCliente, descEq, nomeIns, valorFinal } from "../../lib/regras.js";
import { fmtData, iso, moeda, same } from "../../lib/utils.js";

// Folha impressa da OS. tipo: "entrada" (recibo de recebimento) ou "saida" (recibo de retirada).
// idx: número do equipamento (para imprimir só um) ou undefined (todos).
export default function ImpressaoOS({ db, o, tipo, idx }) {
  const c = acharCliente(db, o.clienteId),
    ent = tipo === "entrada",
    multi = o.equipamentos.length > 1;
  const lista = idx == null ? o.equipamentos : [o.equipamentos[idx]];
  const nomeTec = (e) => db.catalogo.tecnicos.find((x) => same(x.id, e.tecnicoId))?.nome;
  const tecs = [...new Set(lista.map(nomeTec).filter(Boolean))];
  const total = lista.reduce((a, e) => a + (valorFinal(e) || 0), 0);
  const plural = lista.length > 1;

  const Cab = ({ e }) => (
    <>
      <h2>Equipamento{multi ? " " + (o.equipamentos.indexOf(e) + 1) : ""}: {descEq(e)}</h2>
      <p>
        {e.serie ? <>Nº de série: {e.serie}<br /></> : null}
        {e.cor ? <>Cor: {e.cor}<br /></> : null}
        {e.modeloPlaca ? <>Modelo da placa: {e.modeloPlaca}<br /></> : null}
        {e.enderecoBluetooth ? <>Endereço Bluetooth: {e.enderecoBluetooth}<br /></> : null}
        Técnico: {nomeTec(e) || "—"}
        {ent ? null : <><br />Situação: {e.status}</>}
      </p>
    </>
  );

  const Assinaturas = () => (
    <table style={{ marginTop: 46 }}>
      <tbody>
        <tr>
          <td style={{ border: 0, width: "50%", textAlign: "center" }}><div style={{ borderTop: "1px solid #000", paddingTop: 4 }}>Cliente</div></td>
          <td style={{ border: 0, textAlign: "center" }}><div style={{ borderTop: "1px solid #000", paddingTop: 4 }}>Técnico{tecs.length === 1 ? ": " + tecs[0] : ""}</div></td>
        </tr>
      </tbody>
    </table>
  );

  return (
    <>
      <h1>{db.config.nomeLoja || "Assistência técnica"}</h1>
      <p className="sub">
        <strong>{ent ? "ORDEM DE SERVIÇO — ENTRADA" : "ORDEM DE SERVIÇO — SAÍDA"}</strong> · nº {o.numero}
        {idx != null && multi ? ` · equipamento ${idx + 1} de ${o.equipamentos.length}` : ""}
      </p>
      <p className="sub">Aberta em {fmtData(o.abertaEm)}{ent ? "" : " · Retirada em " + fmtData(o.finalizadaEm || iso())}</p>
      <h2>Cliente</h2>
      <p>{c?.nome} · {c?.telefone}</p>
      <h2>Acessórios {ent ? "deixados" : "devolvidos"}</h2>
      <p>{o.acessorios || "Nenhum"}</p>

      {lista.map((e) =>
        ent ? (
          <div key={e.eid}>
            <Cab e={e} />
            <p><strong>Relato do cliente:</strong> {e.relato || "—"}</p>
          </div>
        ) : (
          <div key={e.eid}>
            <Cab e={e} />
            <p><strong>Problema constatado:</strong> {e.problema || "—"}</p>
            <p><strong>Serviço realizado:</strong> {e.servico || "—"}</p>
            {e.insumos.length ? <p><strong>Insumos usados:</strong> {e.insumos.map((i) => nomeIns(db, i) + " ×" + i.quantidade).join(", ")}</p> : null}
            <p>
              {e.desconto ? <>Valor do serviço: {moeda(e.valor)} · Desconto: -{moeda(e.desconto)}<br /></> : null}
              <strong>Valor{e.desconto ? " final" : ""}:</strong> {moeda(valorFinal(e))} · Pagamento: {e.pagamento || "—"}
              {e.status === "Consertado e retirado" ? (e.pago ? " · Pago" : " · Pendente") : ""}
            </p>
          </div>
        ),
      )}

      {!ent && lista.length > 1 ? <><h2>Total</h2><p><strong>{moeda(total)}</strong></p></> : null}
      <p className="sub" style={{ marginTop: 14 }}>
        {ent ? `Declaro que entreguei ${plural ? "os equipamentos" : "o equipamento"} e os acessórios acima nas condições descritas.` : `Declaro que retirei ${plural ? "os equipamentos" : "o equipamento"} e os acessórios acima.`}
      </p>
      <Assinaturas />
    </>
  );
}
