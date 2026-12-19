import { useState } from "react";
import { Select, CampoMoeda, CampoQtd, Interruptor } from "./Campos.jsx";
import { COR_STATUS, GARANTIA_OPCOES, PAGTO, PODE_RETIRAR, STATUS_LISTA } from "../constants.js";
import { acharProduto, descEq, diasStatus, ehProdutoNoEstoque, estaRetirado, juntarStatus, nomeIns, nomeProd, statusBase } from "../lib/regras.js";
import { dias, fmtData, lerInteiro, moeda, ptSort, same } from "../lib/utils.js";
import { lerControleConectado } from "../lib/leitorControle.js";
import Atalhos from "./Atalhos.jsx";
import { tipoDeAtalhos } from "../lib/atalhos.js";
import { dadosDoAparelho, ehConsole, ehControle, sugestoes } from "../lib/catalogo.js";
import CampoSugestao from "./CampoSugestao.jsx";
import { Recolhivel, classeItem, useComSaida, usePiscaAuto } from "./animacao.jsx";

// Bloco de UM equipamento dentro do formulário da OS.
// Props:
//  e        - dados do equipamento no formulário       i      - posição (0, 1, 2...)
//  total    - quantos equipamentos a OS tem             fin    - OS finalizada (campos travados)
//  salvo    - versão já gravada deste equipamento (ou undefined, se é novo)
//  podePDF  - mostra os botões de PDF (só depois de a OS existir)
export default function EquipForm({ db, e, i, total, fin, salvo, podePDF, setEq, onAlternar, onRemoverEquip, onRemoverItem, onPdf, onErro, msg }) {
  const cat = db.catalogo;
  const [insSel, setInsSel] = useState("");
  const [insQtd, setInsQtd] = useState("1");
  const [prodSel, setProdSel] = useState("");
  const [prodQtd, setProdQtd] = useState("1");
  const [lendo, setLendo] = useState(false);

  const cor = fin ? "cinza" : COR_STATUS[e.status] || "nenhuma";
  // status dividido em lista + switch "Retirado" (ver juntarStatus em lib/regras.js)
  const base = statusBase(e.status);
  const retirado = estaRetirado(e.status);
  const podeRetirar = PODE_RETIRAR.includes(base);
  const aberto = e.aberto !== false;
  const hist = salvo && salvo.historicoStatus.length ? [...salvo.historicoStatus].reverse() : [];

  // sugestões dos 4 campos do catálogo, filtradas pelo que já foi digitado (ver lib/catalogo.js)
  const sug = sugestoes(cat, e);
  const controle = ehControle(e);
  const console_ = ehConsole(e); // "console" sozinho é o objeto do navegador
  // painel de atalhos: "controle", "console" ou null (outros equipamentos não têm atalhos)
  const tipoAtalhos = tipoDeAtalhos(e);
  // a lista de insumos mostra só insumos: itens da categoria "Produtos" são revenda e ficam de fora
  const escondidos = db.estoque.filter(ehProdutoNoEstoque).length;
  const grupos = new Map();
  db.estoque.filter((x) => !ehProdutoNoEstoque(x)).sort((a, b) => ptSort(a.nome, b.nome)).forEach((x) => {
    const k = x.categoria || "Sem categoria";
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(x);
  });
  const gruposOrd = [...grupos.entries()].sort((a, b) => ptSort(a[0], b[0]));
  const insEf = insSel || gruposOrd[0]?.[1][0]?.id || "";
  const produtos = [...db.produtos].sort((a, b) => ptSort(a.nome, b.nome));
  const prodEf = prodSel || produtos[0]?.id || "";

  // Aparelho digitado/escolhido: se é um do catálogo, já preenche o tipo e a marca dele
  function mudarAparelho(nome) {
    const d = dadosDoAparelho(cat, nome);
    setEq(i, d ? { aparelho: nome, ...d } : { aparelho: nome });
  }

  function addInsumo() {
    const it = db.estoque.find((x) => same(x.id, insEf)),
      q = lerInteiro(insQtd);
    if (!it) return onErro("Escolha um insumo.");
    if (q === null || q <= 0) return onErro("Quantidade inválida: use um número inteiro maior que zero.");
    onErro("");
    const j = e.insumos.find((x) => same(x.insumoId, it.id));
    setEq(i, { insumos: j ? e.insumos.map((x) => (x === j ? { ...x, quantidade: x.quantidade + q } : x)) : [...e.insumos, { insumoId: it.id, nome: it.nome, quantidade: q }] });
  }
  function addProduto() {
    const it = acharProduto(db, prodEf),
      q = lerInteiro(prodQtd);
    if (!it) return onErro("Escolha um produto.");
    if (q === null || q <= 0) return onErro("Quantidade inválida: use um número inteiro maior que zero.");
    onErro("");
    const j = e.produtos.find((x) => same(x.produtoId, it.id));
    setEq(i, { produtos: j ? e.produtos.map((x) => (x === j ? { ...x, quantidade: x.quantidade + q } : x)) : [...e.produtos, { produtoId: it.id, nome: it.nome, quantidade: q, precoUnit: it.precoVenda }] });
  }

  // Lê serial, cor e modelo da placa de um controle PlayStation ligado por USB (WebHID)
  async function lerControle() {
    setLendo(true);
    try {
      const { modelo, serial, cor, modeloPlaca } = await lerControleConectado();
      const p = { serie: serial };
      // o leitor diz "DualShock 4 (V2)": no catálogo o aparelho é "DualShock 4"
      const aparelho = modelo.replace(/\s*\(V\d\)$/, "");
      if (!(e.aparelho || "").trim()) Object.assign(p, { aparelho }, dadosDoAparelho(cat, aparelho) || {});
      // só sobrescreve se a leitura trouxe valor
      if (cor) p.cor = cor;
      if (modeloPlaca) p.modeloPlaca = modeloPlaca;
      setEq(i, p);
      msg(`Lido: ${modelo}, serial ${serial}${cor ? ", cor " + cor : ""}.`);
    } catch (err) {
      msg(err.message || "Não foi possível ler o controle.", true);
    } finally {
      setLendo(false);
    }
  }

  // campo de texto simples; pisca em azul quando é preenchido sozinho (ex.: leitor de controle)
  const campo = (rotulo, nome) => (
    <CampoAuto id={`eq${e.eid}-${nome}`} rotulo={rotulo} value={e[nome]} onChange={(v) => setEq(i, { [nome]: v })} />
  );
  // número de série também pisca quando o leitor de controle o preenche
  const piscaSerie = usePiscaAuto(e.serie);
  const serie = (style) => (
    <input id={`eq${e.eid}-serie`} ref={piscaSerie.ref} value={e.serie} onChange={(ev) => { piscaSerie.digitou(ev.target.value); setEq(i, { serie: ev.target.value }); }} style={style} />
  );
  // relato e problema piscam quando um atalho acrescenta ou tira uma frase deles
  const piscaRelato = usePiscaAuto(e.relato);
  const piscaProblema = usePiscaAuto(e.problema);
  // listas de produtos e insumos: o item adicionado entra deslizando, o removido encolhe
  const listaProd = useComSaida(e.produtos, (x) => x.produtoId);
  const listaIns = useComSaida(e.insumos, (x) => x.insumoId);

  return (
    <div className={`sel c-${cor}`} style={{ marginTop: 10, borderLeft: "6px solid var(--cor, var(--borda))" }}>
      <div
        className="linha eqh"
        role="button"
        tabIndex={0}
        aria-expanded={aberto}
        onClick={onAlternar}
        onKeyDown={(ev) => { if ((ev.key === "Enter" || ev.key === " ") && ev.target === ev.currentTarget) { ev.preventDefault(); onAlternar(); } }}
      >
        {/* setinha gira ao abrir (CSS .eqh[aria-expanded]) */}
        <span className="seta">▸</span>
        <strong>Equipamento {i + 1}</strong>
        <span className="mudo">{descEq(e) || "(novo)"}</span>
        <span className={`c-${cor}`}><span className="chip">{e.status}</span></span>
        {salvo && !fin && <span className="mudo" style={{ fontSize: 13, fontStyle: "italic" }}>há {dias(diasStatus(salvo))} neste status</span>}
      </div>

      {/* corpo do equipamento: expande e recolhe animando. Continua montado quando fechado,
          para não perder nada do que foi digitado. */}
      <Recolhivel aberto={aberto}>
        <fieldset disabled={fin}>
          {total > 1 && !fin && (
            <div className="linha" style={{ marginTop: 8 }}>
              <button type="button" className="pequeno perigo" onClick={onRemoverEquip}>Remover este equipamento</button>
            </div>
          )}
          {/* 4 níveis do catálogo. São campos de texto com lista de sugestões (CampoSugestao): dá para escolher
              da lista ou digitar algo que ainda não está cadastrado. Cada campo filtra as sugestões do seguinte.
              Em controles, o campo "Modelo" daqui some: o modelo deles é o da placa (campo mais abaixo). */}
          <div className={`eq-cat4 ${controle ? "eq-cat3" : ""}`}>
            <CampoSugestao id={`eq${e.eid}-equipamento`} rotulo="Equipamento" placeholder="Console, Controle…" value={e.equipamento} opcoes={sug.equipamentos} onChange={(v) => setEq(i, { equipamento: v })} />
            <CampoSugestao id={`eq${e.eid}-marca`} rotulo="Marca" value={e.marca} opcoes={sug.marcas} onChange={(v) => setEq(i, { marca: v })} />
            <CampoSugestao id={`eq${e.eid}-aparelho`} rotulo="Aparelho" placeholder="PlayStation 5…" value={e.aparelho} opcoes={sug.aparelhos} onChange={mudarAparelho} />
            {!controle && <CampoSugestao id={`eq${e.eid}-modelo`} rotulo="Modelo" value={e.modelo} opcoes={sug.modelos} onChange={(v) => setEq(i, { modelo: v })} />}
          </div>
          {/* Série, cor e modelo mudam conforme o tipo de equipamento:
              - Controle: série + "Ler controle conectado"; embaixo, Cor e Modelo (o da placa: BDM-030...).
              - Console: só a série (a cor não faz diferença; o modelo é o campo do catálogo, acima).
              - Outros (notebook, desktop...): série e cor lado a lado; o modelo também é o do catálogo. */}
          {controle ? (
            <>
              <label htmlFor={`eq${e.eid}-serie`}>Número de série</label>
              <div className="linha">
                {serie({ flex: 1 })}
                <button type="button" className="pequeno" disabled={lendo} onClick={lerControle} title="Lê dados de um controle PlayStation conectado por USB (só funciona no computador, Chrome ou Edge)">
                  {lendo ? "Conectando..." : "Ler controle conectado"}
                </button>
              </div>
              <div className="grid2">
                {campo("Cor", "cor")}
                <CampoSugestao id={`eq${e.eid}-modeloPlaca`} rotulo="Modelo" placeholder="BDM-030…" value={e.modeloPlaca} opcoes={sug.modelos} onChange={(v) => setEq(i, { modeloPlaca: v })} />
              </div>
            </>
          ) : (
            <div className={console_ ? "" : "grid2"}>
              <div>
                <label htmlFor={`eq${e.eid}-serie`}>Número de série</label>
                {serie()}
              </div>
              {!console_ && campo("Cor", "cor")}
            </div>
          )}
          {/* OS antigas fora de Controle podem ter "Modelo da placa" preenchido: o campo só aparece nelas,
              para o valor não ficar escondido (ele também sai na impressão) */}
          {!controle && e.modeloPlaca && campo("Modelo da placa (campo antigo)", "modeloPlaca")}
          <label>Técnico responsável</label>
          <Select value={e.tecnicoId ?? ""} onChange={(ev) => setEq(i, { tecnicoId: ev.target.value })}>
            <option value="">Sem técnico definido</option>
            {cat.tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </Select>
          {/* atalhos de defeito/diagnóstico só em Controle e Console (a OS Geral não tem) */}
          {tipoAtalhos && <Atalhos key={tipoAtalhos} e={e} i={i} setEq={setEq} travado={fin} tipo={tipoAtalhos} />}
          <label>O que o cliente disse</label>
          <textarea ref={piscaRelato.ref} value={e.relato} onChange={(ev) => { piscaRelato.digitou(ev.target.value); setEq(i, { relato: ev.target.value }); }} />
          <label>Problema constatado</label>
          <textarea ref={piscaProblema.ref} value={e.problema} onChange={(ev) => { piscaProblema.digitou(ev.target.value); setEq(i, { problema: ev.target.value }); }} />
          <label>Serviço realizado</label>
          <textarea value={e.servico} onChange={(ev) => setEq(i, { servico: ev.target.value })} />
          <div className="grid3">
            <div><label>Valor do serviço (R$)</label><CampoMoeda id={`eq${e.eid}-valor`} value={e.valorTxt} onChange={(v) => setEq(i, { valorTxt: v })} /></div>
            <div><label>Desconto (R$)</label><CampoMoeda id={`eq${e.eid}-desconto`} value={e.descontoTxt} onChange={(v) => setEq(i, { descontoTxt: v })} /></div>
            <div>
              <label>Método de pagamento</label>
              <Select value={e.pagamento} onChange={(ev) => setEq(i, { pagamento: ev.target.value })}>
                <option value="">Escolher forma de pagamento</option>
                {PAGTO.map((p) => <option key={p}>{p}</option>)}
              </Select>
            </div>
          </div>

          {/* Produtos e insumos numa seção só, recolhida por padrão (a maioria das OS não usa nenhum) */}
          <details className="eq-itens">
            <summary>
              Produto levado e insumos usados <span className="mudo">{e.produtos.length + e.insumos.length ? `· ${e.produtos.length} produto(s), ${e.insumos.length} insumo(s)` : "(opcional)"}</span>
            </summary>
          <label>Produto levado junto</label>
          <div className="grid3">
            <Select value={prodEf} onChange={(ev) => setProdSel(ev.target.value)}>
              {produtos.length ? produtos.map((x) => <option key={x.id} value={x.id}>{x.nome} · {moeda(x.precoVenda)} (estoque {x.quantidade})</option>) : <option value="">Sem produtos cadastrados (ver Cadastros)</option>}
            </Select>
            <input type="number" min="1" value={prodQtd} onChange={(ev) => setProdQtd(ev.target.value)} />
            <button type="button" onClick={addProduto}>Adicionar produto</button>
          </div>
          {listaProd.length ? listaProd.map(({ item: x, saindo }) => (
            <div className={`lista-item ${classeItem(saindo)}`} key={x.produtoId}>
              <span>{nomeProd(db, x)} · {moeda(x.precoUnit)} cada = {moeda(x.quantidade * x.precoUnit)}</span>
              <span className="linha">
                <CampoQtd style={{ width: 80 }} valor={x.quantidade} onErro={onErro} onConfirmar={(q) => { onErro(""); setEq(i, { produtos: e.produtos.map((y) => (y === x ? { ...y, quantidade: q } : y)) }); }} />
                <button type="button" className="pequeno perigo" onClick={() => onRemoverItem("produto", x)}>Remover</button>
              </span>
            </div>
          )) : <div className="mudo an-entra" style={{ fontSize: 13, marginTop: 4 }}>Nenhum produto.</div>}


          <label>Insumos usados</label>
          <div className="grid3">
            <Select value={insEf} onChange={(ev) => setInsSel(ev.target.value)}>
              {gruposOrd.length ? gruposOrd.map(([k, l]) => (
                <optgroup label={k} key={k}>
                  {l.map((x) => <option key={x.id} value={x.id}>{x.nome} (estoque {x.quantidade}{x.quantidade < x.minimo ? ", baixo" : ""})</option>)}
                </optgroup>
              )) : <option value="">Sem insumos cadastrados</option>}
            </Select>
            <input type="number" min="1" value={insQtd} onChange={(ev) => setInsQtd(ev.target.value)} />
            <button type="button" onClick={addInsumo}>Adicionar insumo</button>
          </div>
          {escondidos ? (
            <div className="mudo" style={{ fontSize: 13, marginTop: 4 }}>
              {escondidos} item(ns) do estoque com categoria "Produtos" não aparecem aqui, porque são produtos de revenda. Na aba Estoque, use "Mover itens de categoria "Produtos" do estoque pra cá".
            </div>
          ) : null}
          {listaIns.length ? listaIns.map(({ item: x, saindo }) => (
            <div className={`lista-item ${classeItem(saindo)}`} key={x.insumoId}>
              <span>{nomeIns(db, x)}</span>
              <span className="linha">
                <CampoQtd style={{ width: 80 }} valor={x.quantidade} onErro={onErro} onConfirmar={(q) => { onErro(""); setEq(i, { insumos: e.insumos.map((y) => (y === x ? { ...y, quantidade: q } : y)) }); }} />
                <button type="button" className="pequeno perigo" onClick={() => onRemoverItem("insumo", x)}>Remover</button>
              </span>
            </div>
          )) : <div className="mudo an-entra" style={{ fontSize: 13, marginTop: 4 }}>Nenhum insumo.</div>}
          </details>

          {/* com mais de um equipamento, cada um tem o seu "já pagou" (com um só, ele fica ao lado dos acessórios, no alto da OS) */}
          {total > 1 && (
            <div style={{ marginTop: 10 }}>
              <Interruptor checked={e.pago} onChange={(v) => setEq(i, { pago: v })}>Cliente já pagou</Interruptor>
            </div>
          )}
          {/* garantia só aparece com "Consertado" e o switch "Retirado" ligado ("Consertado e retirado"): entra e sai expandindo */}
          <Recolhivel aberto={e.status === "Consertado e retirado"} desmontar>
            <>
              <label>Garantia</label>
              <Select value={e.garantiaDias == null ? "" : String(e.garantiaDias)} onChange={(ev) => setEq(i, { garantiaDias: ev.target.value === "" ? null : +ev.target.value })} className="garantia">
                {GARANTIA_OPCOES.map((d) => <option key={d} value={d}>{d} dias{d === 90 ? " (padrão)" : ""}</option>)}
                <option value="">Sem garantia</option>
              </Select>
            </>
          </Recolhivel>

          {/* Status: a lista mostra o status base; o switch "Retirado" grava "… e retirado" (lib/regras.js).
              O switch só liga com Consertado, Recusado ou Sem conserto; trocar entre esses três mantém o switch. */}
          <label>Status</label>
          <div className="tg-status">
            <Select value={base} onChange={(ev) => setEq(i, { status: juntarStatus(ev.target.value, retirado) })}>
              {STATUS_LISTA.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Interruptor checked={retirado} disabled={!podeRetirar} dica={podeRetirar ? "" : "só com Consertado, Recusado ou Sem conserto"} onChange={(v) => setEq(i, { status: juntarStatus(base, v) })}>
              Retirado
            </Interruptor>
          </div>
        </fieldset>

        {hist.length > 0 && (
          <div className="mov" style={{ marginTop: 8 }}>
            Histórico: {hist.map((h) => `${fmtData(h.em)} — ${h.status}${h.nota ? " (" + h.nota + ")" : ""}`).join(" · ")}
          </div>
        )}
        {/* PDF só deste equipamento: só faz sentido quando a OS tem mais de um */}
        {podePDF && total > 1 && (
          <div className="linha" style={{ marginTop: 10 }}>
            <button type="button" className="pequeno" onClick={() => onPdf("entrada")}>PDF de entrada (só este)</button>
            <button type="button" className="pequeno" onClick={() => onPdf("saida")}>PDF de saída (só este)</button>
          </div>
        )}
      </Recolhivel>
    </div>
  );
}

// Campo de texto com rótulo que pisca em azul quando o valor muda sem a pessoa digitar
// (ex.: o leitor de controle preenche série, cor e placa).
function CampoAuto({ id, rotulo, value, onChange }) {
  const p = usePiscaAuto(value);
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} ref={p.ref} value={value} onChange={(ev) => { p.digitou(ev.target.value); onChange(ev.target.value); }} />
    </div>
  );
}
