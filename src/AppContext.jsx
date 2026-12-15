import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { KEY } from "./constants.js";
import { carregar, salvarLocal } from "./lib/model.js";
import { baixarBackup } from "./lib/backup.js";
import { iso } from "./lib/utils.js";
import Dialog from "./components/Dialog.jsx";

// Contexto global: guarda o banco de dados (db) e as ferramentas usadas por todas as telas
// (salvar alterações, mostrar mensagens, pedir confirmação, imprimir, exportar backup).
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const inicial = useRef(null);
  if (inicial.current === null) inicial.current = carregar();

  const [db, setDb] = useState(inicial.current.db);
  const dbRef = useRef(db); // sempre aponta para o banco mais recente (útil em funções assíncronas)
  const [toast, setToast] = useState(inicial.current.aviso ? { texto: inicial.current.aviso.texto, erro: inicial.current.aviso.erro } : { texto: "", erro: false });
  const timer = useRef(null);

  // Mostra uma mensagem no topo. Mensagens normais somem em 6 s e erros em 10 s (mais tempo para ler).
  // Os tempos precisam bater com a animação "aviso-sai" em estilo.css.
  const msg = useCallback((texto, erro = false) => {
    setToast({ texto, erro, n: Date.now() });
    clearTimeout(timer.current);
    if (texto) timer.current = setTimeout(() => setToast({ texto: "", erro: false }), erro ? 10000 : 6000);
  }, []);

  // Altera o banco de forma segura:
  //  1) copia o banco; 2) deixa a função `fn` alterar a cópia; 3) se `fn` devolver { erro } ou { cancelar }, descarta;
  //  4) senão, atualiza a tela e grava no navegador. Devolve o que `fn` devolveu.
  const update = useCallback(
    (fn) => {
      const rascunho = structuredClone(dbRef.current);
      const r = fn(rascunho);
      if (r && (r.erro || r.cancelar)) return r;
      dbRef.current = rascunho;
      setDb(rascunho);
      if (!salvarLocal(rascunho)) msg("Não foi possível salvar no navegador (armazenamento cheio ou bloqueado). Exporte um backup agora.", true);
      return r;
    },
    [msg],
  );

  const getDb = useCallback(() => dbRef.current, []);

  // Substitui o banco inteiro (importação, dados de exemplo)
  const substituir = useCallback(
    (novo) => {
      dbRef.current = novo;
      setDb(novo);
      if (!salvarLocal(novo)) msg("Não foi possível salvar no navegador. Exporte um backup agora.", true);
    },
    [msg],
  );

  // Se outra aba do mesmo navegador alterar os dados, recarrega para não sobrescrever com dados velhos
  useEffect(() => {
    const f = (ev) => {
      if (ev.key === KEY) {
        const novo = carregar().db;
        dbRef.current = novo;
        setDb(novo);
      }
    };
    window.addEventListener("storage", f);
    return () => window.removeEventListener("storage", f);
  }, []);

  const exportar = useCallback(() => {
    baixarBackup(dbRef.current);
    update((d) => {
      d.config.ultimoBackupEm = iso();
    });
    msg("Backup exportado.");
  }, [update, msg]);

  // ---------- confirmação (devolve uma Promise) ----------
  const [conf, setConf] = useState(null);
  const confirmar = useCallback((opts) => new Promise((resolve) => setConf({ opts, resolve })), []);
  const responder = (r) => {
    conf?.resolve(r);
    setConf(null);
  };

  // ---------- impressão ----------
  // Mostra o conteúdo na área #print (só visível na impressão) e abre a janela de impressão do navegador.
  const [job, setJob] = useState(null);
  const imprimir = useCallback((titulo, conteudo) => setJob({ titulo, conteudo }), []);
  const jaImpresso = useRef(null); // evita abrir a impressão duas vezes (o React em modo dev roda o efeito 2x)
  useEffect(() => {
    if (!job) return;
    const antes = document.title;
    document.title = job.titulo;
    const fim = () => {
      document.title = antes;
      setJob(null);
    };
    window.addEventListener("afterprint", fim, { once: true });
    if (jaImpresso.current !== job) {
      jaImpresso.current = job;
      window.print();
    }
    return () => window.removeEventListener("afterprint", fim);
  }, [job]);

  const valor = { db, update, getDb, substituir, msg, toast, confirmar, imprimir, exportar };
  return (
    <Ctx.Provider value={valor}>
      {children}
      <div id="print">{job?.conteudo}</div>
      <Dialog aberto={!!conf} onFechar={() => conf && responder({ ok: false, marcado: false })}>
        {conf && <ConfirmarCorpo opts={conf.opts} onResponder={responder} />}
      </Dialog>
    </Ctx.Provider>
  );
}

function ConfirmarCorpo({ opts, onResponder }) {
  const { titulo, texto, ok = "Confirmar", perigo = false, extra = null } = opts;
  const [marcado, setMarcado] = useState(extra ? extra.marcado : false);
  return (
    <div className="dlg">
      <h3>{titulo}</h3>
      <div>{texto}</div>
      {extra && (
        <label className="linha" style={{ marginTop: 12, color: "var(--texto)" }}>
          <input type="checkbox" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} style={{ width: "auto", minHeight: 0 }} />
          <span>{extra.rotulo}</span>
        </label>
      )}
      <div className="rodape">
        {/* Cancelar é o botão em foco: apertar Enter não confirma sem querer */}
        <button type="button" autoFocus onClick={() => onResponder({ ok: false, marcado: false })}>
          Cancelar
        </button>
        <button type="button" className={perigo ? "perigo" : "primario"} onClick={() => onResponder({ ok: true, marcado })}>
          {ok}
        </button>
      </div>
    </div>
  );
}
