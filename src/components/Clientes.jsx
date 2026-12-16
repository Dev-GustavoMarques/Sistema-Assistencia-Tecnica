import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import Dialog from "./Dialog.jsx";
import AvisoRepetido from "./AvisoRepetido.jsx";
import { classeItem, useComSaida } from "./animacao.jsx";
import { clientesRepetidos, corDe, descEq, osDoCliente, valorFinal } from "../lib/regras.js";
import { digitos, fmtTel, norm, same, telValido, uid, iso, ptSort, fmtData, moeda } from "../lib/utils.js";

// Aba "Clientes": lista com busca, janela de cadastro/edição e janela com as OS do cliente.
// `onAbrirOS(id)` abre a OS por cima (é a mesma janela de OS das outras abas, controlada pelo App).
export default function Clientes({ onAbrirOS }) {
  const { db, update, msg, confirmar } = useApp();
  const [busca, setBusca] = useState("");
  const [edicao, setEdicao] = useState(null); // null = fechada | { id } = editando | { id: null } = novo
  const [verCli, setVerCli] = useState(null); // id do cliente cuja janela de OS está aberta (ou null)

  const q = norm(busca),
    qd = digitos(busca);
  const lista = db.clientes
    .filter((c) => !q || norm(c.nome).includes(q) || (qd && digitos(c.telefone).includes(qd)))
    .sort((a, b) => ptSort(a.nome, b.nome));
  // linhas com animação: ao buscar, as que entram deslizam e as que saem encolhem (até 40 de uma vez)
  const linhas = useComSaida(lista, (c) => c.id);

  return (
    <section id="vCli">
      <div className="card">
        <div className="linha">
          <input type="search" placeholder="Buscar cliente por nome ou telefone…" style={{ flex: 1 }} value={busca} onChange={(e) => setBusca(e.target.value)} />
          <button type="button" className="primario" onClick={() => setEdicao({ id: null })}>
            + Novo cliente
          </button>
        </div>
        <div style={{ marginTop: 8 }}>
          {linhas.length ? (
            linhas.map(({ item: c, saindo }, k) => {
              const n = db.ordens.filter((o) => same(o.clienteId, c.id)).length;
              // a linha inteira é clicável e abre as OS do cliente; o "Editar" abre o cadastro
              return (
                <div
                  className={`lista-item cl-item ${classeItem(saindo, k)}`}
                  key={c.id}
                  role="button"
                  tabIndex={0}
                  title="Ver as OS deste cliente"
                  onClick={() => setVerCli(c.id)}
                  onKeyDown={(ev) => { if ((ev.key === "Enter" || ev.key === " ") && ev.target === ev.currentTarget) { ev.preventDefault(); setVerCli(c.id); } }}
                >
                  <span>
                    <strong>{c.nome}</strong> · {c.telefone} <span className="mudo">· {n} OS</span>
                  </span>
                  <button type="button" className="pequeno" onClick={(ev) => { ev.stopPropagation(); setEdicao({ id: c.id }); }}>
                    Editar
                  </button>
                </div>
              );
            })
          ) : (
            <div className="mudo an-entra">Nenhum cliente.</div>
          )}
        </div>
      </div>
      <Dialog aberto={verCli != null} onFechar={() => setVerCli(null)}>
        {verCli != null && <OSDoCliente id={verCli} onAbrirOS={onAbrirOS} onEditar={() => setEdicao({ id: verCli })} />}
      </Dialog>
      <Dialog aberto={!!edicao} onFechar={() => setEdicao(null)}>
        {edicao && <ClienteForm id={edicao.id} onFechar={() => setEdicao(null)} update={update} db={db} msg={msg} confirmar={confirmar} />}
      </Dialog>
    </section>
  );
}

