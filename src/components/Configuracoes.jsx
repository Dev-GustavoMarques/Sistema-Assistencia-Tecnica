import { classeItem, useComSaida } from "./animacao.jsx";
import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import { fmtCnpj, norm, same, uid } from "../lib/utils.js";
import { marcarInvalido, marcarOk } from "../lib/feedback.js";

// Aba "Configurações": técnicos e dados da loja (nome, CNPJ e condições de serviço do comprovante).
// Os dados da loja são salvos ao sair do campo e ficam só neste navegador (e no backup).
export default function Configuracoes() {
  const { db, update, msg, confirmar } = useApp();
  const tecnicos = db.catalogo.tecnicos;
  // técnico novo entra deslizando; o excluído encolhe e some
  const tecAnim = useComSaida(tecnicos, (x) => x.id);
  const [nTec, setNTec] = useState("");
  const [loja, setLoja] = useState(db.config.nomeLoja);
  const [cnpj, setCnpj] = useState(db.config.cnpj);
  const [cond, setCond] = useState(db.config.condicoesEntrada);

  function addTecnico(ev) {
    const n = nTec.trim();
    const campo = ev.currentTarget.parentElement.querySelector("input");
    if (!n) return marcarInvalido(campo);
    if (tecnicos.some((x) => norm(x.nome) === norm(n))) {
      marcarInvalido(campo);
      return msg("Técnico já cadastrado.", true);
    }
    update((d) => {
      d.catalogo.tecnicos.push({ id: uid(), nome: n });
    });
    setNTec("");
    msg("Técnico adicionado.");
  }

  async function excluirTecnico(id) {
    const item = tecnicos.find((x) => same(x.id, id));
    if (!item) return;
    const n = db.ordens.reduce((a, o) => a + o.equipamentos.filter((e) => same(e.tecnicoId, id)).length, 0);
    if (n) return msg(`${item.nome} está em ${n} equipamento(s) e não pode ser excluído.`, true);
    const r = await confirmar({ titulo: "Excluir cadastro?", ok: "Excluir", perigo: true, texto: <p>{item.nome}</p> });
    if (!r.ok) return;
    update((d) => {
      d.catalogo.tecnicos = d.catalogo.tecnicos.filter((x) => !same(x.id, id));
    });
  }

  // grava um campo da configuração ao sair dele (só se mudou) e pisca em verde
  function gravar(ev, chave, valor, texto) {
    if (valor === db.config[chave]) return;
    update((d) => {
      d.config[chave] = valor;
    });
    marcarOk(ev.currentTarget);
    msg(texto);
  }

  return (
    <section id="vCfg">
      <div className="card">
        <h3>Técnicos</h3>
        <div className="linha">
          <input placeholder="Nome do técnico" maxLength={60} style={{ flex: 1 }} value={nTec} onChange={(e) => setNTec(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTecnico({ currentTarget: e.currentTarget.nextElementSibling })} />
          <button type="button" onClick={addTecnico}>Adicionar</button>
        </div>
        {tecAnim.length ? (
          tecAnim.map(({ item: x, saindo }) => (
            <div className={`lista-item ${classeItem(saindo)}`} key={x.id}>
              <span>{x.nome}</span>
              <button type="button" className="pequeno perigo" onClick={() => excluirTecnico(x.id)}>Excluir</button>
            </div>
          ))
        ) : (
          <div className="mudo an-entra" style={{ marginTop: 6 }}>Vazio.</div>
        )}
      </div>
      <div className="card">
        <h3>Configurações</h3>
        <label htmlFor="nomeLoja">Nome da loja (aparece no PDF da OS)</label>
        <input id="nomeLoja" maxLength={60} value={loja} onChange={(e) => setLoja(e.target.value)} onBlur={(e) => gravar(e, "nomeLoja", loja.trim(), "Nome da loja salvo.")} />
        <label htmlFor="cnpjLoja">CNPJ da loja (aparece no PDF da OS)</label>
        <input id="cnpjLoja" inputMode="numeric" placeholder="00.000.000/0000-00" maxLength={18} value={cnpj} onChange={(e) => setCnpj(fmtCnpj(e.target.value))} onBlur={(e) => gravar(e, "cnpj", cnpj, "CNPJ salvo.")} />
        <label htmlFor="condicoes">Condições de serviço do comprovante de entrada (uma por linha)</label>
        <textarea
          id="condicoes"
          rows={7}
          maxLength={4000}
          placeholder="Cada linha vira um item numerado no comprovante. Se ficar vazio, a seção não aparece."
          value={cond}
          onChange={(e) => setCond(e.target.value)}
          onBlur={(e) => gravar(e, "condicoesEntrada", cond, "Condições salvas.")}
        />
      </div>
    </section>
  );
}
