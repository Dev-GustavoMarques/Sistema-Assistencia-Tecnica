import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import Dialog from "./Dialog.jsx";
import { digitos, fmtTel, norm, same, telValido, uid, iso, ptSort } from "../lib/utils.js";

// Aba "Clientes": lista com busca + janela de cadastro/edição.
export default function Clientes() {
  const { db, update, msg, confirmar } = useApp();
  const [busca, setBusca] = useState("");
  const [edicao, setEdicao] = useState(null); // null = fechada | { id } = editando | { id: null } = novo

  const q = norm(busca),
    qd = digitos(busca);
  const lista = db.clientes
    .filter((c) => !q || norm(c.nome).includes(q) || (qd && digitos(c.telefone).includes(qd)))
    .sort((a, b) => ptSort(a.nome, b.nome));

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
          {lista.length ? (
            lista.map((c) => {
              const n = db.ordens.filter((o) => same(o.clienteId, c.id)).length;
              return (
                <div className="lista-item" key={c.id}>
                  <span>
                    <strong>{c.nome}</strong> · {c.telefone} <span className="mudo">· {n} OS</span>
                  </span>
                  <button type="button" className="pequeno" onClick={() => setEdicao({ id: c.id })}>
                    Editar
                  </button>
                </div>
              );
            })
          ) : (
            <div className="mudo">Nenhum cliente.</div>
          )}
        </div>
      </div>
      <Dialog aberto={!!edicao} onFechar={() => setEdicao(null)}>
        {edicao && <ClienteForm id={edicao.id} onFechar={() => setEdicao(null)} update={update} db={db} msg={msg} confirmar={confirmar} />}
      </Dialog>
    </section>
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
    const dup = db.clientes.find((c) => c !== cli && digitos(c.telefone) === digitos(t));
    if (dup) {
      const r = await confirmar({ titulo: "Telefone já cadastrado", ok: "Salvar mesmo assim", texto: <p>{dup.nome} já usa esse telefone. Salvar mesmo assim?</p> });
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
