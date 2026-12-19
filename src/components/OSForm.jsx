import { useEffect, useRef, useState } from "react";
import Dialog from "./Dialog.jsx";
import EquipForm from "./EquipForm.jsx";
import { Recolhivel, classeItem, useComSaida } from "./animacao.jsx";
import { Interruptor } from "./Campos.jsx";
import { KEY_ZOOM } from "../constants.js";
import GarantiaPDF from "./GarantiaPDF.jsx";
import AvisoRepetido from "./AvisoRepetido.jsx";
import ImpressaoOS from "./impressao/ImpressaoOS.jsx";
import { useApp } from "../AppContext.jsx";
import { aplicarSalvarOS, acharCliente, clientesRepetidos, acharOrdem, definirGarantias, descEq, diasTotais, excluirOS, finalizarOS, reabrirOS, validarFinalizacao, valorFinal } from "../lib/regras.js";
import { equipDoTipo, equipSalvo, formDeOS, novoEquip, paraForm, totalDoFormulario } from "../lib/formOS.js";
import { marcarInvalido } from "../lib/feedback.js";
import { dias, digitos, fmtTel, iso, moeda, norm, same, telValido, uid } from "../lib/utils.js";

// Janela da OS (nova ou existente). `osId` null = nova; `idx` = equipamento que deve abrir expandido.
// `k` muda quando a mesma janela precisa recomeçar do zero (ex.: ao reabrir uma OS finalizada).
export default function OSForm({ aberto, k, osId, idx, tipo, onFechar, onReabrir }) {
  return (
    // "os-dlg": janela mais larga que as outras (900 px), para as informações da OS caberem melhor
    <Dialog aberto={aberto} onFechar={onFechar} className="os-dlg">
      <Corpo key={k} osId={osId} idx={idx} tipo={tipo} onFechar={onFechar} onReabrir={onReabrir} />
    </Dialog>
  );
}

