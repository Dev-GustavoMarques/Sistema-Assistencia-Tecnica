import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import Dialog from "./Dialog.jsx";
import { Select, CampoQtd } from "./Campos.jsx";
import { classeItem, useComSaida } from "./animacao.jsx";
import { acharCliente, acharProduto, cancelarVenda, registrarVenda, totalVenda } from "../lib/regras.js";
import { PAGTO } from "../constants.js";
import { fmtData, moeda, norm, ptSort, same } from "../lib/utils.js";

// Aba "Vendas avulsas": lista de vendas de produtos sem OS (sempre à vista).
export default function Vendas({ onNovaVenda }) {
  const { db, update, msg, confirmar } = useApp();
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("");

  const palavras = norm(busca).split(/\s+/).filter(Boolean);
  const lista = db.vendas
    .filter((v) => {
      if (situacao === "ok" && v.cancelada) return false;
      if (situacao === "cancelada" && !v.cancelada) return false;
      const c = acharCliente(db, v.clienteId),
        alvo = norm((c ? c.nome : "") + " " + v.itens.map((x) => x.nome).join(" "));
      return palavras.every((p) => alvo.includes(p));
    })
    .sort((a, b) => b.numero - a.numero);
  // cartões com animação ao buscar ou trocar o filtro
  const cartoes = useComSaida(lista, (v) => v.id);

  async function cancelar(v) {
    const r = await confirmar({
      titulo: `Cancelar venda ${v.numero}?`,
      ok: "Cancelar venda",
      perigo: true,
      texto: (
        <>
          <p>{v.itens.map((x) => `${x.nome} ×${x.quantidade}`).join(", ")}</p>
          <p className="mudo">O estoque dos produtos volta (estorno). Não dá para desfazer.</p>
        </>
      ),
    });
    if (!r.ok) return;
    update((d) => cancelarVenda(d, v.id));
    msg(`Venda ${v.numero} cancelada e estoque devolvido.`);
  }

  return (
    <section id="vVen">
      <div className="linha" style={{ justifyContent: "space-between", marginBottom: 6 }}>
        <div className="resumo" style={{ margin: 0 }}>{lista.length} de {db.vendas.length} venda(s)</div>
        <button type="button" className="primario" onClick={onNovaVenda}>+ Nova venda</button>
      </div>
      <div className="card barra" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <input type="search" placeholder="Buscar por cliente ou produto…" aria-label="Buscar venda" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select aria-label="Filtrar por situação" value={situacao} onChange={(e) => setSituacao(e.target.value)}>
          <option value="">Todas</option>
          <option value="ok">Ativas</option>
          <option value="cancelada">Canceladas</option>
        </Select>
      </div>
      {cartoes.length ? (
        cartoes.map(({ item: v, saindo }, k) => {
          const c = acharCliente(db, v.clienteId);
          return (
            <div className={`os ${v.cancelada ? "fin" : ""} ${classeItem(saindo, k)}`} key={v.id}>
              <div className="os-top">
                <strong>Venda {v.numero}</strong>
                <span className="chip">{v.pagamento}</span>
                {v.cancelada && <span className="chip" style={{ borderColor: "var(--vermelho)", color: "var(--vermelho)" }}>Cancelada</span>}
                <span className="val">{moeda(totalVenda(v))}</span>
              </div>
              <div className="mudo">{c ? c.nome : "Balcão (sem cliente)"} · {v.itens.map((x) => `${x.nome} ×${x.quantidade}`).join(", ")}</div>
              <div className="dias">{fmtData(v.data)}</div>
              {!v.cancelada && (
                <div className="linha" style={{ marginTop: 8 }}>
                  <button type="button" className="pequeno perigo" onClick={() => cancelar(v)}>Cancelar venda</button>
                </div>
              )}
            </div>
          );
        })
      ) : (
        <div className="mudo an-entra">Nenhuma venda registrada ainda.</div>
      )}
    </section>
  );
}

// Janela "Nova venda"
export function VendaDialog({ aberto, onFechar }) {
  return (
    <Dialog aberto={aberto} onFechar={onFechar} className="largo">
      <VendaForm onFechar={onFechar} />
    </Dialog>
  );
}

