import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import Dialog from "./Dialog.jsx";
import { acharCliente, equipResumo } from "../lib/regras.js";
import { notaDaOS, salvarObsOS } from "../lib/anotacoes.js";
import { same } from "../lib/utils.js";

// Janela do botão "📝 Observação" dos cards de OS em aberto.
// Escreve (ou edita) a observação da OS, que vai para a aba Anotações. A observação fica fora do
// papel: não sai na impressão da OS. `osId` null = janela fechada.
export default function ObsOS({ osId, onFechar }) {
  return (
    <Dialog aberto={osId != null} onFechar={onFechar} className="na-dlg">
      {/* o conteúdo só existe com a janela aberta, então o texto reinicia a cada abertura */}
      {osId != null && <Conteudo osId={osId} onFechar={onFechar} />}
    </Dialog>
  );
}

function Conteudo({ osId, onFechar }) {
  const { db, update, msg } = useApp();
  const o = db.ordens.find((x) => same(x.id, osId));
  const atual = notaDaOS(db, osId);
  const [texto, setTexto] = useState(atual ? atual.texto : "");
  if (!o) return <div className="dlg"><p className="mudo">Esta OS não existe mais.</p></div>;
  const c = acharCliente(db, o.clienteId);

  function salvar() {
    if (!texto.trim()) return msg("Escreva a observação antes de enviar.");
    update((d) => salvarObsOS(d, o.id, texto));
    msg(atual ? "Observação atualizada." : "Observação enviada para Anotações.");
    onFechar();
  }

  // .dlg dá a margem interna padrão das janelas
  return (
    <div className="dlg">
      <h3>Observação · OS {o.numero}</h3>
      <div className="mudo na-sub">{c ? c.nome : "(cliente removido)"} · {equipResumo(o)}</div>
      <label htmlFor="naTexto">Observação (vai para a aba Anotações)</label>
      <textarea id="naTexto" rows={5} maxLength={2000} autoFocus placeholder="Ex.: cliente pediu para ligar antes de trocar a peça…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="mudo na-dica">Fica fora do papel: não sai na impressão da OS.</div>
      <div className="rodape">
        <button type="button" onClick={onFechar}>Cancelar</button>
        <button type="button" className="primario" onClick={salvar}>{atual ? "Salvar observação" : "Enviar para Anotações"}</button>
      </div>
    </div>
  );
}
