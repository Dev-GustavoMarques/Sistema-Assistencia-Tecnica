import { useEffect, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { DURACAO_SAIDA } from "./animacao.jsx";

// Aviso amarelo no topo lembrando de exportar o backup nos horários configurados.
const chaveSlot = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;
// horários de hoje (ex.: "12:00" -> Date de hoje às 12:00)
function slotsHoje(lembretes) {
  const h = new Date();
  return lembretes
    .map((t) => {
      const [H, M] = t.split(":").map(Number);
      return new Date(h.getFullYear(), h.getMonth(), h.getDate(), H, M);
    })
    .sort((a, b) => a - b);
}
const z = (n) => String(n).padStart(2, "0");

export default function LembreteBackup() {
  const { db, update, exportar } = useApp();
  const [agora, setAgora] = useState(() => new Date());
  const [saindo, setSaindo] = useState(false); // true durante a animação de saída ao dispensar
  // reavalia a cada 20 segundos (o horário pode passar com o sistema aberto)
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  const c = db.config,
    ub = c.ultimoBackupEm ? new Date(c.ultimoBackupEm) : null;
  // horários que já passaram, sem backup depois deles e que não foram dispensados
  const vencidos = slotsHoje(c.lembretes).filter((s) => s <= agora && (!ub || ub < s) && !c.dispensados.includes(chaveSlot(s)));
  const ultimo = vencidos.at(-1);
  if (!ultimo) return null;

  // primeiro anima a saída do aviso; depois grava a dispensa (o que tira o aviso da tela)
  function dispensar() {
    setSaindo(true);
    setTimeout(() => {
      gravarDispensa();
      setSaindo(false);
    }, DURACAO_SAIDA);
  }
  function gravarDispensa() {
    const hoje = `${agora.getFullYear()}-${agora.getMonth() + 1}-${agora.getDate()} `;
    update((d) => {
      slotsHoje(d.config.lembretes)
        .filter((s) => s <= new Date())
        .forEach((s) => d.config.dispensados.push(chaveSlot(s)));
      d.config.dispensados = d.config.dispensados.filter((k) => k.startsWith(hoje));
    });
  }

  return (
    <div id="lembrete" className={`lembrete ${saindo ? "an-sai" : "an-entra"}`}>
      <span>
        Hora do backup ({z(ultimo.getHours())}:{z(ultimo.getMinutes())}). Exporte agora para não perder clientes e OS.
      </span>
      <button type="button" className="primario" onClick={exportar}>
        Exportar agora
      </button>
      <button type="button" onClick={dispensar}>
        Dispensar
      </button>
    </div>
  );
}