function VendaForm({ onFechar }) {
  const { db, update, msg } = useApp();
  const [clienteId, setClienteId] = useState("");
  const [pagamento, setPagamento] = useState("");
  const [itens, setItens] = useState([]);
  const [prodSel, setProdSel] = useState("");
  const [qtd, setQtd] = useState("1");
  const [erro, setErro] = useState("");

  const produtos = [...db.produtos].sort((a, b) => ptSort(a.nome, b.nome));
  const clientes = [...db.clientes].sort((a, b) => ptSort(a.nome, b.nome));
  const prodEf = prodSel || produtos[0]?.id || "";
  const total = itens.reduce((a, x) => a + x.quantidade * x.precoUnit, 0);
  // itens da venda: o adicionado entra deslizando, o removido encolhe
  const itensAnim = useComSaida(itens, (x) => x.produtoId);

  function adicionar() {
    const it = acharProduto(db, prodEf),
      q = Number(qtd);
    if (!it) return setErro("Escolha um produto.");
    if (!Number.isInteger(q) || q <= 0) return setErro("Quantidade inválida: use um número inteiro maior que zero.");
    setErro("");
    setItens((l) => {
      const j = l.find((x) => same(x.produtoId, it.id));
      if (j) return l.map((x) => (x === j ? { ...x, quantidade: x.quantidade + q } : x));
      return [...l, { produtoId: it.id, nome: it.nome, quantidade: q, precoUnit: it.precoVenda }];
    });
  }

  function confirmar() {
    if (!itens.length) return setErro("Adicione ao menos um produto.");
    if (!PAGTO.includes(pagamento)) return setErro("Escolha a forma de pagamento.");
    const r = update((d) => registrarVenda(d, { clienteId, itens, pagamento }));
    if (r.erro) return setErro(r.erro);
    onFechar();
    msg(`Venda ${r.venda.numero} registrada: ${moeda(totalVenda(r.venda))}.`);
  }

  return (
    <div className="dlg-corpo">
      <h3>Nova venda</h3>
      <label>Cliente (opcional)</label>
      <Select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
        <option value="">Sem cliente (balcão)</option>
        {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome + (c.telefone ? " · " + c.telefone : "")}</option>)}
      </Select>
      <label>Produto</label>
      <div className="grid3">
        <Select value={prodEf} onChange={(e) => setProdSel(e.target.value)}>
          {produtos.length ? produtos.map((x) => <option key={x.id} value={x.id}>{x.nome} · {moeda(x.precoVenda)} (estoque {x.quantidade})</option>) : <option value="">Sem produtos cadastrados (ver Estoque)</option>}
        </Select>
        <input type="number" min="1" value={qtd} onChange={(e) => setQtd(e.target.value)} />
        <button type="button" onClick={adicionar}>Adicionar</button>
      </div>
      <div style={{ marginTop: 8 }}>
        {itensAnim.length ? itensAnim.map(({ item: x, saindo }) => {
          const i = itens.indexOf(x); // posição na venda (-1 enquanto o item removido some)
          return (
          <div className={`lista-item ${classeItem(saindo)}`} key={x.produtoId}>
            <span>{x.nome} · {moeda(x.precoUnit)} cada = {moeda(x.quantidade * x.precoUnit)}</span>
            <span className="linha">
              <CampoQtd style={{ width: 80 }} valor={x.quantidade} onErro={setErro} onConfirmar={(q) => { setErro(""); setItens((l) => l.map((y, k) => (k === i ? { ...y, quantidade: q } : y))); }} />
              <button type="button" className="pequeno perigo" onClick={() => setItens((l) => l.filter((_, k) => k !== i))}>Remover</button>
            </span>
          </div>
          );
        }) : <div className="mudo an-entra" style={{ marginTop: 6 }}>Nenhum item adicionado ainda.</div>}
      </div>
      <label>Forma de pagamento</label>
      <Select value={pagamento} onChange={(e) => setPagamento(e.target.value)}>
        <option value="">Escolher forma de pagamento</option>
        {PAGTO.map((p) => <option key={p}>{p}</option>)}
      </Select>
      <p className="linha" style={{ justifyContent: "space-between", marginTop: 10 }}><strong>Total</strong><span className="val">{moeda(total)}</span></p>
      <div className="erro">{erro}</div>
      <div className="rodape">
        <button type="button" onClick={onFechar}>Cancelar</button>
        <button type="button" className="primario" onClick={confirmar}>Registrar venda (à vista)</button>
      </div>
    </div>
  );
}
