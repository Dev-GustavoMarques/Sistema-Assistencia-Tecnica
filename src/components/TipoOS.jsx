import Dialog from "./Dialog.jsx";

// Primeira tela do "+ Nova OS": o usuário escolhe o tipo de equipamento.
// "Geral" abre a OS completa, como sempre foi. Os outros tipos já vêm com o nome do equipamento preenchido;
// por enquanto só o Controle tem atalhos de frases (os demais virão depois).
export const TIPOS_OS = [
  { id: "console", nome: "Console", legenda: "PS5, Xbox, Switch… (em breve: atalhos)" },
  { id: "controle", nome: "Controle", legenda: "seletores rápidos" },
  { id: "notebook", nome: "Notebook", legenda: "em breve: atalhos" },
  { id: "desktop", nome: "Desktop", legenda: "em breve: atalhos" },
  { id: "geral", nome: "Geral", legenda: "OS completa, como hoje" },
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