// Janela do cliente: dados dele e as OS (abertas e finalizadas). Clicar numa OS abre a OS por cima;
// ao fechar a OS, volta para esta janela.
function OSDoCliente({ id, onAbrirOS, onEditar }) {
  const { db } = useApp();
  const c = db.clientes.find((x) => same(x.id, id));
  if (!c) return <div className="dlg"><h3>Cliente removido</h3></div>;
  const { abertas, finalizadas } = osDoCliente(db, c.id);
  // uma OS da lista: nº, data, equipamentos, status e valor; a barra colorida segue a cor do status
  const Linha = ({ o }) => {
    const vs = o.equipamentos.filter((e) => e.valor != null);
    const total = vs.length ? moeda(vs.reduce((a, e) => a + valorFinal(e), 0)) : "—";
    const status = [...new Set(o.equipamentos.map((e) => e.status))].join(" · ");
    return (
      <button type="button" className={`cl-os c-${o.equipamentos[0] ? corDe(o, o.equipamentos[0]) : "nenhuma"}`} onClick={() => onAbrirOS(o.id)}>
        <span className="cl-os-top">
          <strong>OS {o.numero}</strong>
          <span className="mudo">{fmtData(o.abertaEm)}</span>
          <span className="cl-os-val">{total}</span>
        </span>
        <span>{o.equipamentos.map(descEq).filter(Boolean).join(" + ") || "(sem equipamento)"}</span>
        <span className="mudo">{o.finalizada ? `Finalizada · ${status}` : status}</span>
      </button>
    );
  };
  return (
    <div className="dlg">
      <h3>{c.nome}</h3>
      <div className="linha" style={{ justifyContent: "space-between" }}>
        <span>{c.telefone}</span>
        <button type="button" className="pequeno" onClick={onEditar}>Editar cliente</button>
      </div>
      <h4 className="cl-sub">Em aberto ({abertas.length})</h4>
      {abertas.length ? abertas.map((o) => <Linha key={o.id} o={o} />) : <div className="mudo">Nenhuma OS em aberto.</div>}
      <h4 className="cl-sub">Finalizadas ({finalizadas.length})</h4>
      {finalizadas.length ? finalizadas.map((o) => <Linha key={o.id} o={o} />) : <div className="mudo">Nenhuma OS finalizada.</div>}
    </div>
  );
}

function ClienteForm({ id, onFechar, update, db, msg, confirmar }) {
  const cli = id ? db.clientes.find((c) => same(c.id, id)) : null;
  const [nome, setNome] = useState(cli?.nome ?? "");
  const [tel, setTel] = useState(fmtTel(cli?.telefone));
  const [erro, setErro] = useState("");
  const nOS = cli ? db.ordens.filter((o) => same(o.clienteId, cli.id)).length : 0;

  async function salvar() {
    const n = nome.trim(),
      t = fmtTel(tel);
    if (!n) return setErro("Informe o nome.");
    if (!telValido(t)) return setErro("Telefone com DDD: (xx) xxxxx-xxxx.");
    // nome ou telefone iguais aos de outro cliente: pede confirmação antes de salvar
    const rep = clientesRepetidos(db.clientes, n, t, cli?.id);
    if (rep.length) {
      const r = await confirmar({ titulo: "Cliente já cadastrado?", ok: "Salvar mesmo assim", texto: <AvisoRepetido repetidos={rep} /> });
      if (!r.ok) return;
    }
    update((d) => {
      if (cli) {
        const c = d.clientes.find((x) => same(x.id, cli.id));
        c.nome = n;
        c.telefone = t;
      } else d.clientes.push({ id: uid(), nome: n, telefone: t, criadoEm: iso() });
    });
    onFechar();
    msg("Cliente salvo.");
  }

  async function excluir() {
    if (nOS) return setErro("Este cliente tem OS e não pode ser excluído.");
    const r = await confirmar({ titulo: "Excluir cliente?", ok: "Excluir", perigo: true, texto: <p>{cli.nome} · {cli.telefone}</p> });
    if (!r.ok) return;
    update((d) => {
      d.clientes = d.clientes.filter((c) => !same(c.id, cli.id));
    });
    onFechar();
    msg("Cliente excluído.");
  }

  return (
    <div className="dlg">
      <h3>{cli ? "Editar cliente" : "Novo cliente"}</h3>
      <label htmlFor="cNome">Nome</label>
      <input id="cNome" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
      <label htmlFor="cTel">Telefone</label>
      <input id="cTel" inputMode="numeric" maxLength={15} placeholder="(11) 98888-7777" value={tel} onChange={(e) => setTel(fmtTel(e.target.value))} />
      <p className="nota">{cli ? `${nOS} OS. Mudanças de nome e telefone aparecem em todas as OS dele.` : ""}</p>
      <div className="erro">{erro}</div>
      <div className="rodape">
        {cli && (
          <button type="button" className="perigo" onClick={excluir}>
            Excluir
          </button>
        )}
        <button type="button" onClick={onFechar}>
          Cancelar
        </button>
        <button type="button" className="primario" onClick={salvar}>
          Salvar
        </button>
      </div>
    </div>
  );
}
