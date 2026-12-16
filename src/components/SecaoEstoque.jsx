import { classeItem } from "./animacao.jsx";
import { useState } from "react";
import Dialog from "./Dialog.jsx";
import { Select, CampoMoeda } from "./Campos.jsx";
import { useApp } from "../AppContext.jsx";
import { categoriasDe, subcategoriasDe, filtrarItens, nomeExiste } from "../lib/regras.js";
import { moeda, lerInteiro, parseMoeda, maskMoeda, norm, same, uid, iso, fmtData } from "../lib/utils.js";
import { movimentar } from "../lib/regras.js";

// Uma tabela de estoque (insumos OU produtos para revenda). A única diferença entre as duas é o preço de venda.
const CFG = {
  insumo: { chave: "estoque", rotulo: "insumo", Rotulo: "Insumo", busca: "Buscar insumo, categoria ou subcategoria…", usadoEm: "insumos", idUso: "insumoId" },
  produto: { chave: "produtos", rotulo: "produto", Rotulo: "Produto", busca: "Buscar produto, categoria ou subcategoria…", usadoEm: "produtos", idUso: "produtoId" },
};

export default function SecaoEstoque({ tipo, acoes }) {
  const { db, update, msg } = useApp();
  const cfg = CFG[tipo],
    ehProduto = tipo === "produto",
    itens = db[cfg.chave];

  const [busca, setBusca] = useState("");
  const [cat, setCat] = useState("");
  const [sub, setSub] = useState("");
  const [soBaixo, setSoBaixo] = useState(false);
  const [mov, setMov] = useState(null); // id do item sendo movimentado
  const [edit, setEdit] = useState(null);
  const [hist, setHist] = useState(null);
  const [preco, setPreco] = useState(""); // campo de preço do cadastro (controlado por causa da máscara)

  const cats = categoriasDe(itens);
  const temSem = itens.some((i) => !norm(i.categoria));
  const catEf = cat === "__sem" || cats.some(([k]) => k === cat) ? cat : "";

  // subcategorias disponíveis dentro da categoria escolhida
  const subsCat = new Map();
  let semSub = false;
  if (catEf && catEf !== "__sem")
    itens.forEach((i) => {
      if (norm(i.categoria) !== catEf) return;
      const k = norm(i.subcategoria);
      if (k) {
        if (!subsCat.has(k)) subsCat.set(k, i.subcategoria);
      } else semSub = true;
    });
  const mostrarSub = subsCat.size > 0;
  const subEf = mostrarSub && (sub === "__sem" || subsCat.has(sub)) ? sub : "";

  const lista = filtrarItens(itens, { busca, cat: catEf, sub: subEf, soBaixo });
  const baixos = itens.filter((i) => i.quantidade < i.minimo).length;
  const colunas = ehProduto ? 7 : 6;

  function cadastrar(ev) {
    ev.preventDefault();
    const f = new FormData(ev.target),
      nome = String(f.get("nome")).trim(),
      categoria = String(f.get("categoria")).trim(),
      subcategoria = String(f.get("subcategoria")).trim(),
      qtd = lerInteiro(f.get("qtd")),
      min = lerInteiro(f.get("min")),
      precoTxt = ehProduto ? String(f.get("preco")).trim() : "";
    if (!nome) return msg(`Informe o nome do ${cfg.rotulo}.`, true);
    if (qtd === null || min === null) return msg("Use apenas números inteiros, 0 ou maiores.", true);
    const preco = precoTxt === "" ? 0 : parseMoeda(precoTxt);
    if (Number.isNaN(preco)) return msg("Preço inválido.", true);
    if (nomeExiste(itens, nome)) return msg(`Já existe um ${cfg.rotulo} com esse nome.`, true);
    update((d) => {
      const item = { id: uid(), nome, categoria, subcategoria, quantidade: qtd, minimo: min, historico: [] };
      if (ehProduto) item.precoVenda = preco;
      if (qtd > 0) item.historico.push({ data: iso(), tipo: "entrada", quantidade: qtd, motivo: "Estoque inicial", saldo: qtd });
      d[cfg.chave].push(item);
    });
    ev.target.reset();
    setPreco("");
    msg(`${cfg.Rotulo} cadastrado.`);
  }

  return (
    <>
      <div className="linha" style={{ justifyContent: "space-between", marginBottom: 6 }}>
        <div className="resumo" style={{ margin: 0 }}>
          {lista.length} de {itens.length} {cfg.rotulo}(s){baixos ? ` · ${baixos} abaixo do mínimo` : ""}
        </div>
        {acoes}
      </div>
      <details className="card">
        <summary>Novo {cfg.rotulo}</summary>
        <form autoComplete="off" onSubmit={cadastrar}>
          <div className="grid">
            <div><label>Nome</label><input name="nome" maxLength={80} /></div>
            <div><label>Categoria</label><input name="categoria" list={`cats-${tipo}`} maxLength={40} /></div>
            <div><label>Subcategoria</label><input name="subcategoria" list={`subs-${tipo}`} maxLength={40} /></div>
            {ehProduto && (
              <div><label>Preço de venda (R$)</label><CampoMoeda name="preco" value={preco} onChange={setPreco} /></div>
            )}
            <div><label>Quantidade inicial</label><input name="qtd" type="number" inputMode="numeric" min="0" step="1" placeholder="0" /></div>
            <div><label>Quantidade mínima</label><input name="min" type="number" inputMode="numeric" min="0" step="1" placeholder="0" /></div>
          </div>
          <div className="rodape"><button className="primario" type="submit">Cadastrar</button></div>
        </form>
      </details>
      <datalist id={`cats-${tipo}`}>{cats.map(([k, n]) => <option key={k} value={n} />)}</datalist>
      <datalist id={`subs-${tipo}`}>{subcategoriasDe(itens).map((n) => <option key={n} value={n} />)}</datalist>

      <div className={"card barra-est" + (mostrarSub ? " com-sub" : "")}>
        <input type="search" placeholder={cfg.busca} aria-label={cfg.busca} value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select aria-label="Filtrar por categoria" value={catEf} onChange={(e) => { setCat(e.target.value); setSub(""); }}>
          <option value="">Todas as categorias</option>
          {cats.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          {temSem && <option value="__sem">Sem categoria</option>}
        </Select>
        {mostrarSub && (
          <Select aria-label="Filtrar por subcategoria" value={subEf} onChange={(e) => setSub(e.target.value)}>
            <option value="">Todas as subcategorias</option>
            {[...subsCat.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR")).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            {semSub && <option value="__sem">Sem subcategoria</option>}
          </Select>
        )}
        <label className="check"><input type="checkbox" checked={soBaixo} onChange={(e) => setSoBaixo(e.target.checked)} /> Só abaixo do mínimo</label>
      </div>

      <div className="card">
        <table className="lista">
          <thead>
            <tr>
              <th>{cfg.Rotulo}</th><th>Categoria</th><th>Subcategoria</th>
              {ehProduto && <th className="num">Preço</th>}
              <th className="num">Qtd</th><th className="num">Mín</th><th></th>
            </tr>
          </thead>
          <tbody>
            {lista.length ? lista.map((i, k) => {
              const baixo = i.quantidade < i.minimo;
              // linha nova (cadastro, busca, filtro) entra deslizando; linhas de tabela não encolhem, então não há saída animada
              return (
                <tr key={i.id} className={`${baixo ? "baixo" : ""} ${classeItem(false, k)}`}>
                  <td data-label={cfg.Rotulo}><span><strong>{i.nome}</strong>{baixo && <span className="tag">baixo</span>}</span></td>
                  <td data-label="Categoria">{i.categoria || <span className="mudo">—</span>}</td>
                  <td data-label="Subcategoria">{i.subcategoria || <span className="mudo">—</span>}</td>
                  {ehProduto && <td data-label="Preço" className="num">{moeda(i.precoVenda)}</td>}
                  <td data-label="Qtd" className="num">{i.quantidade}</td>
                  <td data-label="Mín" className="num">{i.minimo}</td>
                  <td className="acoes-cel">
                    <button type="button" className="principal" onClick={() => setMov(i.id)}>Movimentar</button>
                    <button type="button" onClick={() => setHist(i.id)}>Histórico</button>
                    <button type="button" onClick={() => setEdit(i.id)}>Editar</button>
                  </td>
                </tr>
              );
            }) : (
              <tr><td colSpan={colunas} className="mudo">{itens.length ? `Nenhum ${cfg.rotulo} corresponde à busca.` : `Nenhum ${cfg.rotulo} cadastrado ainda.`}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog aberto={mov != null} onFechar={() => setMov(null)} className="dlg-estreito">
        {mov != null && <MovForm tipo={tipo} id={mov} onFechar={() => setMov(null)} />}
      </Dialog>
      <Dialog aberto={edit != null} onFechar={() => setEdit(null)} className="dlg-estreito">
        {edit != null && <EditForm tipo={tipo} id={edit} onFechar={() => setEdit(null)} />}
      </Dialog>
      <Dialog aberto={hist != null} onFechar={() => setHist(null)} className="largo">
        {hist != null && <Historico tipo={tipo} id={hist} onFechar={() => setHist(null)} />}
      </Dialog>
    </>
  );
}

// ---------- Movimentar (entrada / saída manual) ----------
function MovForm({ tipo, id, onFechar }) {
  const { db, update, msg } = useApp();
  const cfg = CFG[tipo];
  const item = db[cfg.chave].find((x) => same(x.id, id));
  const [qtd, setQtd] = useState("");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");
  if (!item) return null;

  function registrar(t) {
    const q = lerInteiro(qtd);
    if (!q) return setErro("Informe uma quantidade inteira maior que zero.");
    if (t === "saida" && q > item.quantidade) return setErro(`Saída bloqueada: há apenas ${item.quantidade} em estoque.`);
    update((d) => movimentar(d[cfg.chave].find((x) => same(x.id, id)), t, q, motivo.trim()));
    onFechar();
    msg(`${t === "entrada" ? "Entrada" : "Saída"} de ${q} registrada em ${item.nome}.`);
  }

  return (
    <div className="dlg-corpo">
      <h3>{item.nome}</h3>
      <div className="mudo">Estoque atual: {item.quantidade}</div>
      {/* Enter não registra nada: só os botões Entrada/Saída */}
      <form autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        <label>Quantidade</label>
        <input type="number" inputMode="numeric" min="1" step="1" autoFocus value={qtd} onChange={(e) => setQtd(e.target.value)} />
        <label>Motivo (ex: OS 123)</label>
        <input maxLength={120} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        <div className="erro">{erro}</div>
        <div className="mov-botoes">
          <button type="button" className="entrada" onClick={() => registrar("entrada")}>+ Entrada</button>
          <button type="button" className="saida" onClick={() => registrar("saida")}>− Saída</button>
        </div>
        <button type="button" className="mov-cancelar" onClick={onFechar}>Cancelar</button>
      </form>
    </div>
  );
}

// ---------- Editar / excluir ----------
function EditForm({ tipo, id, onFechar }) {
  const { db, update, msg, confirmar } = useApp();
  const cfg = CFG[tipo],
    ehProduto = tipo === "produto";
  const item = db[cfg.chave].find((x) => same(x.id, id));
  const [nome, setNome] = useState(item?.nome ?? "");
  const [cat, setCat] = useState(item?.categoria ?? "");
  const [sub, setSub] = useState(item?.subcategoria ?? "");
  const [min, setMin] = useState(String(item?.minimo ?? 0));
  const [preco, setPreco] = useState(ehProduto ? maskMoeda(String(item?.precoVenda ?? 0)) : "");
  const [erro, setErro] = useState("");
  if (!item) return null;

  function salvar(ev) {
    ev.preventDefault();
    const n = nome.trim(),
      m = lerInteiro(min);
    if (!n) return setErro("Informe o nome.");
    if (m === null) return setErro("A quantidade mínima deve ser um inteiro, 0 ou maior.");
    const p = preco.trim() === "" ? 0 : parseMoeda(preco);
    if (ehProduto && Number.isNaN(p)) return setErro("Preço inválido.");
    if (nomeExiste(db[cfg.chave], n, item.id)) return setErro(`Já existe outro ${cfg.rotulo} com esse nome.`);
    update((d) => {
      const x = d[cfg.chave].find((y) => same(y.id, id));
      x.nome = n;
      x.categoria = cat.trim();
      x.subcategoria = sub.trim();
      x.minimo = m;
      if (ehProduto) x.precoVenda = p;
    });
    onFechar();
    msg(`${cfg.Rotulo} atualizado.`);
  }

  async function excluir() {
    const em = db.ordens.filter((o) => o.equipamentos.some((e) => (e[cfg.usadoEm] || []).some((x) => same(x[cfg.idUso], item.id)))).map((o) => o.numero);
    const r = await confirmar({
      titulo: `Excluir ${cfg.rotulo}?`,
      ok: "Excluir",
      perigo: true,
      texto: (
        <>
          <p><strong>{item.nome}</strong> e todo o histórico dele. Não dá para desfazer.</p>
          {em.length ? <p className="mudo">Ele aparece nas OS {em.join(", ")}. Elas continuam mostrando o nome, mas, se você tirar o {cfg.rotulo} delas, ele não volta ao estoque.</p> : null}
        </>
      ),
    });
    if (!r.ok) return;
    update((d) => {
      d[cfg.chave] = d[cfg.chave].filter((x) => !same(x.id, id));
    });
    onFechar();
    msg(`${cfg.Rotulo} excluído.`);
  }

  return (
    <div className="dlg-corpo">
      <h3>Editar {cfg.rotulo}</h3>
      <form autoComplete="off" onSubmit={salvar}>
        <label>Nome</label>
        <input maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
        <label>Categoria</label>
        <input list={`cats-${tipo}`} maxLength={40} value={cat} onChange={(e) => setCat(e.target.value)} />
        <label>Subcategoria</label>
        <input list={`subs-${tipo}`} maxLength={40} value={sub} onChange={(e) => setSub(e.target.value)} />
        <label>Quantidade mínima</label>
        <input type="number" inputMode="numeric" min="0" step="1" value={min} onChange={(e) => setMin(e.target.value)} />
        {ehProduto && (<><label>Preço de venda (R$)</label><CampoMoeda value={preco} onChange={setPreco} /></>)}
        <p className="nota">Para alterar a quantidade em estoque, use "Movimentar" (fica registrado no histórico).</p>
        <div className="erro">{erro}</div>
        <div className="rodape">
          <button type="button" className="perigo" onClick={excluir}>Excluir</button>
          <button type="button" onClick={onFechar}>Cancelar</button>
          <button className="primario" type="submit">Salvar</button>
        </div>
      </form>
    </div>
  );
}

// ---------- Histórico do item ----------
function Historico({ tipo, id, onFechar }) {
  const { db } = useApp();
  const item = db[CFG[tipo].chave].find((x) => same(x.id, id));
  if (!item) return null;
  const h = [...item.historico].reverse();
  return (
    <div className="dlg-corpo">
      <h3>Histórico — {item.nome}</h3>
      <div className="hist-wrap">
        <table>
          <thead><tr><th>Data</th><th>Tipo</th><th className="num">Qtd</th><th className="num">Saldo</th><th>Motivo</th></tr></thead>
          <tbody>
            {h.length ? h.map((m, i) => (
              <tr key={i}>
                <td>{fmtData(m.data)}</td>
                <td>{m.tipo === "entrada" ? "Entrada" : "Saída"}</td>
                <td className="num">{m.tipo === "entrada" ? "+" : "-"}{m.quantidade}</td>
                <td className="num">{m.saldo === undefined ? "—" : m.saldo}</td>
                <td>{m.motivo || <span className="mudo">—</span>}</td>
              </tr>
            )) : <tr><td colSpan={5} className="mudo">Sem movimentações.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="rodape"><button type="button" onClick={onFechar}>Fechar</button></div>
    </div>
  );
}
