import { useEffect, useRef } from "react";

// Janela modal usando a tag nativa <dialog> do navegador.
// - aberto: controla se a janela está aberta
// - onFechar: chamado quando fecha (botão Esc, clique fora ou fechada pelo código)
// - fecharFora: se true, clicar no fundo escuro fecha a janela
// O conteúdo (children) só existe enquanto a janela está aberta, então o estado interno reinicia a cada abertura.
export default function Dialog({ aberto, onFechar, className, fecharFora = true, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      className={className}
      onClose={onFechar}
      onClick={(e) => {
        if (fecharFora && e.target === ref.current) ref.current.close();
      }}
    >
      {aberto ? children : null}
    </dialog>
  );
}
