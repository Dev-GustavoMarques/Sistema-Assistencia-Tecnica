import Dialog from "./Dialog.jsx";

// Primeira tela do "+ Nova OS": o usuário escolhe o tipo de equipamento.
// Os tipos já vêm com o nome do equipamento preenchido. Controle e Console têm atalhos de frases;
// Notebook e Desktop ainda não. "Geral" é para equipamentos raros (fora controle, console e computador),
// cujos defeitos fogem do comum: por isso não tem atalhos.
export const TIPOS_OS = [
  { id: "console", nome: "Console", legenda: "PS5, Xbox… seletores rápidos" },
  { id: "controle", nome: "Controle", legenda: "seletores rápidos" },
  { id: "notebook", nome: "Notebook", legenda: "em breve: atalhos" },
  { id: "desktop", nome: "Desktop", legenda: "em breve: atalhos" },
  { id: "geral", nome: "Geral", legenda: "outros equipamentos, sem atalhos" },
];

export default function TipoOS({ aberto, onFechar, onEscolher }) {
  return (
    <Dialog aberto={aberto} onFechar={onFechar} className="at-tipo-dlg">
      <h3 style={{ marginTop: 0 }}>Nova OS: que tipo de equipamento?</h3>
      <div className="at-tipos">
        {TIPOS_OS.map((t) => (
          <button key={t.id} type="button" className="at-tipo" onClick={() => onEscolher(t.id)}>
            <b>{t.nome}</b>
            <span>{t.legenda}</span>
          </button>
        ))}
      </div>
      <div style={{ textAlign: "right", marginTop: 12 }}>
        <button type="button" onClick={onFechar}>Cancelar</button>
      </div>
    </Dialog>
  );
}
