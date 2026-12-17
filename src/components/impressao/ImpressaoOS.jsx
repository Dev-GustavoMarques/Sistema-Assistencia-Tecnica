import { RETIRADOS } from "../../constants.js";
import { acharCliente, dataSaida, modeloDe, totalProdutos, valorFinal } from "../../lib/regras.js";
import { ehControle } from "../../lib/catalogo.js";
import { fmtDia, fmtHora, moeda, numOS, same } from "../../lib/utils.js";

// Comprovantes impressos da OS.
//   tipo "entrada": comprovante de entrada, em duas vias na mesma folha (cliente e interna)
//   tipo "saida":   comprovante de saída com os termos de garantia e os valores
// idx: número do equipamento (para imprimir só um) ou undefined (todos).
// Só aparecem os campos que o sistema tem (endereço, CPF etc. não existem aqui).

const unicos = (lista) => [...new Set(lista.filter(Boolean))];

// Nome da loja (e CNPJ, se cadastrado) no topo
// Se a loja tem logo cadastrada (aba Configurações), ela aparece à esquerda do nome.
function Cabecalho({ loja, cnpj, logo }) {
  return (
    <div className="cp-cab">
      {logo ? <img className="cp-logo" src={logo} alt="" /> : null}
      <span className="cp-loja">{loja}</span>
      {cnpj ? <span className="cp-cnpj">CNPJ {cnpj}</span> : null}
    </div>
  );
}

// Título do comprovante, com hora e data de abertura da OS
function Titulo({ texto, aberta }) {
  return (
    <div className="cp-tit">
      <strong>{texto}</strong>
      <span>Hora: {fmtHora(aberta)} &nbsp; Data: {fmtDia(aberta)}</span>
    </div>
  );
}

function Cliente({ c }) {
  return (
    <div className="cp-lin">
      <span>Cliente: <strong>{c?.nome || "—"}</strong></span>
      <span>Contato: {c?.telefone || "—"}</span>
    </div>
  );
}

// Equipamento, marca, aparelho, modelo, acessórios e série (mais cor e placa quando existirem)
function DadosEquip({ e, acessorios }) {
  const extras = [e.cor && `Cor: ${e.cor}`, e.modeloPlaca && !ehControle(e) && `Placa: ${e.modeloPlaca}`].filter(Boolean);
  return (
    <div className="cp-sec">
      <div className="cp-lin">
        <span>Equipamento: <strong>{e.equipamento || "—"}</strong></span>
        <span>Marca: {e.marca || "—"}</span>
        {/* aparelho só aparece quando preenchido (OS antigas não têm) */}
        {e.aparelho && <span>Aparelho: <strong>{e.aparelho}</strong></span>}
        {/* "." é o modelo "em branco" do catálogo: no papel vira "—"; em controle, o modelo é o da placa */}
        <span>Modelo: {modeloDe(e) || "—"}</span>
      </div>
      <div className="cp-lin">
        <span>Acessórios: {acessorios || "Nenhum"}</span>
        <span>Série: {[e.serie || "—", ...extras].join(" · ")}</span>
      </div>
    </div>
  );
}

function Texto({ titulo, texto }) {
  return (
    <div className="cp-sec">
      <div className="cp-h">{titulo}</div>
      <p>{texto || "—"}</p>
    </div>
  );
}

// ---------- entrada ----------

function ViaEntrada({ db, o, c, lista, interna, tecnicos, loja, cnpj, logo }) {
  const situacao = unicos(lista.map((e) => e.status)).join(" / ");
  // condições cadastradas em Cadastros (uma por linha); sem nenhuma, a seção não aparece
  const condicoes = db.config.condicoesEntrada.split("\n").map((t) => t.trim()).filter(Boolean);
  return (
    <section className="cp-via">
      <Cabecalho loja={loja} cnpj={cnpj} logo={logo} />
      <Titulo texto={`COMPROVANTE DE ENTRADA${interna ? " INTERNO" : ""} - OS Nº ${numOS(o.numero)}`} aberta={o.abertaEm} />
      <Cliente c={c} />
      {lista.map((e) => (
        <div key={e.eid}>
          <DadosEquip e={e} acessorios={o.acessorios} />
          <Texto titulo="Problema informado:" texto={e.relato} />
        </div>
      ))}
      {condicoes.length ? (
        <div className="cp-sec">
          <div className="cp-h">CONDIÇÕES DE SERVIÇOS:</div>
          {condicoes.map((t, i) => <div key={i}>{i + 1} - {t}</div>)}
        </div>
      ) : null}
      <div className="cp-sec">
        <div className="cp-lin">
          <span>Data entrega/entrada: {fmtDia(o.abertaEm)} &nbsp; Hora: {fmtHora(o.abertaEm)}</span>
          <span>Visto: {loja}</span>
        </div>
        <div>Situação da ordem: {situacao || "—"}</div>
        <div>Técnico responsável: {tecnicos || "—"}</div>
      </div>
      <div className="cp-sec cp-lin">
        <span>({interna ? " " : "X"}) Via do cliente &nbsp; ({interna ? "X" : " "}) Via da empresa</span>
        <span>Visto: {c?.nome || ""}</span>
      </div>
    </section>
  );
}

