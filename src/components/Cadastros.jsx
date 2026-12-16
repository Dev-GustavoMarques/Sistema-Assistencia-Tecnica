import { useState } from "react";
import { useApp } from "../AppContext.jsx";
import { norm, same, uid } from "../lib/utils.js";
import { marcarInvalido } from "../lib/feedback.js";
import { classeItem, useComSaida } from "./animacao.jsx";
import { bloqueioExclusao, colunasCatalogo, erroNovoAparelho, erroNovoModelo, nomeDe } from "../lib/catalogo.js";

// Aba "Cadastros": catálogo em 4 colunas lado a lado (Equipamento › Marca › Aparelho › Modelo).
// Clicar num item seleciona e filtra as colunas da direita; clicar de novo tira a seleção.
// Sem seleção, tudo aparece. Coluna filtrada ganha o botão "Todos" para ver tudo mesmo assim.
// Para adicionar um aparelho, selecione antes o equipamento e a marca; para um modelo, o aparelho.
// (Técnicos e dados da loja ficam na aba Configurações.)
export default function Cadastros() {
  const { db, update, msg, confirmar } = useApp();
  const c = db.catalogo;
  // ids selecionados em cada coluna ("" = nenhum)
  const [sel, setSel] = useState({ equipamentos: "", marcas: "", aparelhos: "" });
  const alternar = (chave, id) =>
    setSel((s) => {
      const novo = { ...s, [chave]: same(s[chave], id) ? "" : id };
      // trocar tipo ou marca pode esconder o aparelho escolhido: limpa para não mostrar modelos "soltos"
      if (chave !== "aparelhos") novo.aparelhos = "";
      // trocar o tipo também pode esconder a marca escolhida
      if (chave === "equipamentos") novo.marcas = "";
      return novo;
    });
  // "Todos" ligado em cada coluna (ignora o filtro dela). Volta a filtrar quando a seleção muda.
  const [todos, setTodos] = useState({});
  const alternarTodos = (chave) => setTodos((t) => ({ ...t, [chave]: !t[chave] }));
  const selecionar = (chave, id) => {
    alternar(chave, id);
    setTodos({});
  };

  // o que cada coluna mostra (regra em lib/catalogo.js)
  const { marcas, aparelhos, modelos, filtrada } = colunasCatalogo(c, sel, todos);
  // contagens que aparecem à direita de cada item
  const nAparelhos = (campo, id) => c.aparelhos.filter((a) => same(a[campo], id) && (campo !== "marcaId" || !sel.equipamentos || same(a.equipamentoId, sel.equipamentos))).length;
  const nModelos = (id) => c.modelos.filter((m) => same(m.aparelhoId, id)).length;
  // botão "Todos" / "Filtrar" do cabeçalho: só aparece quando a coluna tem filtro (ou "Todos" está ligado)
  const botaoTodos = (chave) => (filtrada[chave] || todos[chave] ? { ligado: !!todos[chave], onClick: () => alternarTodos(chave) } : null);

  // grava um item novo; devolve true se deu certo (para o campo ser limpo)
  function adicionar(chave, nome) {
    if (chave === "equipamentos" || chave === "marcas") {
      if (c[chave].some((x) => norm(x.nome) === norm(nome))) return msg("Esse nome já está cadastrado.", true), false;
      update((d) => d.catalogo[chave].push({ id: uid(), nome }));
      return true;
    }
    if (chave === "aparelhos") {
      const novo = { nome, equipamentoId: sel.equipamentos, marcaId: sel.marcas };
      const erro = erroNovoAparelho(c, novo);
      if (erro) return msg(erro, true), false;
      update((d) => d.catalogo.aparelhos.push({ id: uid(), ...novo }));
      return true;
    }
    const novo = { nome, aparelhoId: sel.aparelhos };
    const erro = erroNovoModelo(c, novo);
    if (erro) return msg(erro, true), false;
    update((d) => d.catalogo.modelos.push({ id: uid(), ...novo }));
    return true;
  }

  async function excluir(chave, x) {
    const bloqueio = bloqueioExclusao(c, chave, x.id);
    if (bloqueio) return msg(bloqueio, true);
    const r = await confirmar({ titulo: "Excluir cadastro?", ok: "Excluir", perigo: true, texto: <p>{x.nome}</p> });
    if (!r.ok) return;
    update((d) => {
      d.catalogo[chave] = d.catalogo[chave].filter((y) => !same(y.id, x.id));
    });
    if (same(sel[chave], x.id)) setSel((s) => ({ ...s, [chave]: "" }));
  }

  // aviso de por que ainda não dá para adicionar aparelho/modelo
  const faltaAparelho = !sel.equipamentos ? "Escolha o equipamento" : !sel.marcas ? "Escolha a marca" : "";
  const faltaModelo = !sel.aparelhos ? "Escolha o aparelho" : "";

  return (
    <section id="vCad">
      <p className="mudo cad-dica">Clique num item para filtrar as colunas seguintes. Use <strong>.</strong> como modelo quando o aparelho não tiver um.</p>
      <div className="cad-colunas">
        <Coluna titulo="Equipamento" chave="equipamentos" itens={c.equipamentos} sel={sel.equipamentos} onSel={selecionar}
          conta={(x) => nAparelhos("equipamentoId", x.id)} placeholder="Novo equipamento" onAdd={adicionar} onExcluir={excluir} />
        <Coluna titulo="Marca" chave="marcas" itens={marcas} sel={sel.marcas} onSel={selecionar} todos={botaoTodos("marcas")}
          conta={(x) => nAparelhos("marcaId", x.id)} placeholder="Nova marca" onAdd={adicionar} onExcluir={excluir}
          vazio="Nenhuma marca com aparelho deste equipamento." />
        <Coluna titulo="Aparelho" chave="aparelhos" itens={aparelhos} sel={sel.aparelhos} onSel={selecionar} todos={botaoTodos("aparelhos")}
          conta={(x) => nModelos(x.id)} placeholder={faltaAparelho || "Novo aparelho"} bloqueado={!!faltaAparelho} onAdd={adicionar} onExcluir={excluir}
          vazio={sel.equipamentos || sel.marcas ? "Nenhum aparelho com esse filtro." : "Nenhum aparelho."} />
        <Coluna titulo="Modelo" chave="modelos" itens={modelos} todos={botaoTodos("modelos")} placeholder={faltaModelo || "Novo modelo"} bloqueado={!!faltaModelo}
          onAdd={adicionar} onExcluir={excluir} vazio="Nenhum modelo."
          // sem um aparelho escolhido, os modelos de vários aparelhos se misturam: mostra de qual é cada um
          detalhe={sel.aparelhos && !todos.modelos ? null : (x) => nomeDe(c.aparelhos, x.aparelhoId)} />
      </div>
    </section>
  );
}

