import { useRef } from "react";
import { useApp } from "../AppContext.jsx";
import { fmtData } from "../lib/utils.js";
import { lerBackup, guardarCopiaAntesDeImportar } from "../lib/backup.js";
import { dadosExemplo } from "../lib/exemplo.js";

// Aba "Backup": exportar/importar JSON, lembretes e dados de exemplo.
export default function Backup({ onTrocarAba }) {
  const { db, update, getDb, substituir, msg, confirmar, exportar } = useApp();
  const arquivo = useRef(null);
  const l = db.config.lembretes;

  function importar(ev) {
    const f = ev.target.files[0];
    if (!f) return;
    const input = ev.target;
    const rd = new FileReader();
    rd.onload = async () => {
      try {
        const atual = getDb();
        const { novo, antigo, ignorados } = lerBackup(rd.result, atual);
        const r = await confirmar({
          titulo: "Importar este arquivo?",
          ok: "Importar",
          perigo: true,
          texto: (
            <>
              <p>{antigo ? <>Formato antigo: substitui <strong>só o estoque</strong>; clientes e OS ficam como estão.</> : <>Substitui <strong>tudo</strong>.</>}</p>
              {ignorados ? <p className="mudo">{ignorados} insumo(s) inválido(s) ou com nome repetido serão ignorados.</p> : null}
              <p className="mudo">
                Arquivo: {novo.estoque.length} insumos · {novo.clientes.length} clientes · {novo.ordens.length} OS
                <br />
                Agora: {atual.estoque.length} insumos · {atual.clientes.length} clientes · {atual.ordens.length} OS
              </p>
            </>
          ),
        });
        if (!r.ok) return;
        guardarCopiaAntesDeImportar(atual);
        substituir(novo);
        msg("Importado.");
      } catch (e) {
        msg("Arquivo inválido: " + e.message, true);
      } finally {
        input.value = "";
      }
    };
    rd.readAsText(f);
  }

  // salva os horários dos lembretes (sempre 1 ou 2)
  function salvarLembretes(a, b, usar2) {
    if (!a) return msg("O 1º lembrete precisa ter um horário.", true);
    update((d) => {
      d.config.lembretes = usar2 && b ? [a, b] : [a];
      d.config.dispensados = [];
    });
    msg("Lembretes atualizados.");
  }

  async function exemplo() {
    const r = await confirmar({ titulo: "Carregar dados de exemplo?", ok: "Carregar", perigo: true, texto: <p>Substitui tudo que está no sistema agora.</p> });
    if (!r.ok) return;
    substituir(dadosExemplo());
    onTrocarAba("abertas");
    msg("Dados de exemplo carregados.");
  }

  return (
    <section id="vBkp">
      <div className="card">
        <h3>Backup</h3>
        <div className="linha">
          <button type="button" className="primario" onClick={exportar}>Exportar JSON</button>
          <button type="button" onClick={() => arquivo.current.click()}>Importar JSON</button>
          <input ref={arquivo} type="file" accept=".json,application/json" hidden onChange={importar} />
        </div>
        <p className="nota">{db.config.ultimoBackupEm ? `Último backup: ${fmtData(db.config.ultimoBackupEm)}` : "Nenhum backup exportado ainda."}</p>
        <p className="nota">
          Um JSON só, com estoque (e histórico), produtos, clientes, catálogo, técnicos, OS, vendas, anotações e configuração. A importação substitui tudo e guarda uma cópia do
          estado anterior. Também aceita o JSON do sistema de estoque antigo (só substitui o estoque).
        </p>
      </div>
      <div className="card">
        <h3>Lembretes de backup</h3>
        <div className="grid3">
          <div>
            <label htmlFor="lemb1">Lembrete 1</label>
            <input id="lemb1" type="time" value={l[0]} onChange={(e) => salvarLembretes(e.target.value, l[1], l.length > 1)} />
          </div>
          <div>
            <label htmlFor="lemb2">Lembrete 2</label>
            <input id="lemb2" type="time" value={l[1] || "17:00"} disabled={l.length < 2} onChange={(e) => salvarLembretes(l[0], e.target.value, true)} />
          </div>
          <div>
            <label>&nbsp;</label>
            <label className="linha" style={{ margin: 0 }}>
              <input type="checkbox" checked={l.length > 1} onChange={(e) => salvarLembretes(l[0], l[1] || "17:00", e.target.checked)} style={{ width: "auto", minHeight: 0 }} /> Usar o 2º lembrete
            </label>
          </div>
        </div>
        <p className="nota">
          Um ou dois por dia, nunca zero. O aviso aparece com o sistema aberto; se o horário passou com ele fechado, aparece ao abrir (desde que não haja backup depois do horário).
        </p>
      </div>
      <details className="card">
        <summary>Dados de exemplo (para testar)</summary>
        <p className="nota">Apaga TUDO que está no sistema e coloca clientes, catálogo, estoque e 5 OS de exemplo. Exporte um backup antes se houver dados reais.</p>
        <button type="button" className="perigo" style={{ marginTop: 8 }} onClick={exemplo}>Apagar tudo e carregar exemplo</button>
      </details>
    </section>
  );
}
