import { useEffect, useRef, useState } from "react";

// Tempo da animação de fechar, em ms. Precisa bater com a animação "dlg-sai" em estilo.css.
const DURACAO_FECHAR = 180;

// Janela modal usando a tag nativa <dialog> do navegador.
// - aberto: controla se a janela está aberta
// - onFechar: chamado quando o usuário clica no X (ou num botão Fechar/Cancelar do conteúdo)
// A janela só fecha por um botão: clicar no fundo escuro ou apertar Esc não fecha,
// para não perder o que foi digitado por um clique errado.
// Ao fechar, o conteúdo continua na tela durante a animação e só então some.
// O conteúdo (children) não existe com a janela fechada, então o estado interno reinicia a cada abertura.
export default function Dialog({ aberto, onFechar, className, children }) {
  const ref = useRef(null);
  // true do momento em que abre até o fim da animação de fechar
  const [visivel, setVisivel] = useState(false);
  // último conteúdo mostrado com a janela aberta: fica na tela enquanto a animação de fechar roda
  const ultimo = useRef(null);
  if (aberto) ultimo.current = children;

  useEffect(() => {
    const d = ref.current;
    if (aberto) {
      setVisivel(true);
      if (!d.open) d.showModal();
      return;
    }
    if (!d.open) return;
    const fim = () => {
      d.close();
      setVisivel(false);
      ultimo.current = null;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return fim();
    const t = setTimeout(fim, DURACAO_FECHAR);
    return () => clearTimeout(t); // reabriu antes de terminar: cancela o fechamento
  }, [aberto]);

  const fechando = !aberto && visivel;
  const conteudo = aberto ? children : fechando ? ultimo.current : null;

  return (
    <dialog
      ref={ref}
      className={[className, fechando && "dlg-fechando"].filter(Boolean).join(" ")}
      // Esc: o navegador tentaria fechar a janela; impede no keydown e no cancel
      onKeyDown={(e) => {
        if (e.key === "Escape") e.preventDefault();
      }}
      onCancel={(e) => e.preventDefault()}
    >
      <div className="dlg-rolagem">{conteudo}</div>
      {conteudo != null && (
        <button type="button" className="dlg-x" aria-label="Fechar janela" title="Fechar" onClick={onFechar}>
          ✕
        </button>
      )}
    </dialog>
  );
}