// Uma coluna do catálogo: título com total, campo de adicionar e lista rolável.
// `onSel` ausente = itens não selecionáveis (coluna de modelos).
// `todos` = { ligado, onClick } mostra o botão "Todos"/"Filtrar" no cabeçalho; `detalhe(x)` = texto cinza após o nome.
function Coluna({ titulo, chave, itens, sel, onSel, conta, detalhe, todos, placeholder, bloqueado, onAdd, onExcluir, vazio = "Vazio." }) {
  const [texto, setTexto] = useState("");
  // itens com animação: os que entram (filtro, seleção, novo cadastro) deslizam; os que saem encolhem
  const lista = useComSaida(itens, (x) => x.id);
  function enviar(ev) {
    ev.preventDefault();
    const n = texto.trim();
    if (!n) return marcarInvalido(ev.currentTarget.querySelector("input"));
    if (onAdd(chave, n)) setTexto("");
  }
  return (
    <div className="card cad-col">
      <div className="cad-cab">
        <h3>{titulo}</h3>
        {todos && (
          <button type="button" className={`cad-todos ${todos.ligado ? "ligado" : ""}`} onClick={todos.onClick} title={todos.ligado ? "Voltar a filtrar pela seleção" : "Mostrar todos, ignorando a seleção"}>
            {todos.ligado ? "Filtrar" : "Todos"}
          </button>
        )}
        <span className="cad-total">{itens.length}</span>
      </div>
      <form className="cad-add" onSubmit={enviar}>
        <input placeholder={placeholder} disabled={bloqueado} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label={`Adicionar ${titulo.toLowerCase()}`} />
        <button type="submit" disabled={bloqueado} title="Adicionar" aria-label="Adicionar">+</button>
      </form>
      <div className="cad-lista">
        {lista.length ? (
          lista.map(({ item: x, saindo }, i) => (
            <div key={x.id} className={`cad-item ${classeItem(saindo, i)} ${onSel && same(sel, x.id) ? "ativo" : ""} ${onSel ? "clicavel" : ""}`}
              role={onSel ? "button" : undefined} tabIndex={onSel ? 0 : undefined} aria-pressed={onSel ? same(sel, x.id) : undefined}
              onClick={onSel ? () => onSel(chave, x.id) : undefined}
              onKeyDown={onSel ? (ev) => { if ((ev.key === "Enter" || ev.key === " ") && ev.target === ev.currentTarget) { ev.preventDefault(); onSel(chave, x.id); } } : undefined}>
              <span className="cad-nome">{x.nome}{detalhe && <span className="cad-detalhe"> · {detalhe(x)}</span>}</span>
              {conta && <span className="cad-conta">{conta(x)}</span>}
              <button type="button" className="cad-x" title={`Excluir ${x.nome}`} aria-label={`Excluir ${x.nome}`} onClick={(ev) => { ev.stopPropagation(); onExcluir(chave, x); }}>×</button>
            </div>
          ))
        ) : (
          <div className="mudo cad-vazio an-entra">{vazio}</div>
        )}
      </div>
    </div>
  );
}
