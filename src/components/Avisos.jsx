import { Select } from "./Campos.jsx";
import { useEffect, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { acharCliente, descEq, equipamentosConhecidos, linkWhatsApp, listaAvisos, textoAviso } from "../lib/regras.js";
import FiltroEquip from "./FiltroEquip.jsx";
import { classeItem, useComSaida } from "./animacao.jsx";
import { dias as diasTxt, iso } from "../lib/utils.js";

// Aba "Avisos WhatsApp": lista OS paradas há 30+ dias. O sistema NÃO envia nada sozinho:
// "Abrir no WhatsApp" abre a conversa do cliente com a mensagem já escrita (a pessoa confere e envia);
// "Copiar mensagem" fica de reserva (ex.: telefone sem DDD). Depois, "Marquei como avisado".
export default function Avisos() {
  const { db, update, getDb, msg } = useApp();
  const [modelo, setModelo] = useState(db.config.modeloAviso);
  // se o modelo mudar por fora (importação, outra aba), atualiza o campo
  useEffect(() => setModelo(db.config.modeloAviso), [db.config.modeloAviso]);

  // filtros da lista: ordem e equipamento (ficam só enquanto a aba está aberta)
  const [ordem, setOrdem] = useState("parada");
  const [equip, setEquip] = useState("");
  // OS elegíveis (sem filtro): as opções de equipamento saem só delas, para nenhum filtro dar lista vazia
  const { todas } = listaAvisos(db);
  const equips = equipamentosConhecidos(db, todas);
  // se o equipamento escolhido saiu da lista (ex.: a OS foi avisada), volta para "todos"
  const equipEf = equips.some(([k]) => k === equip) ? equip : "";
  const filtrada = listaAvisos(db, { ordem, equip: equipEf }).lista;
  // cards com animação: "Marquei como avisado" faz o card deslizar e encolher; trocar o filtro anima entrada e saída
  const cards = useComSaida(filtrada, (x) => x.o.id);

  function salvarModelo() {
    const v = modelo.trim();
    if (!v) return msg("A mensagem não pode ficar vazia.", true);
    update((d) => {
      d.config.modeloAviso = v;
    });
    msg("Mensagem salva.");
  }

  async function copiar(o, a) {
    const t = textoAviso(getDb(), o, a.eq, a.dias);
    try {
      await navigator.clipboard.writeText(t);
    } catch {
      // plano B para navegadores que bloqueiam a área de transferência
      const ta = document.createElement("textarea");
      ta.value = t;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    msg(`Mensagem da OS nº ${o.numero} copiada. Cole no WhatsApp e envie.`);
  }

  // Abre a conversa do cliente no WhatsApp (aplicativo ou WhatsApp Web) com a mensagem pronta.
  // Abre em outra aba para o sistema continuar aberto aqui.
  function abrirWhatsApp(o, a, link) {
    window.open(link, "_blank", "noopener,noreferrer");
    msg(`WhatsApp aberto com a mensagem da OS nº ${o.numero}. Depois de enviar, clique em "Marquei como avisado".`);
  }

  function marcarAvisado(o) {
    update((d) => {
      d.ordens.find((x) => String(x.id) === String(o.id)).avisadoEm = iso();
    });
    msg(`OS nº ${o.numero} marcada como avisada. Ela sai da lista por 30 dias.`);
  }

  return (
    <section id="vAvi">
      <div className="card">
        <label htmlFor="aviModelo">Mensagem padrão (use {"{cliente}, {aparelho}, {numero}, {dias}"})</label>
        <textarea id="aviModelo" rows={4} maxLength={800} value={modelo} onChange={(e) => setModelo(e.target.value)} />
        <div className="rodape">
          <button type="button" className="pequeno" onClick={salvarModelo}>
            Salvar mensagem
          </button>
        </div>
      </div>
      <p className="mudo">
        Clique em "Abrir no WhatsApp": a conversa do cliente abre com a mensagem pronta, é só conferir e enviar. Depois clique em
        "Marquei como avisado": a OS sai da lista por 30 dias.
      </p>
      {todas.length > 0 && (
        <div className="card barra">
          <Select value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar avisos">
            <option value="parada">Ordenar: parada há mais tempo</option>
            <option value="antigas">Ordenar: OS mais antigas</option>
            <option value="novas">Ordenar: OS mais novas</option>
          </Select>
          <FiltroEquip opcoes={equips} value={equipEf} onChange={setEquip} aria-label="Filtrar por equipamento" />
          <span className="mudo">{filtrada.length} de {todas.length} OS</span>
        </div>
      )}
      {cards.length ? (
        cards.map(({ item: { o, a }, saindo }, i) => {
          const c = acharCliente(db, o.clienteId);
          // link pronto do WhatsApp; null quando o telefone não serve (vazio ou sem DDD)
          const link = c ? linkWhatsApp(c.telefone, textoAviso(db, o, a.eq, a.dias)) : null;
          return (
            <div className={`card ${classeItem(saindo, i)}`} key={o.id}>
              <strong>OS nº {o.numero}</strong> · {c ? c.nome : "(cliente removido)"}
              <div>
                Telefone: <strong>{c && c.telefone ? c.telefone : "não cadastrado"}</strong>
              </div>
              <div className="mudo">
                {descEq(a.eq)} · parado há {diasTxt(a.dias)}
              </div>
              <div className="rodape">
                <button type="button" className="pequeno" onClick={() => copiar(o, a)}>
                  Copiar mensagem
                </button>
                <button
                  type="button"
                  className="pequeno"
                  disabled={!link}
                  title={link ? "Abre a conversa do cliente com a mensagem já escrita" : "Telefone vazio ou sem DDD: use Copiar mensagem"}
                  onClick={() => abrirWhatsApp(o, a, link)}
                >
                  Abrir no WhatsApp
                </button>
                <button type="button" className="primario pequeno" onClick={() => marcarAvisado(o)}>
                  Marquei como avisado
                </button>
              </div>
            </div>
          );
        })
      ) : (
        <div className="card mudo an-entra">{todas.length ? "Nenhuma OS deste equipamento nos avisos." : "Nenhuma OS parada há 30 dias ou mais."}</div>
      )}
    </section>
  );
}
