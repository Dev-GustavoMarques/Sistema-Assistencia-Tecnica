import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { itensQueSairam, mesclarSaindo } from "../lib/animacao.js";

// Peças reutilizáveis de animação. As classes de CSS (prefixo an-) ficam em estilo.css.

// Tempo das animações de saída (ms). Igual às durações do CSS (.an-sai e .an-rec).
export const DURACAO_SAIDA = 220;

// ---------- lista com saída animada ----------
// Recebe a lista atual e devolve [{ item, k, saindo }]: os itens que acabaram de sair continuam
// por DURACAO_SAIDA ms com `saindo: true` (a tela põe a classe "an-sai" neles) e depois somem.
// `limite`: se sair mais que isso de uma vez (ex.: busca que troca a lista toda), não anima a saída,
// para não pesar com listas grandes.
export function useComSaida(itens, chave, limite = 40) {
  const anteriores = useRef(itens);
  const [saindo, setSaindo] = useState([]);
  // assinatura da lista: muda só quando entra, sai ou troca de ordem algum item
  const assinatura = itens.map((x) => String(chave(x))).join("|");
  // useLayoutEffect: marca a saída antes de o navegador desenhar, para o item não piscar
  useLayoutEffect(() => {
    const sairam = itensQueSairam(anteriores.current, itens, chave);
    anteriores.current = itens;
    if (!sairam.length || sairam.length > limite) return;
    setSaindo((s) => [...s.filter((x) => !sairam.some((y) => y.k === x.k)), ...sairam]);
    const t = setTimeout(() => setSaindo((s) => s.filter((x) => !sairam.some((y) => y.k === x.k))), DURACAO_SAIDA);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinatura]);
  return mesclarSaindo(itens, saindo, chave);
}

// Classe para cada item de uma lista animada: entra deslizando; ao sair, encolhe e some.
// `i` = posição: só os primeiros 40 animam a entrada (listas longas não ficam pesadas).
export const classeItem = (saindo, i = 0) => (saindo ? "an-sai" : i < 40 ? "an-entra" : "");

// ---------- bloco que expande e recolhe ----------
// Anima a altura (de 0 até o tamanho do conteúdo) ao abrir e fechar.
// `desmontar`: tira o conteúdo da tela depois de fechar (para listas pesadas); sem ele, o conteúdo
// continua montado e só fica escondido (mantém o que foi digitado). Fechado, fica `inert`: o Tab não entra.
export function Recolhivel({ aberto, desmontar = false, className = "", children }) {
  const [montado, setMontado] = useState(aberto);
  useEffect(() => {
    if (aberto) return setMontado(true);
    if (!desmontar) return;
    const t = setTimeout(() => setMontado(false), DURACAO_SAIDA + 40);
    return () => clearTimeout(t);
  }, [aberto, desmontar]);
  // ao montar já aberto (ex.: equipamento novo), "aberto" entra um quadro depois, para a abertura animar
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setVisivel(aberto));
    return () => cancelAnimationFrame(id);
  }, [aberto]);
  // "livre": terminou de abrir. Só então o conteúdo pode passar da borda (listas suspensas dentro dele);
  // durante a animação ele fica cortado, senão apareceria inteiro antes da hora.
  const [livre, setLivre] = useState(false);
  useEffect(() => {
    if (!aberto) return setLivre(false);
    // reserva: se a transição não disparar (bloco escondido, aba trocada), libera mesmo assim
    const t = setTimeout(() => setLivre(true), DURACAO_SAIDA + 120);
    return () => clearTimeout(t);
  }, [aberto]);
  return (
    <div
      className={`an-rec ${visivel && aberto ? "aberto" : ""} ${livre ? "livre" : ""} ${className}`}
      inert={!aberto}
      onTransitionEnd={(ev) => ev.target === ev.currentTarget && aberto && setLivre(true)}
    >
      <div className="an-rec-dentro">{montado || !desmontar ? children : null}</div>
    </div>
  );
}

// ---------- campo preenchido sozinho ----------
// Faz o campo piscar em azul quando o valor muda sem a pessoa digitar nele (ex.: escolher o aparelho
// preenche equipamento e marca; o leitor de controle preenche série e cor).
// Uso: const p = usePiscaAuto(valor); <input ref={p.ref} onChange={(ev) => { p.digitou(ev.target.value); ... }} />
export function usePiscaAuto(valor) {
  const ref = useRef(null);
  const ultimo = useRef(valor); // último valor que veio do próprio campo (ou o inicial)
  useEffect(() => {
    if (valor === ultimo.current) return; // mudança feita no próprio campo: não pisca
    ultimo.current = valor;
    const el = ref.current;
    if (!el || !valor) return; // campo limpo não pisca
    el.classList.remove("an-pisca");
    void el.offsetWidth; // reinicia a animação se ela já estava rodando
    el.classList.add("an-pisca");
  }, [valor]);
  return { ref, digitou: (v) => (ultimo.current = v) };
}

// ---------- lista suspensa (abre e fecha com animação) ----------
// Controla o abrir/fechar das listas de seleção (Select e CampoSugestao):
// - ao fechar, a lista fica mais um instante com a classe "fechando" para a animação de saída;
// - `acima`: abre para cima quando não cabe embaixo (ex.: campo no fim da janela).
export function useSuspensa(refCaixa, duracao = 140) {
  const [estado, setEstado] = useState("fechada"); // "aberta" | "fechando" | "fechada"
  const [acima, setAcima] = useState(false);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  function abrir() {
    clearTimeout(t.current);
    const r = refCaixa.current?.getBoundingClientRect();
    const embaixo = r ? window.innerHeight - r.bottom : 999;
    setAcima(!!r && embaixo < 250 && r.top > embaixo);
    setEstado("aberta");
  }
  function fechar() {
    setEstado((s) => (s === "aberta" ? "fechando" : s));
    clearTimeout(t.current);
    t.current = setTimeout(() => setEstado((s) => (s === "fechando" ? "fechada" : s)), duracao);
  }
  return { aberta: estado === "aberta", montada: estado !== "fechada", fechando: estado === "fechando", acima, abrir, fechar };
}
