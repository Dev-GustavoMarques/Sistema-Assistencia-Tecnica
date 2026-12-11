import { useState } from "react";
import Dialog from "./Dialog.jsx";
import { Select } from "./Campos.jsx";
import { GARANTIA_OPCOES } from "../constants.js";
import { descEq } from "../lib/regras.js";

// Janela que aparece antes do PDF de saída: escolhe os dias de garantia de cada equipamento consertado.
// Começa com o prazo já gravado no equipamento (padrão: 90 dias). Ao confirmar, o prazo escolhido é gravado
// no equipamento (para o sistema e o papel dizerem a mesma coisa) e o PDF é gerado.
//   os: a OS            eids: ids dos equipamentos consertados que entram no PDF
//   onConfirmar(mapa): recebe { [eid]: dias | null }       onFechar: cancelar
export default function GarantiaPDF({ aberto, os, eids, onConfirmar, onFechar }) {
  return (
    <Dialog aberto={aberto} onFechar={onFechar} className="dlg-estreito">
      {aberto && os ? <Corpo os={os} eids={eids} onConfirmar={onConfirmar} onFechar={onFechar} /> : null}
    </Dialog>
  );
}

function Corpo({ os, eids, onConfirmar, onFechar }) {
  const itens = os.equipamentos.filter((e) => eids.includes(e.eid));
  // valor de cada select como texto ("" = sem garantia)
  const [sel, setSel] = useState(() => Object.fromEntries(itens.map((e) => [e.eid, e.garantiaDias == null ? "" : String(e.garantiaDias)])));

  function confirmar() {
    onConfirmar(Object.fromEntries(itens.map((e) => [e.eid, sel[e.eid] === "" ? null : +sel[e.eid]])));
  }

  return (
    <div className="dlg">
      <h3>Garantia do PDF de saída</h3>
      <p className="mudo" style={{ fontSize: 13 }}>Escolha os dias de garantia. O prazo fica gravado no equipamento.</p>
      {itens.map((e) => (
        <div key={e.eid}>
          <label htmlFor={`gar-${e.eid}`}>{descEq(e) || "Equipamento"}</label>
          <Select id={`gar-${e.eid}`} value={sel[e.eid]} onChange={(ev) => setSel((s) => ({ ...s, [e.eid]: ev.target.value }))}>
            {GARANTIA_OPCOES.map((d) => <option key={d} value={d}>{d} dias{d === 90 ? " (padrão)" : ""}</option>)}
            <option value="">Sem garantia</option>
          </Select>
        </div>
      ))}
      <div className="rodape">
        <button type="button" onClick={onFechar}>Cancelar</button>
        <button type="button" className="primario" onClick={confirmar} autoFocus>Gerar PDF</button>
      </div>
    </div>
  );
}
