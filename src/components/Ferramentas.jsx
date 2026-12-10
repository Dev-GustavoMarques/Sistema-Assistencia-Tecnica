import Dialog from "./Dialog.jsx";
import { LINKS } from "../constants.js";

// Janela com links úteis (abrem em outra aba). Para incluir mais, edite LINKS em constants.js.
export default function Ferramentas({ aberto, onFechar }) {
  return (
    <Dialog aberto={aberto} onFechar={onFechar}>
      <div className="dlg">
        <h3>Ferramentas</h3>
        <div>
          {LINKS.map((l) => (
            <a key={l.url} className="link" href={l.url} target="_blank" rel="noopener noreferrer">
              {l.nome} ↗
            </a>
          ))}
        </div>
        <p className="nota">Os links abrem em outra aba e precisam de internet (o resto do sistema funciona offline).</p>
        <div className="rodape">
          <button type="button" onClick={onFechar}>Fechar</button>
        </div>
      </div>
    </Dialog>
  );
}
