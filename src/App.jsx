import { useState } from "react";
import { useApp } from "./AppContext.jsx";
import { TITULOS } from "./constants.js";
import LembreteBackup from "./components/LembreteBackup.jsx";
import OSList from "./components/OSList.jsx";
import OSForm from "./components/OSForm.jsx";
import TipoOS from "./components/TipoOS.jsx";
import Clientes from "./components/Clientes.jsx";
import Cadastros from "./components/Cadastros.jsx";
import Estoque from "./components/Estoque.jsx";
import Vendas, { VendaDialog } from "./components/Vendas.jsx";
import Avisos from "./components/Avisos.jsx";
import Anotacoes from "./components/Anotacoes.jsx";
import Relatorios from "./components/Relatorios.jsx";
import Backup from "./components/Backup.jsx";
import Ferramentas from "./components/Ferramentas.jsx";

// Tela principal: cabeçalho, menu lateral, a aba escolhida e as janelas (OS, venda, ferramentas).
export default function App() {
  const { db, toast } = useApp();
  const [aba, setAba] = useState("abertas");
  // OS aberta na janela: null = fechada | { id, idx, k }. `k` muda para forçar o formulário a recomeçar.
  const [osDlg, setOsDlg] = useState(null);
  const [tipoDlg, setTipoDlg] = useState(false); // janela "Nova OS: que tipo?"
  const [vendaDlg, setVendaDlg] = useState(false);
  const [ferr, setFerr] = useState(false);
  // filtros da lista de OS ficam aqui para não se perderem ao trocar de aba
  const [filtros, setFiltros] = useState({ busca: "", status: "", equip: "", ordem: "numero", dir: "desc", abertos: new Set() });

  const abrirOS = (id, idx = null, tipo = null) => setOsDlg({ id, idx, tipo, k: Date.now() });
  const nAbertas = db.ordens.filter((o) => !o.finalizada).length;
  const abas = [
    ["abertas", `OS em aberto (${nAbertas})`],
    ["finalizadas", `OS finalizadas (${db.ordens.length - nAbertas})`],
    ["clientes", "Clientes"],
    ["cadastros", "Cadastros"],
    ["estoque", "Estoque"],
    ["vendas", "Vendas"],
    ["avisos", "Avisos WhatsApp"],
    ["anotacoes", "Anotações"],
    ["relatorios", "Relatórios"],
    ["backup", "Backup"],
  ];

  return (
    <div className="app">
      <LembreteBackup />
      <div className="topo">
        <h1>{TITULOS[aba]}</h1>
        <div className="linha">
          <button type="button" className="iconbtn" title="Ferramentas e links" aria-label="Ferramentas e links" onClick={() => setFerr(true)}>🧰</button>
          <button type="button" className="primario" id="btnNovaOS" onClick={() => setTipoDlg(true)}>+ Nova OS</button>
        </div>
      </div>
      <div id="msg" role="status" style={{ color: toast.erro ? "var(--vermelho)" : "var(--verde)" }}>{toast.texto}</div>

      <div className="sidebar">
        <div className="abas">
          {abas.map(([k, t]) => (
            <button type="button" key={k} className={aba === k ? "ativo" : ""} onClick={() => setAba(k)}>{t}</button>
          ))}
        </div>
        <div className="acoes-side">
          <button type="button" className="primario" onClick={() => setTipoDlg(true)}>+ Nova OS</button>
          <button type="button" onClick={() => setVendaDlg(true)}>+ Nova venda</button>
        </div>
      </div>

      {(aba === "abertas" || aba === "finalizadas") && <OSList finalizadas={aba === "finalizadas"} filtros={filtros} setFiltros={setFiltros} onAbrir={abrirOS} />}
      {aba === "clientes" && <Clientes />}
      {aba === "cadastros" && <Cadastros />}
      {aba === "estoque" && <Estoque />}
      {aba === "vendas" && <Vendas onNovaVenda={() => setVendaDlg(true)} />}
      {aba === "avisos" && <Avisos />}
      {aba === "anotacoes" && <Anotacoes />}
      {aba === "relatorios" && <Relatorios />}
      {aba === "backup" && <Backup onTrocarAba={setAba} />}

      <OSForm
        k={osDlg?.k}
        aberto={!!osDlg}
        osId={osDlg?.id ?? null}
        idx={osDlg?.idx ?? null}
        tipo={osDlg?.tipo ?? null}
        onFechar={() => setOsDlg((d) => (d ? null : d))}
        onReabrir={(id) => { setAba("abertas"); abrirOS(id); }}
      />
      <TipoOS aberto={tipoDlg} onFechar={() => setTipoDlg(false)} onEscolher={(t) => { setTipoDlg(false); abrirOS(null, null, t); }} />
      <VendaDialog aberto={vendaDlg} onFechar={() => setVendaDlg(false)} />
      <Ferramentas aberto={ferr} onFechar={() => setFerr(false)} />
    </div>
  );
}
