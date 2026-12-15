import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import { Select } from "./Campos.jsx";
import { norm, ptSort, same, uid } from "../lib/utils.js";
import { marcarInvalido } from "../lib/feedback.js";
import { bloqueioExclusao, erroNovoAparelho, erroNovoModelo, nomeDe } from "../lib/catalogo.js";

// Aba "Cadastros": catálogo em 4 níveis, que alimenta as sugestões dos campos da OS.
//   Equipamento (tipo) > Marca > Aparelho > Modelo
// (Técnicos e dados da loja ficam na aba Configurações.)
export default function Cadastros() {
  const { db, update, msg, confirmar } = useApp();
  const c = db.catalogo;

  const [nEquip, setNEquip] = useState("");
  const [nMarca, setNMarca] = useState("");
  // aparelho novo: tipo + marca + nome
  const [aEquip, setAEquip] = useState("");
  const [aMarca, setAMarca] = useState("");
  const [aNome, setANome] = useState("");
  // modelo novo: aparelho + nome
  const [mAparelho, setMAparelho] = useState("");
  const [mNome, setMNome] = useState("");
  // filtro da lista de modelos (são muitos: mostra os de um aparelho por vez)
  const [verModelos, setVerModelos] = useState("");

  // rótulo do aparelho com tipo e marca, para diferenciar nomes iguais em marcas diferentes
  const rotuloAparelho = (a) => `${a.nome} (${nomeDe(c.equipamentos, a.equipamentoId)} · ${nomeDe(c.marcas, a.marcaId)})`;
  const aparelhosOrd = [...c.aparelhos].sort((a, b) => ptSort(a.nome, b.nome));

  // adiciona equipamento ou marca (só nome) sem repetir nomes
  function addSimples(chave, texto, limpar, rotulo, ev) {
    const n = texto.trim();
    if (!n) return marcarInvalido(ev?.currentTarget.parentElement.querySelector("input"));
    if (c[chave].some((x) => norm(x.nome) === norm(n))) return msg(`${rotulo} já cadastrado.`, true);
    update((d) => {
      d.catalogo[chave].push({ id: uid(), nome: n });
    });
    limpar("");
  }

  function addAparelho() {
    const novo = { nome: aNome.trim(), equipamentoId: aEquip, marcaId: aMarca };
    const erro = erroNovoAparelho(c, novo);
    if (erro) return msg(erro, true);
    update((d) => {
      d.catalogo.aparelhos.push({ id: uid(), ...novo });
    });
    setANome("");
  }

  function addModelo() {
    const novo = { nome: mNome.trim(), aparelhoId: mAparelho };
    const erro = erroNovoModelo(c, novo);
    if (erro) return msg(erro, true);
    update((d) => {
      d.catalogo.modelos.push({ id: uid(), ...novo });
    });
    setMNome("");
    setVerModelos(mAparelho); // mostra a lista do aparelho que acabou de ganhar o modelo
  }

  async function excluir(chave, id) {
    const item = c[chave].find((x) => same(x.id, id));
    if (!item) return;
    const bloqueio = bloqueioExclusao(c, chave, id);
    if (bloqueio) return msg(bloqueio, true);
    const r = await confirmar({ titulo: "Excluir cadastro?", ok: "Excluir", perigo: true, texto: <p>{item.nome}</p> });
    if (!r.ok) return;
    update((d) => {
      d.catalogo[chave] = d.catalogo[chave].filter((x) => !same(x.id, id));
    });
  }

  // uma linha da lista com o botão Excluir
  const Item = ({ chave, x, children }) => (
    <div className="lista-item">
      <span>{children ?? x.nome}</span>
      <button type="button" className="pequeno perigo" onClick={() => excluir(chave, x.id)}>
        Excluir
      </button>
    </div>
  );
  const Vazio = ({ texto = "Vazio." }) => <div className="mudo" style={{ marginTop: 6 }}>{texto}</div>;

  const modelosVisiveis = c.modelos.filter((m) => !verModelos || same(m.aparelhoId, verModelos)).sort((a, b) => ptSort(a.nome, b.nome));

  return (
    <section id="vCad">
      <p className="mudo">
        O catálogo tem 4 níveis: <strong>Equipamento</strong> (tipo) › <strong>Marca</strong> › <strong>Aparelho</strong> › <strong>Modelo</strong>.
        Na OS, escolher o aparelho já preenche o tipo e a marca.
      </p>
      <div className="grid2">
        <div className="card">
          <h3>Equipamentos</h3>
          <div className="linha">
            <input placeholder="Ex.: Console" style={{ flex: 1 }} value={nEquip} onChange={(e) => setNEquip(e.target.value)} />
            <button type="button" onClick={(ev) => addSimples("equipamentos", nEquip, setNEquip, "Equipamento", ev)}>Adicionar</button>
          </div>
          {c.equipamentos.length ? c.equipamentos.map((x) => <Item key={x.id} chave="equipamentos" x={x} />) : <Vazio />}
        </div>
        <div className="card">
          <h3>Marcas</h3>
          <div className="linha">
            <input placeholder="Ex.: Sony" style={{ flex: 1 }} value={nMarca} onChange={(e) => setNMarca(e.target.value)} />
            <button type="button" onClick={(ev) => addSimples("marcas", nMarca, setNMarca, "Marca", ev)}>Adicionar</button>
          </div>
          {c.marcas.length ? c.marcas.map((x) => <Item key={x.id} chave="marcas" x={x} />) : <Vazio />}
        </div>
      </div>

      <div className="card">
        <h3>Aparelhos</h3>
        <div className="grid3">
          <Select value={aEquip} onChange={(e) => setAEquip(e.target.value)}>
            <option value="">Equipamento…</option>
            {c.equipamentos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </Select>
          <Select value={aMarca} onChange={(e) => setAMarca(e.target.value)}>
            <option value="">Marca…</option>
            {c.marcas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </Select>
          <input placeholder="Aparelho (ex.: PlayStation 5)" value={aNome} onChange={(e) => setANome(e.target.value)} />
        </div>
        <div className="rodape" style={{ marginTop: 8 }}>
          <button type="button" onClick={addAparelho}>Adicionar aparelho</button>
        </div>
        {aparelhosOrd.length ? (
          aparelhosOrd.map((x) => (
            <Item key={x.id} chave="aparelhos" x={x}>
              {nomeDe(c.equipamentos, x.equipamentoId)} · {nomeDe(c.marcas, x.marcaId)} · <strong>{x.nome}</strong>{" "}
              <span className="mudo">({c.modelos.filter((m) => same(m.aparelhoId, x.id)).length} modelos)</span>
            </Item>
          ))
        ) : (
          <Vazio texto="Nenhum aparelho." />
        )}
      </div>

      <div className="card">
        <h3>Modelos</h3>
        <div className="grid2">
          <Select value={mAparelho} onChange={(e) => setMAparelho(e.target.value)}>
            <option value="">Aparelho…</option>
            {aparelhosOrd.map((x) => <option key={x.id} value={x.id}>{rotuloAparelho(x)}</option>)}
          </Select>
          <input placeholder="Modelo (ex.: CFI-1115A; use . quando não houver)" value={mNome} onChange={(e) => setMNome(e.target.value)} />
        </div>
        <div className="rodape" style={{ marginTop: 8 }}>
          <button type="button" onClick={addModelo}>Adicionar modelo</button>
        </div>
        <label htmlFor="cadVerModelos">Mostrar modelos de</label>
        <Select id="cadVerModelos" value={verModelos} onChange={(e) => setVerModelos(e.target.value)}>
          <option value="">Todos os aparelhos ({c.modelos.length} modelos)</option>
          {aparelhosOrd.map((x) => <option key={x.id} value={x.id}>{rotuloAparelho(x)}</option>)}
        </Select>
        {modelosVisiveis.length ? (
          modelosVisiveis.map((x) => (
            <Item key={x.id} chave="modelos" x={x}>
              {nomeDe(c.aparelhos, x.aparelhoId)} · <strong>{x.nome}</strong>
            </Item>
          ))
        ) : (
          <Vazio texto="Nenhum modelo." />
        )}
      </div>
    </section>
  );
}