// ---------- saída ----------

// Texto do prazo: um número só, ou um por equipamento quando forem diferentes
function textoGarantia(comGarantia) {
  const prazos = unicos(comGarantia.map((e) => e.garantiaDias));
  if (prazos.length === 1) return `${prazos[0]} dias`;
  return comGarantia.map((e) => `${e.garantiaDias} dias (${e.equipamento || "equipamento"})`).join(", ");
}

function Saida({ db, o, c, lista, tecnicos, loja, cnpj, logo }) {
  const retirados = lista.filter((e) => RETIRADOS.includes(e.status));
  const quando = retirados.map((e) => dataSaida(o, e)).sort().at(-1);
  const comGarantia = lista.filter((e) => e.status === "Consertado e retirado" && e.garantiaDias != null);
  const todosConsertados = lista.every((e) => e.status === "Consertado e retirado");
  const soma = (f) => lista.reduce((a, e) => a + (f(e) || 0), 0);
  const vServico = soma((e) => e.valor),
    vProdutos = soma(totalProdutos),
    vDesconto = soma((e) => e.desconto),
    vTotal = soma(valorFinal);
  const pagamentos = unicos(lista.map((e) => e.pagamento)).join(" / ");
  const pendente = lista.some((e) => e.status === "Consertado e retirado" && !e.pago);

  return (
    <section className="cp-via">
      <Cabecalho loja={loja} cnpj={cnpj} logo={logo} />
      <Titulo texto={`ORDEM DE SERVIÇO Nº ${numOS(o.numero)}`} aberta={o.abertaEm} />
      <Cliente c={c} />
      <div className="cp-centro">COMPROVANTE DE SAÍDA - TERMOS DE GARANTIA</div>

      {lista.map((e) => (
        <div key={e.eid}>
          <DadosEquip e={e} acessorios={o.acessorios} />
          <Texto titulo="Problema informado:" texto={e.relato} />
          <Texto titulo="Problema constatado:" texto={e.problema} />
          <Texto titulo="Serviço executado:" texto={e.servico} />
        </div>
      ))}

      {comGarantia.length ? (
        <div className="cp-sec">
          <div className="cp-h">SOBRE A GARANTIA DO SERVIÇO:</div>
          <div>1 - A empresa garante seus serviços por um período de {textoGarantia(comGarantia)} contados a partir da data de retirada do produto ou equipamento.</div>
          <div>2 - A garantia cobre a mão de obra e as peças usadas no conserto do aparelho.</div>
          <div>3 - Este comprovante de saída é a sua garantia, portanto guarde-o com cuidado.</div>
        </div>
      ) : null}

      <div className="cp-sec">
        {todosConsertados
          ? "Declaro ter utilizado o serviço desta empresa e que o produto foi devolvido em perfeito estado de funcionamento e testado antes da assinatura deste comprovante."
          : `Declaro ter retirado ${lista.length > 1 ? "os equipamentos" : "o equipamento"} e os acessórios acima, na situação indicada.`}
      </div>

      <div className="cp-sec cp-lin">
        <div>
          <div>Situação: {unicos(lista.map((e) => e.status)).join(" / ") || "—"}</div>
          <div>Data saída: {quando ? fmtDia(quando) : "—"} &nbsp; Hora saída: {quando ? fmtHora(quando) : "—"}</div>
          <div>Pagamento: {pagamentos || "—"}{pendente ? " · Pendente" : ""}</div>
        </div>
        <div className="cp-val">
          {vProdutos ? <div><span>VALOR PRODUTOS</span><span>{moeda(vProdutos)}</span></div> : null}
          <div><span>VALOR SERVIÇOS</span><span>{moeda(vServico)}</span></div>
          {vDesconto ? <div><span>VALOR DESCONTO</span><span>-{moeda(vDesconto)}</span></div> : null}
          <div><strong>VALOR TOTAL</strong><strong>{moeda(vTotal)}</strong></div>
        </div>
      </div>

      <div className="cp-sec">Técnico responsável: {tecnicos || "—"}</div>
      <div className="cp-ass">
        <div>Assinatura do técnico</div>
        <div>Assinatura do cliente</div>
      </div>
      <div style={{ marginTop: 14 }}>(&nbsp;&nbsp;) Via do cliente &nbsp; (&nbsp;&nbsp;) Via da empresa</div>
    </section>
  );
}

export default function ImpressaoOS({ db, o, tipo, idx }) {
  const c = acharCliente(db, o.clienteId);
  const lista = idx == null ? o.equipamentos : [o.equipamentos[idx]];
  const nomeTec = (e) => db.catalogo.tecnicos.find((x) => same(x.id, e.tecnicoId))?.nome;
  const tecnicos = unicos(lista.map(nomeTec)).join(", ");
  const loja = db.config.nomeLoja || "Assistência técnica";
  const cnpj = db.config.cnpj;
  const comum = { db, o, c, lista, tecnicos, loja, cnpj, logo: db.config.logo };

  return (
    <div className="cp">
      {tipo === "entrada" ? (
        <>
          <ViaEntrada {...comum} />
          <ViaEntrada {...comum} interna />
        </>
      ) : (
        <Saida {...comum} />
      )}
    </div>
  );
}
