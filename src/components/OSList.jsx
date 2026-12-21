import { Fragment, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { Recolhivel, classeItem, useComSaida } from "./animacao.jsx";
import { Select } from "./Campos.jsx";
import FiltroEquip from "./FiltroEquip.jsx";
import ObsOS from "./ObsOS.jsx";
import ResumoOS from "./ResumoOS.jsx";
import { KEY_RESUMO, STATUS } from "../constants.js";
import { notaDaOS } from "../lib/anotacoes.js";
import { acharCliente, corDe, descEq, diasStatus, diasTotais, equipamentosConhecidos, garantiaInfo, gruposDaLista, valorFinal } from "../lib/regras.js";
import { dias, moeda } from "../lib/utils.js";

// Lista de OS (abas "OS em aberto" e "OS finalizadas").
// Os filtros ficam no App (prop `filtros`) para não se perderem ao trocar de aba.
export default function OSList({ finalizadas, filtros, setFiltros, onAbrir }) {
  const { db } = useApp();
  const set = (p) => setFiltros((f) => ({ ...f, ...p }));
  const equips = equipamentosConhecidos(db);
  // se o filtro escolhido deixou de existir, volta para "todos"
  const equipEf = equips.some(([k]) => k === filtros.equip) ? filtros.equip : "";
  const grupos = gruposDaLista(db, { finalizadas, busca: filtros.busca, status: filtros.status, equip: equipEf, ordem: filtros.ordem, dir: filtros.dir });
  // cartões com animação: entram deslizando ao aparecer (busca, filtro) e encolhem ao sair
  const lista = useComSaida(grupos, (g) => g.o.id);
  // "Resumo": mostra aparelho, defeito, diagnóstico, acessórios e entrada em todos os cards.
  // A escolha fica no navegador (fora do backup), como o zoom da OS.
  const [resumo, setResumo] = useState(() => localStorage.getItem(KEY_RESUMO) === "1");
  function alternarResumo() {
    setResumo((r) => {
      localStorage.setItem(KEY_RESUMO, r ? "0" : "1");
      return !r;
    });
  }
  // OS cuja janela de observação está aberta (null = fechada)
  const [obsDe, setObsDe] = useState(null);

  // Rodapé com a observação: trecho da observação (se houver) e o botão "📝 Observação".
  // O botão só existe nas OS em aberto. Os eventos não sobem para o card, senão abririam a OS
  // (ou abririam/fechariam o grupo) junto com a janela de observação.
  function rodapeObs(o) {
    const nota = notaDaOS(db, o.id);
    if (o.finalizada) return null;
    const parar = (ev) => ev.stopPropagation();
    return (
      <div className="na-rodape">
        {nota && <div className="na-trecho" title={nota.texto}>📝 {nota.texto}</div>}
        <button
          type="button"
          className={`pequeno na-bt ${nota ? "na-tem" : ""}`}
          onClick={(ev) => { parar(ev); setObsDe(o.id); }}
          onKeyDown={parar}
        >
          📝 {nota ? "Ver observação" : "Observação"}
        </button>
      </div>
    );
  }

  function alternarGrupo(id) {
    setFiltros((f) => {
      const abertos = new Set(f.abertos);
      abertos.has(id) ? abertos.delete(id) : abertos.add(id);
      return { ...f, abertos };
    });
  }

  // Cartao e Grupo são chamados como funções (cartao(...)), não como <Componente />: por serem criados
  // dentro de OSList, como componente seriam recriados do zero a cada atualização, o que reiniciaria
  // as animações (o grupo não conseguiria recolher animando) e deixaria a lista mais pesada.
  function cartao({ o, e, i, noGrupo = false }) {
    const c = acharCliente(db, o.clienteId),
      cor = corDe(o, e),
      multi = o.equipamentos.length > 1;
    const linhaDias = o.finalizada
      ? `Finalizada · a OS durou ${dias(diasTotais(o))}${garantiaInfo(o, e)}`
      : `há ${dias(diasStatus(e))} neste status · OS com ${dias(diasTotais(o))}`;
    return (
      <div className={`os c-${cor} ${o.finalizada ? "fin" : ""}`} onClick={() => onAbrir(o.id, i)}>
        <div className="os-top">
          <strong>OS {o.numero}{multi ? ` equipamento ${i + 1}` : ""}</strong>
          <span className="chip">{e.status}</span>
          {/* só mostra o selo quando o cliente já pagou; o selo "Pendente" foi tirado a pedido */}
          {e.valor != null && e.pago && (
            <span className="chip" style={{ borderColor: "var(--verde)", color: "var(--verde)" }}>
              Pago
            </span>
          )}
          <span className="val">{moeda(valorFinal(e))}</span>
        </div>
        <div>{c ? c.nome : "(cliente removido)"} · <span className="mudo">{c ? c.telefone : ""}</span></div>
        {/* com o Resumo ligado, o aparelho sai daqui e aparece dentro do resumo (não repete) */}
        <Recolhivel aberto={!resumo}>
          <div className="mudo">{descEq(e)}</div>
        </Recolhivel>
        <div className="dias">{linhaDias}</div>
        <Recolhivel aberto={resumo} desmontar>
          <ResumoOS o={o} e={e} />
        </Recolhivel>
        {/* dentro de um grupo, a observação fica no cabeçalho do grupo (ela é da OS inteira) */}
        {!noGrupo && rodapeObs(o)}
      </div>
    );
  }

  function grupo({ o, itens }) {
    const c = acharCliente(db, o.clienteId),
      aberto = filtros.abertos.has(String(o.id)),
      cor = o.finalizada ? "cinza" : "nenhuma";
    const vs = o.equipamentos.filter((e) => e.valor != null),
      total = vs.length ? moeda(vs.reduce((a, e) => a + valorFinal(e), 0)) : "—";
    const cont = itens.length === o.equipamentos.length ? `${itens.length} equipamentos` : `${itens.length} de ${o.equipamentos.length} equipamentos`;
    const n = itens.length,
      v = (c2) => (c2 === "nenhuma" ? "var(--borda)" : `var(--${c2})`);
    // barra colorida à esquerda, com uma faixa para cada equipamento
    const barra = `linear-gradient(to bottom, ${itens.map(({ e }, k) => `${v(corDe(o, e))} ${((k * 100) / n).toFixed(3)}% ${(((k + 1) * 100) / n).toFixed(3)}%`).join(", ")})`;
    return (
      <>
        <div
          className={`os grupo-h c-${cor} ${o.finalizada ? "fin" : ""}`}
          style={{ "--barra": barra }}
          role="button"
          tabIndex={0}
          aria-expanded={aberto}
          onClick={() => alternarGrupo(String(o.id))}
          onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); alternarGrupo(String(o.id)); } }}
        >
          <div className="os-top">
            {/* setinha gira ao abrir (CSS .grupo-h[aria-expanded]) */}
            <span className="seta">▸</span>
            <strong>OS {o.numero}</strong>
            <span className="mudo">{cont}</span>
            <span className="pontos">{itens.map(({ e }) => <span key={e.eid} className={`ponto c-${corDe(o, e)}`} title={e.status} />)}</span>
            <span className="val">{total}</span>
          </div>
          <div>{c ? c.nome : "(cliente removido)"} · <span className="mudo">{c ? c.telefone : ""}</span></div>
          <div className="dias">{o.finalizada ? `Finalizada · a OS durou ${dias(diasTotais(o))}` : `OS com ${dias(diasTotais(o))}`}</div>
          {rodapeObs(o)}
        </div>
        {/* corpo do grupo: expande e recolhe animando; fechado, sai da tela (listas grandes ficam leves) */}
        <Recolhivel aberto={aberto} desmontar>
          <div className="grupo-corpo">{itens.map((it) => <Fragment key={it.e.eid}>{cartao({ o, e: it.e, i: it.i, noGrupo: true })}</Fragment>)}</div>
        </Recolhivel>
      </>
    );
  }

  return (
    <section id="vOS">
      <div className="card barra na-barra">
        <input type="search" placeholder="Buscar por cliente, nº da OS, telefone ou nº de série…" value={filtros.busca} onChange={(e) => set({ busca: e.target.value })} />
        <Select value={filtros.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">Todos os status</option>
          {STATUS.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <FiltroEquip opcoes={equips} value={equipEf} onChange={(v) => set({ equip: v })} />
        <Select value={filtros.ordem} onChange={(e) => set({ ordem: e.target.value })}>
          <option value="numero">Ordenar: nº da OS</option>
          <option value="aberta">Ordenar: data de abertura</option>
          <option value="mudanca">Ordenar: última mudança de status</option>
          <option value="cliente">Ordenar: cliente</option>
        </Select>
        <button type="button" title="Alternar crescente/decrescente" onClick={() => set({ dir: filtros.dir === "desc" ? "asc" : "desc" })}>
          {filtros.dir === "desc" ? "↓ Decrescente" : "↑ Crescente"}
        </button>
        <button type="button" className={`na-modo ${resumo ? "na-on" : ""}`} aria-pressed={resumo} title="Mostra aparelho, defeito, diagnóstico, acessórios e entrada em todos os cards" onClick={alternarResumo}>
          ▤ {resumo ? "Resumo ligado" : "Resumo"}
        </button>
      </div>
      <div>
        {lista.length ? (
          lista.map(({ item: g, saindo }, k) => (
            <div key={g.o.id} className={classeItem(saindo, k)}>
              {g.o.equipamentos.length > 1 ? grupo(g) : cartao({ o: g.o, e: g.itens[0].e, i: g.itens[0].i })}
            </div>
          ))
        ) : (
          <div className="card mudo an-entra">{db.ordens.length ? "Nenhuma OS corresponde à busca ou aos filtros." : "Nenhuma OS ainda. Use “+ Nova OS”, ou carregue os dados de exemplo na aba Backup."}</div>
        )}
      </div>
      <ObsOS osId={obsDe} onFechar={() => setObsDe(null)} />
    </section>
  );
}
