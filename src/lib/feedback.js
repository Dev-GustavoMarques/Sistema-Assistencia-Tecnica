// Feedback visual nos campos de texto (as animações ficam em src/estilo.css).
// marcarInvalido: o campo treme e ganha borda vermelha com um X, até a pessoa voltar a digitar.
// marcarOk: o campo pisca em verde com um ✓ por um instante.
export function marcarInvalido(el, { focar = true } = {}) {
  if (!el) return;
  el.classList.remove("invalido");
  void el.offsetWidth; // força o navegador a reiniciar a animação
  el.classList.add("invalido");
  if (focar) {
    el.scrollIntoView?.({ block: "center", behavior: "smooth" });
    el.focus?.({ preventScroll: true });
  }
  const tirar = () => el.classList.remove("invalido");
  el.addEventListener("input", tirar, { once: true });
  el.addEventListener("change", tirar, { once: true });
}

export function marcarOk(el) {
  if (!el) return;
  el.classList.remove("ok-campo");
  void el.offsetWidth;
  el.classList.add("ok-campo");
  setTimeout(() => el.classList.remove("ok-campo"), 1500);
}
