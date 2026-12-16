import { Select } from "./Campos.jsx";

// Select "Todos os equipamentos" com duas listas: tipos (Console, Controle...) e aparelhos
// (PlayStation 5...). `opcoes` vem de equipamentosConhecidos() em lib/regras.js.
// Usado na lista de OS e na aba Avisos.
export default function FiltroEquip({ opcoes, value, onChange, ...resto }) {
  const grupo = (g) => opcoes.filter((x) => x[2] === g).map(([k, n]) => <option key={k} value={k}>{n}</option>);
  const tipos = grupo("tipo"),
    aparelhos = grupo("aparelho");
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} {...resto}>
      <option value="">Todos os equipamentos</option>
      {tipos.length > 0 && <optgroup label="Tipo">{tipos}</optgroup>}
      {aparelhos.length > 0 && <optgroup label="Aparelho">{aparelhos}</optgroup>}
    </Select>
  );
}
