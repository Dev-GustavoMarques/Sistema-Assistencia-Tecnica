import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BOTOES_CONTROLE, LADOS } from "../data/frasesControle.js";
import { NOMES_PLATAFORMA } from "../data/frasesConsole.js";
import {
  alternarItem, alternarLado, escolherModelo, alternarBotao, limparBotoes, itemDe, botaoDe, sugestoesDe, todosItens,
  plataformasDoAparelho, plataformaConsole, disponivel, recusasVisiveis, efeitoRecusa, listaPt, atalhosVazio, TIPOS_ATALHOS,
} from "../lib/atalhos.js";
import { Recolhivel, useComSaida, classeItem } from "./animacao.jsx";

// Painel de atalhos de frases da OS de Controle e da OS de Console (o `tipo` diz qual arquivo de frases usar).
// Cada clique já atualiza os campos de texto do equipamento (via setEq).
// Ordem na tela, pensada para ocupar pouco espaço:
//   1. Defeito: os 8 mais comuns + "ver todos".
//   2. Diagnóstico: escondido até marcar um defeito; mostra só o que aquele defeito sugere (+ "ver todos").
//      No Console, as sugestões seguem o campo "Aparelho" (PS4, PS5, Xbox...).
//   3. "Cliente não quer fazer…": fechado; marca as peças que o cliente não quer trocar.
// Itens com Esquerda/Direita, opção de escolha única (K-Silver/TMR, 1 TB, Parado...) ou botões mostram essas
// opções grudadas no botão só depois de marcados. A escolha dos botões (só Controle) abre uma caixa por cima da OS.

// Tempo da animação de fechar a caixa de botões (ms); igual ao "at-caixa-sai" em estilo.css
const FECHAR_CAIXA = 160;

// agrupa itens pelo campo `grupo`, mantendo a ordem do arquivo de frases
function agrupar(itens) {
  const m = new Map();
  itens.forEach((i) => m.set(i.grupo, [...(m.get(i.grupo) || []), i]));
  return [...m];
}
// o que cada tipo mostra (montado uma vez só): defeitos principais, os de "ver todos" e os diagnósticos
const VISTAS = Object.fromEntries(
  TIPOS_ATALHOS.map((tipo) => {
    const itens = todosItens(tipo);
    const defeitos = itens.filter((x) => x.lista === "defeito");
    return [
      tipo,
      {
        principais: defeitos.filter((d) => d.principal),
        extras: defeitos.filter((d) => !d.principal && !d.antigo),
        diagnosticos: itens.filter((x) => x.lista === "diagnostico" && !x.antigo),
      },
    ];
  }),
);

// ---------- peças pequenas (fora do componente, para não serem recriadas a cada clique) ----------

// Botão arredondado que liga/desliga. O "✓" (ou "✕" nas recusas) cresce quando ele é marcado.
function Chip({ ativo, recusado, simbolo = "✓", onClick, children }) {
  return (
    <button type="button" className={`at-chip${ativo ? " ativo" : ""}${recusado ? " recusado" : ""}`} aria-pressed={ativo} onClick={onClick}>
      <span className="at-ok" aria-hidden="true">{simbolo}</span>
      {children}
    </button>
  );
}

// Lista com entrada e saída animadas: quem entra desliza, quem sai encolhe e some
function ListaSaida({ itens, chave, className, children }) {
  const lista = useComSaida(itens, chave);
  return <div className={className}>{lista.map(({ item, k, saindo }, idx) => children(item, k, classeItem(saindo, idx)))}</div>;
}

// Opções grudadas num botão marcado (lados, modelo, botões escolhidos): aparecem e somem animadas
function Anexo({ mostrar, children }) {
  const lista = useComSaida(mostrar ? ["x"] : [], (x) => x);
  return lista.map(({ k, saindo }) => (
    <span key={k} className={`at-anexo ${saindo ? "an-sai" : "an-entra"}`}>
      {children}
    </span>
  ));
}

