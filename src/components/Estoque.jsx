import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import SecaoEstoque from "./SecaoEstoque.jsx";
import HistoricoPeriodo from "./HistoricoPeriodo.jsx";
import ImpressaoEstoque from "./impressao/ImpressaoEstoque.jsx";
import { itensParaMigrar, migrarEstoqueParaProdutos } from "../lib/regras.js";
import { stamp } from "../lib/backup.js";

// Aba "Estoque": insumos (peças e consumíveis) e, abaixo, produtos para revenda.
export default function Estoque() {
  const { db, update, msg, confirmar, imprimir } = useApp();
  const [periodo, setPeriodo] = useState(false);

  function relatorioPDF() {
    if (!db.estoque.length) return msg("Não há insumos para gerar o relatório.", true);
    const agora = new Date();
    imprimir("Relatorio-estoque-" + stamp(agora).slice(0, 10), <ImpressaoEstoque db={db} agora={agora} />);
  }

  async function migrar() {
    const alvos = itensParaMigrar(db);
    if (!alvos.length) return msg('Nenhum item do estoque está com categoria "Produtos".', true);
    const r = await confirmar({
      titulo: `Mover ${alvos.length} item(ns) para Produtos para revenda?`,
      ok: "Mover",
      texto: (
        <>
          <p>{alvos.map((i) => i.nome).join(", ")}</p>
          <p className="mudo">
            Sai do estoque de insumos e entra no catálogo de revenda, com o mesmo estoque, mínimo e histórico. A subcategoria vira a categoria do produto (ex.: "Cabos"). O preço de
            venda entra como R$ 0,00 — ajuste depois em "Editar". Se algum nome já existir lá, esse item não é movido.
          </p>
        </>
      ),
    });
    if (!r.ok) return;
    const res = update((d) => migrarEstoqueParaProdutos(d));
    msg(`${res.movidos} item(ns) movido(s) para Produtos para revenda.${res.ignorados.length ? ` Ignorado (nome já existia lá): ${res.ignorados.join(", ")}.` : ""}`);
  }

  return (
    <section id="vEst">
      <SecaoEstoque
        tipo="insumo"
        acoes={
          <div className="linha">
            <button type="button" onClick={() => setPeriodo(true)}>Histórico por período</button>
            <button type="button" onClick={relatorioPDF}>Relatório PDF</button>
          </div>
        }
      />
      <div className="linha" style={{ justifyContent: "space-between", margin: "24px 0 6px" }}>
        <div>
          <h3 style={{ margin: 0 }}>Produtos para revenda</h3>
          <p className="mudo" style={{ fontSize: 13, margin: "4px 0 0" }}>
            Itens vendidos prontos (não insumos técnicos), com preço de venda — aparecem na OS para vender junto do serviço.
          </p>
        </div>
        <button type="button" className="pequeno" onClick={migrar}>Mover itens de categoria "Produtos" do estoque pra cá</button>
      </div>
      <SecaoEstoque tipo="produto" />
      <HistoricoPeriodo aberto={periodo} onFechar={() => setPeriodo(false)} />
    </section>
  );
}
