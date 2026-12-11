import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import { Select } from "./Campos.jsx";
import { fmtCnpj, norm, same, uid } from "../lib/utils.js";

// Aba "Cadastros": equipamentos, marcas, modelos, técnicos e nome da loja.
export default function Cadastros() {
  const { db, update, msg, confirmar } = useApp();
  const c = db.catalogo;
  const nome = (lista, id) => lista.find((x) => same(x.id, id))?.nome ?? "?";

  const [nEquip, setNEquip] = useState("");
  const [nMarca, setNMarca] = useState("");
  const [nTec, setNTec] = useState("");
  const [mEquip, setMEquip] = useState("");
  const [mMarca, setMMarca] = useState("");
  const [mNome, setMNome] = useState("");
  const [loja, setLoja] = useState(db.config.nomeLoja);
  const [cnpj, setCnpj] = useState(db.config.cnpj);
  const [cond, setCond] = useState(db.config.condicoesEntrada);

  // adiciona um item simples (equipamento, marca ou técnico) sem repetir nomes
  function addSimples(chave, texto, limpar, rotulo) {
    const n = texto.trim();
    if (!n) return;
    if (c[chave].some((x) => norm(x.nome) === norm(n))) return msg(`${rotulo} já cadastrado.`, true);
    update((d) => {
      d.catalogo[chave].push({ id: uid(), nome: n });
    });
    limpar("");
  }

  function addModelo() {
    const n = mNome.trim();
    if (!mEquip || !mMarca || !n) return msg("Escolha equipamento, marca e informe o modelo.", true);
    update((d) => {
      d.catalogo.modelos.push({ id: uid(), nome: n, equipamentoId: mEquip, marcaId: mMarca });
    });
    setMNome("");
  }

  async function excluir(chave, id) {
    const item = c[chave].find((x) => same(x.id, id));
    if (!item) return;
    if (chave === "equipamentos" && c.modelos.some((m) => same(m.equipamentoId, id))) return msg("Há modelos ligados a este equipamento.", true);
    if (chave === "marcas" && c.modelos.some((m) => same(m.marcaId, id))) return msg("Há modelos ligados a esta marca.", true);
    if (chave === "tecnicos") {
      const n = db.ordens.reduce((a, o) => a + o.equipamentos.filter((e) => same(e.tecnicoId, id)).length, 0);
      if (n) return msg(`${item.nome} está em ${n} equipamento(s) e não pode ser excluído.`, true);
    }
    const r = await confirmar({ titulo: "Excluir cadastro?", ok: "Excluir", perigo: true, texto: <p>{item.nome}</p> });
    if (!r.ok) return;
    update((d) => {
      d.catalogo[chave] = d.catalogo[chave].filter((x) => !same(x.id, id));
    });
  }

  const Lista = ({ chave, vazio = "Vazio." }) =>
    c[chave].length ? (
      c[chave].map((x) => (
        <div className="lista-item" key={x.id}>
          <span>{chave === "modelos" ? <>{nome(c.equipamentos, x.equipamentoId)} · {nome(c.marcas, x.marcaId)} · <strong>{x.nome}</strong></> : x.nome}</span>
          <button type="button" className="pequeno perigo" onClick={() => excluir(chave, x.id)}>
            Excluir
          </button>
        </div>
      ))
    ) : (
      <div className="mudo" style={{ marginTop: 6 }}>{vazio}</div>
    );

  return (
    <section id="vCad">
      <div className="grid2">
        <div className="card">
          <h3>Equipamentos</h3>
          <div className="linha">
            <input placeholder="Ex.: Console" style={{ flex: 1 }} value={nEquip} onChange={(e) => setNEquip(e.target.value)} />
            <button type="button" onClick={() => addSimples("equipamentos", nEquip, setNEquip, "Equipamento")}>Adicionar</button>
          </div>
          <Lista chave="equipamentos" />
        </div>
        <div className="card">
          <h3>Marcas</h3>
          <div className="linha">
            <input placeholder="Ex.: Sony" style={{ flex: 1 }} value={nMarca} onChange={(e) => setNMarca(e.target.value)} />
            <button type="button" onClick={() => addSimples("marcas", nMarca, setNMarca, "Marca")}>Adicionar</button>
          </div>
          <Lista chave="marcas" />
        </div>
      </div>
      <div className="card">
        <h3>Modelos</h3>
        <div className="grid3">
          <Select value={mEquip} onChange={(e) => setMEquip(e.target.value)}>
            <option value="">Equipamento…</option>
            {c.equipamentos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </Select>
          <Select value={mMarca} onChange={(e) => setMMarca(e.target.value)}>
            <option value="">Marca…</option>
            {c.marcas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </Select>
          <input placeholder="Modelo (ex.: PS5)" value={mNome} onChange={(e) => setMNome(e.target.value)} />
        </div>
        <div className="rodape" style={{ marginTop: 8 }}>
          <button type="button" onClick={addModelo}>Adicionar modelo</button>
        </div>
        <Lista chave="modelos" vazio="Nenhum modelo." />
      </div>
      <div className="card">
        <h3>Técnicos</h3>
        <div className="linha">
          <input placeholder="Nome do técnico" maxLength={60} style={{ flex: 1 }} value={nTec} onChange={(e) => setNTec(e.target.value)} />
          <button type="button" onClick={() => addSimples("tecnicos", nTec, setNTec, "Técnico")}>Adicionar</button>
        </div>
        <Lista chave="tecnicos" />
      </div>
      <div className="card">
        <h3>Configurações</h3>
        <label htmlFor="nomeLoja">Nome da loja (aparece no PDF da OS)</label>
        <input
          id="nomeLoja"
          maxLength={60}
          value={loja}
          onChange={(e) => setLoja(e.target.value)}
          onBlur={() => {
            const v = loja.trim();
            if (v === db.config.nomeLoja) return;
            update((d) => {
              d.config.nomeLoja = v;
            });
            msg("Nome da loja salvo.");
          }}
        />
        <label htmlFor="cnpjLoja">CNPJ da loja (aparece no PDF da OS)</label>
        <input
          id="cnpjLoja"
          inputMode="numeric"
          placeholder="00.000.000/0000-00"
          maxLength={18}
          value={cnpj}
          onChange={(e) => setCnpj(fmtCnpj(e.target.value))}
          onBlur={() => {
            if (cnpj === db.config.cnpj) return;
            update((d) => {
              d.config.cnpj = cnpj;
            });
            msg("CNPJ salvo.");
          }}
        />
        <label htmlFor="condicoes">Condições de serviço do comprovante de entrada (uma por linha)</label>
        <textarea
          id="condicoes"
          rows={7}
          maxLength={4000}
          placeholder="Cada linha vira um item numerado no comprovante. Se ficar vazio, a seção não aparece."
          value={cond}
          onChange={(e) => setCond(e.target.value)}
          onBlur={() => {
            if (cond === db.config.condicoesEntrada) return;
            update((d) => {
              d.config.condicoesEntrada = cond;
            });
            msg("Condições salvas.");
          }}
        />
      </div>
    </section>
  );
}
