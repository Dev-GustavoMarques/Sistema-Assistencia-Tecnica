import { resumoEquip } from "../lib/anotacoes.js";

// Bloco "Resumo" de um equipamento: aparelho, defeito, diagnóstico, acessórios e entrada.
// Aparece nos cards da lista de OS quando o botão "Resumo" está ligado e nos cards de OS da aba Anotações.
// Duas colunas no computador (rótulo | valor); no celular o rótulo fica em cima do valor (CSS .na-resumo).
export default function ResumoOS({ o, e }) {
  const r = resumoEquip(o, e);
  const linhas = [
    ["Aparelho", r.aparelho],
    ["Defeito", r.defeito],
    ["Diagnóstico", r.diagnostico],
    ["Acessórios", r.acessorios],
    ["Entrada", r.entrada],
  ];
  return (
    <dl className="na-resumo">
      {linhas.map(([rotulo, valor]) => (
        <div key={rotulo} className="na-linha">
          <dt>{rotulo}</dt>
          {/* campo vazio aparece como "—", apagado, para não parecer que faltou carregar */}
          <dd className={valor ? "" : "na-vazio"}>{valor || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