function Corpo({ osId, idx, tipo, onFechar, onReabrir }) {
  const { db, update, getDb, msg, confirmar, imprimir } = useApp();
  // `form` guarda o que está na tela (textos dos campos). Só vai para o banco ao clicar em Salvar.
  const [form, setForm] = useState(() => formDeOS(osId ? acharOrdem(getDb(), osId) : null, idx, tipo));
  const [erro, setErro] = useState("");
  const [cliQ, setCliQ] = useState("");
  const [novoCli, setNovoCli] = useState(null); // null = escondido | { nome, tel }
  const [garantiaPdf, setGarantiaPdf] = useState(null); // null | { osId, i, eids } enquanto a janela de garantia está aberta
  // "Ver OS inteira" (zoom 50%): a escolha fica salva no navegador e vale para as próximas OS.
  // É preferência de tela, não dado da loja: fica fora do banco e do backup.
  const [zoom, setZoom] = useState(() => localStorage.getItem(KEY_ZOOM) === "1");
  function alternarZoom() {
    const z = !zoom;
    setZoom(z);
    try {
      localStorage.setItem(KEY_ZOOM, z ? "1" : "0");
    } catch {
      /* sem espaço no navegador: o zoom só não fica lembrado */
    }
  }
  const lista = useRef(null);

  const os = form.id ? acharOrdem(db, form.id) : null;
  const cliente = acharCliente(db, form.clienteId);
  const total = totalDoFormulario(form.equips);
  const fin = form.fin;

  // ao abrir clicando num equipamento específico, rola até ele
  useEffect(() => {
    if (idx == null) return;
    const t = requestAnimationFrame(() => lista.current?.children[idx]?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(t);
  }, [idx]);

  const setEq = (i, patch) => setForm((f) => ({ ...f, equips: f.equips.map((e, k) => (k === i ? { ...e, ...patch } : e)) }));
  const setTodosAbertos = (v) => setForm((f) => ({ ...f, equips: f.equips.map((e) => ({ ...e, aberto: v })) }));

  // Grava a OS. Devolve a OS salva ou null se houve erro.
  function salvar(fechar = true) {
    setErro("");
    const r = update((d) => aplicarSalvarOS(d, form));
    if (r.erro) {
      if (r.equipIdx != null) setEq(r.equipIdx, { aberto: true });
      setErro(r.erro);
      // destaca o campo com problema (depois de a tela desenhar, pois o equipamento pode ter acabado de abrir)
      const eid = r.equipIdx != null ? form.equips[r.equipIdx]?.eid : null;
      const alvo = /cliente/i.test(r.erro) ? 'dialog[open] input[placeholder^="Buscar cliente"]'
        : eid && /equipamento/i.test(r.erro) ? `#eq${eid}-equipamento`
        : eid && /desconto/i.test(r.erro) ? `#eq${eid}-desconto`
        : eid && /valor/i.test(r.erro) ? `#eq${eid}-valor` : null;
      if (alvo) setTimeout(() => marcarInvalido(document.querySelector(alvo)), 30);
      return null;
    }
    const { os: salva, aviso } = r;
    const abertos = new Map(form.equips.map((f) => [String(f.eid), f.aberto]));
    setForm((f) => ({ ...f, id: salva.id, equips: salva.equipamentos.map((x) => ({ ...paraForm(x), aberto: abertos.get(String(x.eid)) })) }));
    if (fechar) {
      onFechar();
      msg(`OS ${salva.numero} salva.${aviso ? " " + aviso : ""}`, !!aviso);
    } else if (aviso) msg(`OS ${salva.numero} salva. ${aviso}`, true);
    return salva;
  }

  async function finalizar() {
    const salva = salvar(false);
    if (!salva) return;
    const err = validarFinalizacao(salva);
    if (err) return setErro(err);
    const c = acharCliente(getDb(), salva.clienteId),
      soma = salva.equipamentos.reduce((a, e) => a + (valorFinal(e) || 0), 0);
    const r = await confirmar({
      titulo: `Finalizar OS ${salva.numero}?`,
      ok: "Finalizar",
      texto: (
        <>
          <p>{c?.nome}</p>
          <ul>
            {salva.equipamentos.map((e, i) => (
              <li key={e.eid}>
                {salva.equipamentos.length > 1 ? `Equip. ${i + 1}: ` : ""}{descEq(e)} · {e.status} · {moeda(valorFinal(e))}
                {e.status === "Consertado e retirado" && !e.pago ? <> · <strong>pendente</strong></> : null}
              </li>
            ))}
          </ul>
          <p>Total: <strong>{moeda(soma)}</strong></p>
          <p className="mudo">Vai para “OS finalizadas”, em cinza, e os dias totais congelam.</p>
        </>
      ),
    });
    if (!r.ok) return;
    update((d) => finalizarOS(d, salva.id));
    onFechar();
    msg(`OS ${salva.numero} finalizada.`);
  }

  async function reabrir() {
    const r = await confirmar({
      titulo: `Reabrir OS ${os.numero}?`,
      ok: "Reabrir",
      texto: <p className="mudo">Volta para “OS em aberto”. Os dias neste status de cada equipamento recomeçam em zero.</p>,
    });
    if (!r.ok) return;
    update((d) => reabrirOS(d, os.id));
    msg(`OS ${os.numero} reaberta.`);
    onReabrir(os.id); // o App troca para a aba "OS em aberto" e reabre a OS já destravada
  }

  async function excluir() {
    const tem = os.equipamentos.some((e) => e.insumos.length > 0 || (e.produtos || []).length > 0);
    const r = await confirmar({
      titulo: `Excluir OS ${os.numero}?`,
      ok: "Excluir",
      perigo: true,
      texto: (
        <>
          <p>{cliente?.nome} · {os.equipamentos.map(descEq).join(" + ")}</p>
          <p className="mudo">Não dá para desfazer. O número {os.numero} não será reaproveitado.</p>
        </>
      ),
      extra: tem ? { rotulo: "Devolver os insumos/produtos ao estoque", marcado: true } : null,
    });
    if (!r.ok) return;
    update((d) => excluirOS(d, os.id, tem && r.marcado));
    onFechar();
    msg(`OS ${os.numero} excluída.`);
  }

  function pdf(tipo, i) {
    const salva = fin ? os : salvar(false); // OS finalizada não é regravada; imprime como está
    if (!salva) return;
    // no PDF de saída, escolhe-se a garantia dos equipamentos consertados antes de imprimir
    const doPdf = i == null ? salva.equipamentos : [salva.equipamentos[i]];
    const consertados = doPdf.filter((e) => e.status === "Consertado e retirado");
    if (tipo === "saida" && consertados.length) return setGarantiaPdf({ osId: salva.id, i, eids: consertados.map((e) => e.eid) });
    imprimirOS(salva.id, tipo, i);
  }

  function imprimirOS(osId, tipo, i) {
    const o = acharOrdem(getDb(), osId);
    const c = acharCliente(getDb(), o.clienteId);
    imprimir(`OS-${o.numero}-${tipo}${i != null ? "-eq" + (i + 1) : ""}-${(c?.nome || "cliente").replace(/\s+/g, "-")}`, <ImpressaoOS db={getDb()} o={o} tipo={tipo} idx={i} />);
  }

  function confirmarGarantia(mapa) {
    const g = garantiaPdf;
    setGarantiaPdf(null);
    update((d) => {
      definirGarantias(d, g.osId, mapa);
    });
    imprimirOS(g.osId, "saida", g.i);
  }

  async function removerEquip(i) {
    const f = form.equips[i];
    if (equipSalvo(os, f.eid)) {
      const velho = equipSalvo(os, f.eid);
      const temEstorno = velho.insumos.length || (velho.produtos || []).length;
      const r = await confirmar({
        titulo: `Remover equipamento ${i + 1}?`,
        ok: "Remover",
        perigo: true,
        texto: (
          <>
            <p>{descEq(f)}</p>
            <p className="mudo">Só vale ao salvar a OS.{temEstorno ? " Os insumos/produtos dele voltam ao estoque (estorno)." : ""}</p>
          </>
        ),
      });
      if (!r.ok) return;
    }
    setForm((fm) => ({ ...fm, equips: fm.equips.filter((_, k) => k !== i) }));
  }

  // remove um insumo ou produto da lista do equipamento (pede confirmação se já estava salvo)
  async function removerItem(i, tipo, x) {
    const f = form.equips[i],
      campo = tipo === "insumo" ? "insumos" : "produtos",
      idKey = tipo === "insumo" ? "insumoId" : "produtoId";
    if (equipSalvo(os, f.eid)?.[campo].some((y) => same(y[idKey], x[idKey]))) {
      const r = await confirmar({
        titulo: `Remover ${tipo}?`,
        ok: "Remover",
        perigo: true,
        texto: (
          <>
            <p>{x.nome} · {x.quantidade}</p>
            <p className="mudo">Ao salvar, a quantidade volta ao estoque{tipo === "produto" ? " de produtos" : ""} (estorno).</p>
          </>
        ),
      });
      if (!r.ok) return;
    }
    setEq(i, { [campo]: f[campo].filter((y) => y !== x) });
  }

  // ---------- cliente ----------
  const q = norm(cliQ),
    qd = digitos(cliQ);
  const resultados = q || qd ? db.clientes.filter((c) => norm(c.nome).includes(q) || (qd && digitos(c.telefone).includes(qd))).slice(0, 6) : [];

  async function cadastrarCliente() {
    const nome = novoCli.nome.trim(),
      tel = fmtTel(novoCli.tel);
    if (!nome || !telValido(tel)) return setErro("Informe nome e telefone com DDD: (xx) xxxxx-xxxx.");
    // nome ou telefone iguais aos de outro cliente: pede confirmação antes de criar
    const rep = clientesRepetidos(getDb().clientes, nome, tel);
    if (rep.length) {
      const r = await confirmar({ titulo: "Cliente já cadastrado?", ok: "Criar mesmo assim", texto: <AvisoRepetido repetidos={rep} /> });
      if (!r.ok) return;
    }
    const c = { id: uid(), nome, telefone: tel, criadoEm: iso() };
    update((d) => {
      d.clientes.push(c);
    });
    setForm((f) => ({ ...f, clienteId: c.id }));
    setNovoCli(null);
    setErro("");
  }

  // animações: resultados da busca de cliente e equipamentos entram e saem deslizando
  const resAnim = useComSaida(resultados, (c) => c.id);
  const equipsAnim = useComSaida(form.equips, (e) => e.eid);
  // "+ Novo cliente": guarda o último texto para o bloco não esvaziar enquanto recolhe
  const ultimoCli = useRef({ nome: "", tel: "" });
  if (novoCli) ultimoCli.current = novoCli;
  const cliForm = novoCli || ultimoCli.current;

  return (
    // "Ver OS inteira" reduz a janela da OS para 50% (CSS zoom), para ver tudo de uma vez sem rolar
    // (a classe of-zoom50 só tem efeito no computador; ver estilo.css)
    <div className={`dlg ${zoom ? "of-zoom50" : ""}`}>
      {/* título grande só com o número: na OS nova, é o número que ela vai receber ao salvar */}
      <h3 className="of-titulo">
        OS {os ? os.numero : db.config.proximoNumero}
        <button type="button" className={`pequeno of-zoom ${zoom ? "ligado" : ""}`} aria-pressed={zoom} onClick={alternarZoom} title="Mostra a OS inteira em 50% (só no computador)">
          {zoom ? "⤡ Tamanho normal" : "⤢ Ver OS inteira"}
        </button>
      </h3>
      <div className="linha" style={{ marginBottom: 4 }}>
        {os && <span className="mudo" style={{ fontStyle: "italic" }}>{os.finalizada ? `Finalizada · a OS durou ${dias(diasTotais(os))}` : `OS com ${dias(diasTotais(os))}`}</span>}
      </div>
      {form.equips.length > 1 && (
        <div className="linha" style={{ marginBottom: 4 }}>
          <button type="button" className="pequeno" onClick={() => setTodosAbertos(true)}>Expandir todos os equipamentos</button>
          <button type="button" className="pequeno" onClick={() => setTodosAbertos(false)}>Recolher todos</button>
        </div>
      )}

      <fieldset disabled={fin}>
        <label>Cliente</label>
        {cliente ? (
          <div className="sel">
            <strong>{cliente.nome}</strong> · {cliente.telefone}{" "}
            {!fin && <button type="button" className="pequeno" style={{ float: "right" }} onClick={() => setForm((f) => ({ ...f, clienteId: null }))}>Trocar</button>}
          </div>
        ) : (
          // a busca entra deslizando (ex.: depois de clicar em "Trocar")
          <div className="an-entra">
            <input placeholder="Buscar cliente por nome ou telefone…" autoComplete="off" value={cliQ} onChange={(e) => setCliQ(e.target.value)} />
            <div className="res">
              {resAnim.map(({ item: c, saindo }) => (
                <button type="button" key={c.id} className={saindo ? "an-sai" : ""} onClick={() => setForm((f) => ({ ...f, clienteId: c.id }))}>{c.nome} · {c.telefone}</button>
              ))}
              {!resAnim.length && cliQ.trim() && <div className="mudo" style={{ fontSize: 13, marginTop: 4 }}>Nenhum cliente encontrado.</div>}
            </div>
            <button type="button" className="pequeno" style={{ marginTop: 6 }} onClick={() => setNovoCli((n) => (n ? null : { nome: "", tel: "" }))}>+ Novo cliente</button>
            {/* cadastro rápido de cliente: expande e recolhe animando */}
            <Recolhivel aberto={!!novoCli} desmontar>
              <div className="grid3" style={{ paddingTop: 6 }}>
                <input placeholder="Nome" value={cliForm.nome} onChange={(e) => setNovoCli({ ...cliForm, nome: e.target.value })} />
                <input inputMode="numeric" maxLength={15} placeholder="(11) 98888-7777" value={cliForm.tel} onChange={(e) => setNovoCli({ ...cliForm, tel: fmtTel(e.target.value) })} />
                <button type="button" onClick={cadastrarCliente}>Cadastrar</button>
              </div>
            </Recolhivel>
          </div>
        )}
        {/* acessórios (vale para a OS toda) ocupam metade da largura; ao lado fica o "já pagou".
            O "já pagou" daqui vale para todos os equipamentos: marcado quando todos estão pagos.
            Com mais de um equipamento, cada um também tem o seu, dentro do bloco dele. */}
        <div className="of-acess">
          <div>
            <label htmlFor="fAcess">Acessórios deixados</label>
            <input id="fAcess" placeholder="Ex.: carregador, 1 controle" value={form.acessorios} onChange={(e) => setForm((f) => ({ ...f, acessorios: e.target.value }))} />
          </div>
          <div className="of-pago">
            <Interruptor checked={form.equips.length > 0 && form.equips.every((x) => x.pago)} onChange={(v) => setForm((f) => ({ ...f, equips: f.equips.map((x) => ({ ...x, pago: v })) }))}>
              Já foi pago
            </Interruptor>
          </div>
        </div>
      </fieldset>

      <label style={{ marginTop: 10 }}>Equipamentos</label>
      <div ref={lista}>
        {/* equipamento adicionado entra deslizando; o removido encolhe e some.
            O que está saindo fica só de enfeite (sem cliques) e não tem posição no formulário. */}
        {equipsAnim.map(({ item: e, saindo }, k) => {
          const i = saindo ? k : form.equips.indexOf(e);
          return (
            <div key={e.eid} className={classeItem(saindo)} inert={saindo || undefined}>
              <EquipForm
                db={db}
                e={e}
                i={i}
                total={form.equips.length}
                fin={fin}
                salvo={equipSalvo(os, e.eid)}
                podePDF={!!os}
                setEq={setEq}
                msg={msg}
                onErro={setErro}
                onAlternar={() => setEq(i, { aberto: e.aberto === false })}
                onRemoverEquip={() => removerEquip(i)}
                onRemoverItem={(tipo, x) => removerItem(i, tipo, x)}
                onPdf={(tipo) => pdf(tipo, i)}
              />
            </div>
          );
        })}
      </div>
      {!fin && (
        <button type="button" className="pequeno" style={{ marginTop: 10 }} onClick={() => setForm((f) => ({ ...f, equips: [...f.equips, f.equips[0]?.atalhos ? equipDoTipo("controle") : novoEquip()] }))}>
          + Adicionar outro equipamento
        </button>
      )}

      <div style={{ marginTop: 12, fontWeight: 700 }}>{total != null ? `Total da OS: ${moeda(total)}` : ""}</div>
      <div className="erro">{erro}</div>
      <div className="rodape">
        {os && <button type="button" onClick={() => pdf("entrada")}>PDF de entrada</button>}
        {os && <button type="button" onClick={() => pdf("saida")}>PDF de saída</button>}
        {os && <button type="button" className="perigo" onClick={excluir}>Excluir</button>}
        {fin && <button type="button" onClick={reabrir}>Reabrir</button>}
        {os && !fin && <button type="button" onClick={finalizar}>Finalizar</button>}
        <button type="button" onClick={onFechar}>Fechar</button>
        {!fin && <button type="button" className="primario" onClick={() => salvar(true)}>Salvar</button>}
      </div>
      <GarantiaPDF aberto={!!garantiaPdf} os={garantiaPdf ? acharOrdem(db, garantiaPdf.osId) : null} eids={garantiaPdf?.eids || []} onConfirmar={confirmarGarantia} onFechar={() => setGarantiaPdf(null)} />
    </div>
  );
}
