import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import { Select } from "./Campos.jsx";
import { norm, same, uid } from "../lib/utils.js";
import { marcarInvalido } from "../lib/feedback.js";

// Aba "Cadastros": equipamentos, marcas e modelos. (Técnicos e dados da loja ficam na aba Configurações.)
export default function Cadastros() {
  const { db, update, msg, confirmar } = useApp();
  const c = db.catalogo;
  const nome = (lista, id) => lista.find((x) => same(x.id, id))?.nome ?? "?";

  const [nEquip, setNEquip] = useState("");
  const [nMarca, setNMarca] = useState("");
  const [mEquip, setMEquip] = useState("");
  const [mMarca, setMMarca] = useState("");
  const [mNome, setMNome] = useState("");

  // adiciona um item simples (equipamento, marca ou técnico) sem repetir nomes
  function addSimples(chave, texto, limpar, rotulo, ev) {
    const n = texto.trim();
    if (!n) return marcarInvalido(ev?.currentTarget.parentElement.querySelector("input"));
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
            <button type="button" onClick={(ev) => addSimples("equipamentos", nEquip, setNEquip, "Equipamento", ev)}>Adicionar</button>
          </div>
          <Lista chave="equipamentos" />
        </div>
        <div className="card">
          <h3>Marcas</h3>
          <div className="linha">
            <input placeholder="Ex.: Sony" style={{ flex: 1 }} value={nMarca} onChange={(e) => setNMarca(e.target.value)} />
            <button type="button" onClick={(ev) => addSimples("marcas", nMarca, setNMarca, "Marca", ev)}>Adicionar</button>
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
    </section>
  );
}