// Grupo de opções do tipo Esquerda/Direita ou K-Silver/TMR. `riscados` = lados que o cliente recusou.
function Opcoes({ rotulo, opcoes, escolhidos, riscados, onClick }) {
  return (
    <span className="at-opcoes" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`${escolhidos.has(o.id) ? "ativo" : ""}${riscados?.has(o.id) ? " recusado" : ""}`}
          aria-pressed={escolhidos.has(o.id)}
          onClick={() => onClick(o.id)}
        >
          {o.rotulo}
        </button>
      ))}
    </span>
  );
}

// ---------- caixa "Quais botões?" ----------
// Abre por cima da OS, logo abaixo do botão que a chamou (no celular, sobe de baixo da tela).
// Mostra os botões de PlayStation ou de Xbox conforme o campo "Aparelho"; vazio, mostra os dois.
function CaixaBotoes({ item, escolhidos, aparelho, ancora, painel, saindo, onBotao, onLimpar, onFechar }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  // plataformas pelo aparelho + as de botões já escolhidos (para poder desmarcá-los se o aparelho mudou)
  const ids = new Set([...plataformasDoAparelho(aparelho), ...escolhidos.map((b) => botaoDe(b)?.plataforma)]);
  const plats = BOTOES_CONTROLE.filter((p) => ids.has(p.id));

  // posição: embaixo do botão, sem passar da borda direita do painel.
  // `ancora` e `painel` são funções: os elementos só existem depois que a tela é desenhada.
  // Recalcula quando muda a quantidade de plataformas (largura da caixa) e quando a janela muda de tamanho.
  useLayoutEffect(() => {
    const medir = () => {
      const a = ancora()?.getBoundingClientRect();
      const p = painel()?.getBoundingClientRect();
      const c = ref.current;
      if (!a || !p || !c) return;
      const left = Math.max(0, Math.min(a.left - p.left, p.width - c.offsetWidth));
      setPos({ top: a.bottom - p.top + 8, left });
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [ancora, painel, plats.length]);
  // foco na caixa: o Esc fecha só ela (a janela da OS ignora o Esc)
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  // se a caixa abrir perto do fim da janela da OS, rola até ela aparecer inteira.
  // Só depois da animação de entrada: durante ela a caixa está um pouco menor e a conta sairia curta.
  // (no celular ela é fixa embaixo da tela e não precisa)
  const aoTerminarAnimacao = (ev) => {
    const c = ref.current;
    if (ev.target !== c || saindo || getComputedStyle(c).position !== "absolute") return;
    c.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const tecla = (b, forma) => {
    const on = escolhidos.includes(b.id);
    return (
      <button
        key={b.id}
        type="button"
        className={`at-tecla ${forma}${b.cor ? ` cor-${b.cor}` : ""}${b.posicao ? ` at-${b.posicao}` : ""}${on ? " ativo" : ""}`}
        aria-pressed={on}
        title={b.nome}
        aria-label={b.nome}
        onClick={() => onBotao(b.id)}
      >
        {b.simbolo}
      </button>
    );
  };

  return (
    <>
      <div className={`at-fundo${saindo ? " saindo" : ""}`} onClick={onFechar} />
      <div
        ref={ref}
        className={`at-caixa${saindo ? " saindo" : ""}`}
        role="dialog"
        aria-label="Quais botões?"
        tabIndex={-1}
        style={{ top: pos.top, left: pos.left }}
        onKeyDown={(ev) => ev.key === "Escape" && onFechar()}
        onAnimationEnd={aoTerminarAnimacao}
      >
        <div className="at-caixa-topo">
          <b>
            Quais botões? <span className="mudo">· {item.rotulo}</span>
          </b>
          <span className="mudo">{aparelho.trim() ? `Aparelho: ${aparelho.trim()}` : "Aparelho vazio: mostrando os dois"}</span>
        </div>
        <div className="at-plats">
          {plats.map((p) => (
            <div key={p.id} className="at-plat">
              {plats.length > 1 && <div className="at-plat-t">{p.nome}</div>}
              {p.grupos.map((g) => (
                <div key={g.rotulo} className="at-tlinha">
                  <span className="at-trot">{g.rotulo}</span>
                  <div className={g.forma === "cruz" ? "at-cruz" : "at-teclas"}>{g.itens.map((b) => tecla(b, g.forma))}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="at-caixa-pe">
          <span className="mudo">
            {escolhidos.length ? `${escolhidos.length} escolhido(s): ${listaPt(escolhidos.map((b) => botaoDe(b)?.curto || b))}` : "Toque nos botões com defeito"}
          </span>
          <span className="at-caixa-acoes">
            <button type="button" className="pequeno" disabled={!escolhidos.length} onClick={onLimpar}>Limpar</button>
            <button type="button" className="pequeno primario" onClick={onFechar}>Pronto</button>
          </span>
        </div>
      </div>
    </>
  );
}

// ---------- painel ----------
export default function Atalhos({ e, i, setEq, travado, tipo = "controle" }) {
  // OS antigas (ou que mudaram de equipamento) podem não ter atalhos deste tipo: começa vazio,
  // e o primeiro clique grava os atalhos no equipamento
  const at = e.atalhos?.tipo === tipo ? e.atalhos : atalhosVazio(tipo);
  const est = { ...e, atalhos: at };
  const vista = VISTAS[tipo] || VISTAS.controle;
  const item = (id) => itemDe(id, tipo);
  // Console: aparelho do campo "Aparelho" (muda as sugestões e esconde itens de outro console)
  const plat = tipo === "console" ? plataformaConsole(e.aparelho) : "";
  const marcados = at.marcados;
  const ok = (id) => marcados.includes(id);
  // item aparece se é deste aparelho ou se já está marcado (para poder desmarcar)
  const visivel = (x) => disponivel(x, plat) || ok(x.id);
  const [aviso, setAviso] = useState("");
  const [todosDef, setTodosDef] = useState(false);
  const [todosDiag, setTodosDiag] = useState(false);
  // "Cliente não quer fazer" já começa aberto se a OS tiver alguma recusa
  const [recusaAberta, setRecusaAberta] = useState(() => marcados.some((id) => item(id)?.lista === "recusa"));
  const [caixa, setCaixa] = useState(null); // id do defeito com a caixa de botões aberta
  const [caixaSaindo, setCaixaSaindo] = useState(false);
  const painel = useRef(null);
  const ancoras = useRef({}); // botão de cada defeito, para a caixa abrir embaixo dele
  const tCaixa = useRef(null);
  useEffect(() => () => clearTimeout(tCaixa.current), []);
  // a caixa abre embaixo do resumo dos botões; se ele ainda não existir, embaixo do painel inteiro
  const caixaAtual = useRef(null);
  caixaAtual.current = caixa;
  const pegarAncora = useRef(() => ancoras.current[caixaAtual.current] || painel.current).current;
  const pegarPainel = useRef(() => painel.current).current;

  const aplicar = (r) => {
    if (Object.keys(r.patch).length) setEq(i, r.patch);
    setAviso(r.aviso);
  };
  const abrirCaixa = (id) => {
    if (travado) return;
    clearTimeout(tCaixa.current);
    setCaixaSaindo(false);
    setCaixa(id);
  };
  // fecha com animação: a caixa fica mais um instante na tela com a classe "saindo"
  const fecharCaixa = () => {
    setCaixaSaindo(true);
    clearTimeout(tCaixa.current);
    tCaixa.current = setTimeout(() => {
      setCaixa(null);
      setCaixaSaindo(false);
    }, FECHAR_CAIXA);
  };
  const clicarItem = (x) => {
    const vaiMarcar = !ok(x.id);
    aplicar(alternarItem(est, x.id));
    if (x.botoes && vaiMarcar) abrirCaixa(x.id); // "Botão não funciona" já abre a caixa
    if (!vaiMarcar && caixa === x.id) fecharCaixa();
  };

  // Um item com o que estiver grudado nele (lados, modelo, botões). Chamado como função, não como componente.
  const itemChip = (x, k, cls = "") => {
    const on = ok(x.id);
    const ef = efeitoRecusa(at, x);
    const recusa = x.lista === "recusa";
    const botoes = at.botoes?.[x.id] || [];
    return (
      <span key={k ?? x.id} className={`at-par ${cls}`}>
        <Chip ativo={on} recusado={on && ef.total} simbolo={recusa ? "✕" : "✓"} onClick={() => clicarItem(x)}>
          {x.rotulo}
        </Chip>
        {x.lados && (
          <Anexo mostrar={on}>
            <Opcoes rotulo={`Lado de ${x.rotulo}`} opcoes={LADOS} escolhidos={new Set(at.lados?.[x.id] || [])} riscados={on ? ef.lados : null} onClick={(l) => aplicar(alternarLado(est, x.id, l))} />
          </Anexo>
        )}
        {x.modelos && (
          <Anexo mostrar={on}>
            <Opcoes rotulo={`Opção de ${x.rotulo}`} opcoes={x.modelos.map((m) => ({ id: m, rotulo: m }))} escolhidos={new Set([at.modelos?.[x.id]])} onClick={(m) => aplicar(escolherModelo(est, x.id, m))} />
          </Anexo>
        )}
        {x.botoes && (
          <Anexo mostrar={on}>
            <button
              type="button"
              className="at-resumo"
              ref={(el) => el && (ancoras.current[x.id] = el)}
              onClick={() => abrirCaixa(x.id)}
              title="Escolher os botões"
            >
              {botoes.length ? botoes.map((b) => <b key={b}>{botaoDe(b)?.simbolo}</b>) : "escolher botões"}
              <span aria-hidden="true">✎</span>
            </button>
          </Anexo>
        )}
      </span>
    );
  };

  // ---- defeitos ----
  const antigosMarcados = (lista) => marcados.map(item).filter((x) => x?.lista === lista && x.antigo);
  const extrasMarcados = vista.extras.filter((d) => ok(d.id)).length;
  const gruposExtras = agrupar(vista.extras.filter(visivel));

  // ---- diagnósticos: um grupo por defeito marcado, sem repetir sugestão entre grupos ----
  const defeitosMarcados = marcados.map(item).filter((x) => x?.lista === "defeito");
  const mostrados = new Set();
  const gruposDiag = defeitosMarcados
    .map((d) => {
      const ids = sugestoesDe(at, d.id, e.aparelho).filter((g) => !mostrados.has(g));
      ids.forEach((g) => mostrados.add(g));
      return { d, ids };
    })
    .filter((g) => g.ids.length);
  // diagnósticos marcados fora das sugestões (pelo "ver todos" ou de OS antigas)
  const avulsos = marcados.map(item).filter((x) => x?.lista === "diagnostico" && !mostrados.has(x.id));
  const temDiag = defeitosMarcados.length > 0 || avulsos.length > 0;
  const gruposDiagTodos = agrupar(vista.diagnosticos.filter(visivel));

  // ---- recusas ----
  const recusas = recusasVisiveis(at, e.aparelho);
  const nRecusas = marcados.filter((id) => item(id)?.lista === "recusa").length;

  const botaoTodos = (aberto, onClick, texto) => (
    <button type="button" className={`at-todos${aberto ? " aberto" : ""}`} aria-expanded={aberto} onClick={onClick}>
      {texto} <span className="at-seta" aria-hidden="true">▾</span>
    </button>
  );

  return (
    // o painel entra deslizando quando aparece (ex.: ao escolher Controle ou Console no campo Equipamento)
    <div className="at-painel an-entra" ref={painel}>
      {/* 1. defeito */}
      <section className="at-bloco at-def">
        <div className="at-tit">Defeito <span className="at-dica">o que o cliente disse</span></div>
        <div className="at-chips">
          {vista.principais.filter(visivel).map((d) => itemChip(d))}
          {antigosMarcados("defeito").map((d) => itemChip(d))}
          {botaoTodos(todosDef, () => setTodosDef((v) => !v), `${todosDef ? "menos" : "ver todos"}${extrasMarcados && !todosDef ? ` · ${extrasMarcados} marcado(s)` : ""}`)}
        </div>
        <Recolhivel aberto={todosDef}>
          <div className="at-grupos">
            {gruposExtras.map(([g, itens]) => (
              <div key={g}>
                <div className="at-grupo-t">{g}</div>
                <div className="at-chips">{itens.map((d) => itemChip(d))}</div>
              </div>
            ))}
          </div>
        </Recolhivel>
      </section>

      {/* 2. diagnóstico: aparece depois de marcar um defeito */}
      <Recolhivel aberto={temDiag}>
        <section className="at-bloco at-diag">
          <div className="at-tit">
            Diagnóstico{" "}
            <span className="at-dica">
              problema constatado
              {/* Console: avisa para qual aparelho as sugestões foram escolhidas */}
              {NOMES_PLATAFORMA[plat] && <> · sugestões para <b>{NOMES_PLATAFORMA[plat]}</b></>}
            </span>
          </div>
          <ListaSaida itens={gruposDiag} chave={(g) => g.d.id}>
            {(g, k, cls) => (
              <div key={k} className={cls}>
                <div className="at-para">para <b>{g.d.rotulo}</b></div>
                <ListaSaida className="at-chips" itens={g.ids} chave={(id) => id}>
                  {(id, k2, cls2) => itemChip(item(id), k2, cls2)}
                </ListaSaida>
              </div>
            )}
          </ListaSaida>
          {avulsos.length > 0 && (
            <div className="an-entra">
              <div className="at-para">também marcados</div>
              <ListaSaida className="at-chips" itens={avulsos} chave={(x) => x.id}>
                {(x, k, cls) => itemChip(x, k, cls)}
              </ListaSaida>
            </div>
          )}
          {!gruposDiag.length && !avulsos.length && <div className="at-para">Sem sugestão para este defeito. Escolha em "ver todos os diagnósticos".</div>}
          <div className="at-rodape">{botaoTodos(todosDiag, () => setTodosDiag((v) => !v), todosDiag ? "menos" : "ver todos os diagnósticos")}</div>
          <Recolhivel aberto={todosDiag}>
            <div className="at-grupos">
              {gruposDiagTodos.map(([g, itens]) => (
                <div key={g}>
                  <div className="at-grupo-t">{g}</div>
                  <div className="at-chips">{itens.map((d) => itemChip(d, `todos-${d.id}`))}</div>
                </div>
              ))}
            </div>
          </Recolhivel>
        </section>
      </Recolhivel>

      {/* 3. o que o cliente NÃO quer fazer */}
      <div className="at-recusa">
        <button type="button" className={`at-recusa-bt${recusaAberta ? " aberto" : ""}`} aria-expanded={recusaAberta} onClick={() => setRecusaAberta((v) => !v)}>
          <span aria-hidden="true">⊘</span> Cliente não quer fazer…
          {nRecusas > 0 && <span className="at-qtd">{nRecusas}</span>}
        </button>
        <Recolhivel aberto={recusaAberta}>
          <section className="at-bloco at-rec">
            <div className="at-para">
              Marque o que <b>não</b> deve ser trocado (vai para "O que o cliente disse"):
            </div>
            <ListaSaida className="at-chips" itens={recusas} chave={(r) => r.id}>
              {(r, k, cls) => itemChip(item(r.id), k, cls)}
            </ListaSaida>
          </section>
        </Recolhivel>
      </div>

      <ListaSaida itens={aviso ? [aviso] : []} chave={(a) => a}>
        {(a, k, cls) => (
          <div key={k} className={`erro at-aviso ${cls}`} role="status">{a}</div>
        )}
      </ListaSaida>

      {caixa && (
        <CaixaBotoes
          item={item(caixa)}
          escolhidos={at.botoes?.[caixa] || []}
          aparelho={e.aparelho || ""}
          ancora={pegarAncora}
          painel={pegarPainel}
          saindo={caixaSaindo}
          onBotao={(b) => aplicar(alternarBotao(est, caixa, b))}
          onLimpar={() => aplicar(limparBotoes(est, caixa))}
          onFechar={fecharCaixa}
        />
      )}
    </div>
  );
}
