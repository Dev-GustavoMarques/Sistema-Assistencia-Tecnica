# Guia do código

Como o sistema é organizado por dentro, para quem vai mexer no código. O que o sistema faz, para quem usa, está no
[README](README.md).

## A ideia em uma frase

Tudo roda no navegador: o "banco de dados" é um objeto JavaScript guardado no `localStorage`. **As regras ficam em
`src/lib`** (funções sem nada de tela, com testes; as de gravar alteram a cópia do banco que recebem) e **as telas em `src/components`** só mostram dados e chamam essas regras.

## Como uma alteração chega ao banco

```
tela (components/)  ──update(fn)──▶  AppContext  ──▶  fn(rascunho)  ──▶  salvarLocal()  ──▶  localStorage
                                         │              (regra de lib/)
                                         └── se fn devolver { erro } ou { cancelar }, nada muda
```

1. A tela chama `update((d) => regra(d, ...))`, de `useApp()` (`src/AppContext.jsx`).
2. O `update` faz uma cópia do banco (`structuredClone`), entrega a cópia para a regra alterar e:
   - se a regra devolver `{ erro }` ou `{ cancelar }`, descarta a cópia (o banco fica como estava);
   - senão, troca o banco pela cópia, redesenha a tela e grava no navegador (`salvarLocal` em `lib/model.js`).
3. Se outra aba do mesmo navegador gravar, o evento `storage` recarrega o banco, para não sobrescrever dados novos
   com velhos.

Outras peças de `useApp()`:

| Nome | Para que serve |
|---|---|
| `db` | o banco atual (só leitura na tela) |
| `getDb()` | o banco mais recente dentro de funções assíncronas |
| `substituir(novo)` | troca o banco inteiro (importar backup, dados de exemplo) |
| `msg(texto, erro)` | aviso flutuante no topo (some em 6 s, o de erro em 10 s; um clique fecha) |
| `confirmar({ titulo, texto, ok, perigo, extra })` | janela de confirmação; devolve uma Promise `{ ok, marcado }` |
| `imprimir(titulo, conteudo)` | põe o conteúdo na área `#print` e abre a impressão do navegador |
| `exportar()` | baixa o backup e grava a data do último backup |

## Formato do banco

Criado por `vazio()` em `src/lib/model.js`:

```js
{
  estoque: [],    // insumos (peças, químicos, consumíveis), com histórico de movimentação
  produtos: [],   // produtos para revenda
  clientes: [],
  catalogo: { equipamentos, marcas, aparelhos, modelos, tecnicos }, // catálogo em 4 níveis
  ordens: [],     // OS; cada uma tem `equipamentos: [...]`
  vendas: [],     // vendas avulsas
  anotacoes: [],   // { id, texto, criadaEm, editadaEm?, osId? }: com osId é a observação de uma OS (ver abaixo)
  config: { proximoNumero, proximoVenda, nomeLoja, cnpj, logo, condicoesEntrada, lembretes, ultimoBackupEm, dispensados, modeloAviso },
}
```

- Cada **OS** tem cliente, acessórios e uma lista de **equipamentos**. Status, técnico, relato, problema, serviço,
  valor, desconto, pagamento, garantia, insumos, produtos e atalhos ficam **no equipamento**, não na OS.
- O formulário usa um formato próprio (valores em texto, como `valorTxt`). `paraForm` (em `lib/formOS.js`) converte
  do banco para o formulário; a volta é feita por `aplicarSalvarOS` (em `lib/regras.js`), que monta o equipamento
  **campo por campo**: campo que não estiver listado ali some ao salvar. `migrarOS` (em `lib/model.js`), que roda a
  cada carregamento, também monta o equipamento campo por campo: campo que não estiver lá some ao recarregar.
- Nome da loja, CNPJ, logo e condições de serviço ficam só em `config`, no navegador e no backup. **Nunca no código**:
  o repositório é público.

### Status e o switch "Retirado"

O equipamento grava **um** status (`STATUS` em `constants.js`), mas a tela mostra dois controles: a lista com os
8 status de `STATUS_LISTA` e o switch **Retirado**. `statusBase`, `estaRetirado` e `juntarStatus` (em `lib/regras.js`)
fazem a conversão: "Consertado" + Retirado ligado = "Consertado e retirado". O switch só liga nos status de
`PODE_RETIRAR` (Consertado, Recusado, Sem conserto). Gravar o nome completo mantém o histórico legível e deixa as regras
de saída (`RETIRADOS`), relatório, garantia e finalização como estavam.

### Observação da OS e Resumo

- A **observação** de uma OS é uma anotação com `osId`, guardada em `anotacoes` (e não dentro da OS), para aparecer na
  aba Anotações junto das livres. Há no máximo uma por OS: `salvarObsOS` (em `lib/anotacoes.js`) cria ou edita, e
  texto vazio apaga. `listaAnotacoes` ordena pela última edição e filtra (todas, das OS, livres); observação de uma OS
  que foi excluída conta como livre. `normalizar` guarda `osId` e `editadaEm` (sem isso somem ao recarregar).
- O botão **📝 Observação** (`OSList.jsx`) só existe nas OS em aberto. Na OS com vários equipamentos ele fica no
  cabeçalho do grupo, porque a observação é da OS inteira. Os cliques nele não sobem para o card, senão abririam a OS.
  A janela é `ObsOS.jsx`.
- **Resumo:** `resumoEquip` monta aparelho, defeito (`relato`), diagnóstico (`problema`), acessórios e entrada;
  `ResumoOS.jsx` desenha. O botão "Resumo" da lista de OS guarda a escolha em `KEY_RESUMO`, fora do banco e do backup
  (como o zoom da OS).

### Dados antigos e importados

Tudo que vem de fora (localStorage, backup, dados de exemplo) passa por `normalizar()` em `lib/model.js`, que parte
de `vazio()` e copia **chave por chave** o que é válido (chave que não estiver ali some ao recarregar):

- os `sanitizar*` descartam itens inválidos (sem nome, insumo usado sem `insumoId` ou com quantidade ≤ 0, etc.) e
  dão um id novo a quem não tem;
- `migrarOS` converte OS do formato antigo (um equipamento só, campos na OS) e troca nomes antigos de status
  (`STATUS_ANTIGOS` em `constants.js`), inclusive no histórico;
- o catálogo antigo de 3 níveis vira 4 níveis (os "modelos" antigos viram aparelhos);
- `sanitizarAtalhos` (em `lib/atalhos.js`) limpa os atalhos de controle e de console (tipo desconhecido vira `null`).

Se o localStorage estiver corrompido, `carregar()` tenta guardar uma cópia em `estoque_os_v1_corrompido`, avisa e
começa vazio. Na primeira abertura, traz o estoque do sistema anterior (`KEY_ANTIGA`), se existir.

## Mapa dos arquivos

```
src/
  main.jsx                ponto de entrada: monta o App dentro do AppProvider
  App.jsx                 cabeçalho, menu lateral (abas), aviso flutuante e as janelas de OS, venda e ferramentas
  AppContext.jsx          banco, update, mensagens, confirmação, impressão e backup (ver tabela acima)
  constants.js            status, cores dos status, formas de pagamento, garantias, links, modelo do aviso, títulos
  data/frasesControle.js  frases e opções dos atalhos da OS de Controle (editável, ver abaixo)
  data/frasesConsole.js   frases e opções dos atalhos da OS de Console, com sugestões por aparelho (editável)
  styles.css              layout e tema escuro; cores em variáveis no :root; regras de impressão (@page, A4)
  estilo.css              animações (classes an-), hover, janelas, listas de seleção e animações dos atalhos

  lib/                    regras, sem nada de tela; testes em *.test.js ao lado (formOS, backup e leitorControle
                          não têm arquivo próprio: os dois primeiros são testados por regras, model e atalhos)
    model.js              banco vazio, sanitizadores, migração de OS, normalizar, carregar e salvar no navegador
    regras.js             OS (salvar, finalizar, reabrir, excluir), estoque, vendas, relatórios, avisos, buscas
    formOS.js             equipamento em branco, banco → formulário (paraForm), estado inicial e total do formulário
    atalhos.js            atalhos das OS de Controle e de Console: marcar/desmarcar e manter os textos em dia
    anotacoes.js          observação da OS (uma por OS), lista e filtros da aba Anotações, resumo do equipamento
    catalogo.js           catálogo em 4 níveis: sugestões, colunas da aba Cadastros, validações
    backup.js             montar, baixar e ler o arquivo de backup
    logo.js               validação da logo (tipo e tamanho da imagem)
    utils.js              ids, datas, dinheiro, telefone, CNPJ, texto sem acento
    animacao.js           quais itens saíram de uma lista (para animar a saída)
    feedback.js           campo que treme (inválido) ou pisca em verde (ok)
    leitorControle.js     leitura de DualShock 4 / DualSense por WebHID (adaptado do DualShock Tools)
    exemplo.js            dados fictícios (Backup › Dados de exemplo)

  components/
    OSList.jsx            lista de OS (em aberto e finalizadas), busca, filtros, botão Resumo e botão de observação
    ObsOS.jsx             janela do botão "📝 Observação" (escreve ou edita a observação da OS)
    ResumoOS.jsx          bloco de resumo de um equipamento (lista de OS com Resumo ligado e aba Anotações)
    TipoOS.jsx            primeira tela do "+ Nova OS": escolha do tipo
    OSForm.jsx            janela da OS: cliente, equipamentos, salvar, finalizar, reabrir, excluir, PDFs
    EquipForm.jsx         um equipamento dentro da OS (catálogo, série/cor/modelo conforme o tipo, status, textos,
                          valores, insumos e produtos usados, leitor de controle)
    Atalhos.jsx           painel de defeito → diagnóstico → "cliente não quer fazer" (Controle e Console)
    GarantiaPDF.jsx       escolha dos dias de garantia antes do PDF de saída
    Clientes.jsx          aba Clientes e janela do cliente com as OS dele
    AvisoRepetido.jsx     "cliente já cadastrado?" (mesmo nome ou telefone)
    Cadastros.jsx         catálogo em 4 colunas
    Estoque.jsx           aba Estoque: junta as duas tabelas, o histórico e a impressão
    SecaoEstoque.jsx      uma tabela do estoque (insumos ou produtos para revenda; só muda o preço de venda)
    HistoricoPeriodo.jsx  movimentações do estoque num período
    Vendas.jsx            vendas avulsas
    Avisos.jsx            OS paradas, mensagem e link do WhatsApp
    Relatorios.jsx        relatório de OS por período
    SeletorPeriodo.jsx    Dia / Semana / Mês / Personalizado
    Anotacoes.jsx         anotações livres e observações das OS (filtros; tocar na observação abre a OS)
    Backup.jsx, Configuracoes.jsx, Ferramentas.jsx, LembreteBackup.jsx
    Dialog.jsx            janela modal (<dialog> nativo); só fecha pelo X ou pelos botões
    Campos.jsx            Select próprio (no lugar do <select>), campo de dinheiro e de quantidade
    CampoSugestao.jsx     campo com lista de sugestões própria (no lugar do <datalist>)
    FiltroEquip.jsx       filtro por tipo ou aparelho
    animacao.jsx          peças de animação reutilizáveis (ver "Visual")
    Icones.jsx            ícones SVG do menu
    impressao/            o que sai no papel: ImpressaoOS.jsx (comprovantes de entrada e saída),
                          ImpressaoRelatorioOS.jsx (relatório de OS) e ImpressaoEstoque.jsx (relatório de estoque)
```

## Fluxos principais

### Salvar uma OS e mexer no estoque

`OSForm` chama `update((d) => aplicarSalvarOS(d, form))` (`lib/regras.js`):

1. Confere cliente, nome do equipamento, valor e desconto; qualquer erro devolve `{ erro }` e nada é salvo.
2. Monta cada equipamento campo por campo. Se o status mudou, grava a data (`statusAlteradoEm`, usada na contagem de
   dias) e acrescenta uma linha em `historicoStatus`.
3. `planoInsumos` / `planoProdutos` comparam o que a OS tinha com o que tem agora e dizem o que entra e o que sai
   do estoque (estornos primeiro, para liberar estoque antes das saídas).
4. `faltaEstoque` confere se o estoque aguenta; se não, devolve `{ erro }` e nada é salvo.
5. A OS nova ganha o número de `config.proximoNumero`.
6. `movimentar` altera as quantidades e registra cada movimento no histórico do item.
7. Devolve um aviso com os insumos que ficaram abaixo do mínimo.

`excluirOS` devolve ao estoque o que a OS tinha usado (quando a pessoa marca essa opção). `finalizarOS` não confere
nada: quem confere é `validarFinalizacao`, que o `OSForm` chama antes (todos os equipamentos retirados ou descartados,
`RETIRADOS` em `constants.js`, e valor e pagamento informados nos "Consertado e retirado").

### Impressão

`imprimir(titulo, <Componente />)` desenha o conteúdo na área `#print`, que só aparece na impressão, e chama
`window.print()`. Os componentes ficam em `components/impressao/`. O tamanho é A4 e as margens ficam no `@page` de
`styles.css`, que precisa ficar **fora** do `@media print` (senão o navegador o ignora).

### Backup

`dadosDoBackup` (em `lib/backup.js`) precisa listar **todas** as chaves do banco. Na importação, `lerBackup` passa
tudo por `normalizar`, e `guardarCopiaAntesDeImportar` guarda o banco atual antes de trocar.

## Atalhos das OS de Controle e de Console

Os dois tipos usam as mesmas regras e a mesma tela; só muda o arquivo de frases:

- `src/data/frasesControle.js` e `src/data/frasesConsole.js`: **só dados**. Defeitos, diagnósticos e recusas, com as
  frases que vão para o texto (no Controle, também os botões de PlayStation e Xbox). O comentário no topo de cada
  arquivo explica os campos.
- `src/lib/atalhos.js`: **só regras**. Marcar, desmarcar e escolher lado, modelo ou botões. Cada função
  (`alternarItem`, `alternarLado`, `escolherModelo`, `alternarBotao`, `limparBotoes`) recebe o estado do equipamento
  (`{ relato, problema, aparelho, atalhos }`) e devolve `{ patch, aviso }`: os campos a gravar e o aviso para a pessoa
  (ou ""). O tipo vem de `atalhos.tipo`; `CONJUNTOS` liga cada tipo ao seu arquivo de frases.
- `src/components/Atalhos.jsx`: **só tela**. Os chips, a caixa "Quais botões?" (só Controle) e as animações. Recebe
  `tipo` e, se o equipamento ainda não tem atalhos desse tipo (OS antiga), começa de um `atalhosVazio(tipo)`: o
  primeiro clique grava os atalhos.

### Qual painel aparece

`tipoDeAtalhos(e)` decide, e o `EquipForm` só mostra o painel quando ele devolve um tipo:

- atalhos **já marcados** mantêm o tipo deles, mesmo que o campo Equipamento mude (para as frases poderem ser
  desmarcadas);
- senão, o campo **Equipamento**: "Controle" → `controle`, "Console" → `console` (`ehControle`/`ehConsole` em
  `lib/catalogo.js`);
- qualquer outro (Geral, Notebook, Desktop...) → `null`, sem painel. Uma OS Geral em que se digite "Console" no
  Equipamento ganha o painel do console.

`equipDoTipo` (em `lib/formOS.js`) já cria o equipamento com `atalhosVazio("controle")` ou `atalhosVazio("console")`.

### Console: sugestões por aparelho

- `plataformaConsole(aparelho)` lê o campo **Aparelho**: `ps5`, `ps4`, `ps3`, `xbox` (One e Series), `x360` ou `""`
  (vazio, PS2, Switch...).
- No `frasesConsole.js`, `sugere` pode ser uma lista ou um objeto `{ base, ps5, ps3, xbox, x360 }`. O aparelho sem
  lista própria usa a `base` (que é a do PS4).
- `so: ["ps5"]` limita o item a esses aparelhos (`disponivel`); com o aparelho vazio, aparece tudo. `sugestoesDe` e
  `recusasVisiveis` recebem o aparelho e filtram por ele, então um item da `base` que é de outro console (ex.: CXD no
  Xbox) não é sugerido.
- `modelos` com frase em **objeto** dá uma frase por opção (`{ nenhum, Parado, Barulho }` no cooler); com frase em
  texto, `{modelo}` vira " (1 TB)" (HD).
- Desmarcar um defeito tira as sugestões dele **para o aparelho atual**. Se o aparelho mudou depois, um diagnóstico
  que só era sugerido no aparelho antigo fica marcado e aparece em "também marcados".

### O que fica guardado no equipamento

```js
atalhos = {
  tipo: "controle", // ou "console"
  marcados: ["analogico", "troca-analogico", ...], // na ordem do clique
  modelos: { magnetico: "K-Silver" },
  lados:   { analogico: ["esq"], "trocar-tampas": ["esq", "dir"] },
  botoes:  { "botao-falha": ["ps-x", "ps-l2"] },
}
```

### Como os textos ficam em dia

Os campos "O que o cliente disse" (`relato`) e "Problema constatado" (`problema`) continuam livres: a pessoa pode
editar à mão. Por isso o sistema não reescreve o texto inteiro. A cada clique, `reconciliar` faz isto:

1. calcula as frases do estado antigo e do novo (`frasesDoEstado`);
2. para cada item, **troca a frase no lugar** (ex.: mudou o lado), **tira** a frase (desmarcou) ou **acrescenta** no
   fim (marcou);
3. se não acha a frase antiga no texto (porque foi editada à mão), não apaga nada e mostra um aviso para conferir;
   quando a frase só mudou (ex.: outro lado), a nova vai para o fim do texto.

### Regras que parecem estranhas, mas são de propósito

- **Desmarcar um defeito** tira os diagnósticos que ele sugeriu (`sugere`), menos os que outro defeito marcado
  também sugere.
- **Recusas** ("Cliente não quer fazer…") viram **uma frase só** no relato ("Cliente não quer trocar X e Y.").
  O diagnóstico com a mesma `peca` sai do problema constatado e aparece riscado. Em item com lados, só o lado recusado
  sai: troca dos dois analógicos + recusa do direito deixa "Analógico esquerdo…". Uma recusa sem lado escolhido vale
  para os dois lados (`efeitoRecusa`).
- **Id de item já usado não muda; frase pode mudar, com um efeito.** Uma OS antiga guarda os ids marcados, e a frase é
  procurada no texto pelo conteúdo:
  - **trocar a frase** é permitido (o cabeçalho de `frasesControle.js` diz o mesmo), mas nas OS antigas o sistema não
    acha a frase velha ao desmarcar: não apaga nada e avisa para apagar à mão;
  - **trocar o id ou apagar o item** é pior: `sanitizarAtalhos` descarta ids desconhecidos sem avisar, a opção some
    da OS e a frase fica no texto para sempre.

  Para aposentar um item, deixe-o no arquivo com `antigo: true`: ele some da tela e só aparece nas OS que já o têm
  marcado, para poder desmarcar.
- No Controle, `plataformasDoAparelho` lê o campo **Aparelho** para decidir a caixa de botões: "xbox" → Xbox; "playstation",
  "dualsense", "dualshock" ou "ps4/ps5" → PlayStation; vazio ou desconhecido → as duas.

### Como acrescentar uma frase

1. Em `frasesControle.js` ou `frasesConsole.js`, acrescente o item na lista certa, com um `id` novo (nunca reaproveite
   um id). No console, use `so` se o item for de um aparelho só.
2. Se ele deve aparecer como sugestão de um defeito, coloque o id dele no `sugere` desse defeito (no console, na lista
   de cada aparelho em que ele deve aparecer).
3. Rode `npm test`: os testes de integridade conferem ids repetidos, sugestões que apontam para ids inexistentes e,
   no console, sugestão de um aparelho que aponta para item de outro (`atalhosConsole.test.js`).

### Como criar atalhos para outro tipo (ex.: Notebook)

1. Crie `src/data/frasesNotebook.js` no formato do `frasesConsole.js`.
2. Em `lib/atalhos.js`, acrescente o tipo em `CONJUNTOS` e trate-o em `tipoDeAtalhos` (com uma função `ehNotebook`
   em `lib/catalogo.js`, como `ehConsole`).
3. Em `lib/formOS.js`, faça `equipDoTipo` criar `atalhosVazio("notebook")`; em `TipoOS.jsx`, troque a legenda.
4. Se o tipo tiver aparelhos com sugestões diferentes, ensine `plataformaDe` (em `atalhos.js`) a lê-los.
5. Escreva os testes, como em `atalhosConsole.test.js`.

## Visual

- **Cores:** variáveis no `:root` de `src/styles.css`. Não troque a paleta sem combinar antes (é uma etapa futura).
- **Prefixos de classe**, para não colidir: `cp-` (comprovante), `at-` (atalhos), `an-` (animações), `ls-` (Select),
  `cs-` (CampoSugestao), `cl-` (clientes), `cad-` (cadastros), `eq-` (campos do equipamento), `cr-` (cliente
  repetido), `tg-` (switch `Interruptor` de `Campos.jsx`), `of-` (janela da OS), `na-` (observação da OS, aba Anotações e Resumo). Não reutilize `.os`, `.seg` nem `.chip`.
- **Listas de seleção:** sempre o `Select` de `Campos.jsx` ou o `CampoSugestao`, nunca o `<select>` ou o `<datalist>`
  do navegador (não dá para estilizá-los no tema escuro).
- **Animações** (`components/animacao.jsx` + classes `an-` em `estilo.css`):

  | Peça | Para que serve |
  |---|---|
  | `useComSaida` / `classeItem` | itens de lista entram deslizando e saem encolhendo |
  | `Recolhivel` | bloco que expande e recolhe animado |
  | `usePiscaAuto` (devolve `ref` e `digitou`) | campo preenchido sozinho pisca em azul (não pisca quando a pessoa digita) |
  | `useSuspensa` | listas suspensas que abrem e fecham animadas |
  | `DURACAO_SAIDA` | tempo da saída (ms); precisa bater com o CSS |

  Quem ativa "reduzir movimento" no sistema operacional vê tudo sem animação (regra em `estilo.css`).
- **Janelas:** o `Dialog` impede o Esc e o clique no fundo de fecharem a janela, para não perder o que foi digitado.
  Em toda janela quem rola é `.dlg-rolagem` (e não a janela), para o X ficar sempre no canto.

## Testes e CI

- `npm test` roda o Vitest nos arquivos `src/lib/*.test.js`: regras de OS, estoque, relatórios, catálogo, modelo de
  dados, atalhos (controle e console), anotações e observações das OS, logo, utilitários e animações de lista. As telas não têm testes automáticos; são conferidas no
  navegador (computador e celular).
- Todo Pull Request roda `.github/workflows/ci.yml`: `npm ci`, `npm test` e `npm run build`.

## Receitas rápidas

| Quero… | Onde mexer |
|---|---|
| novo status | `STATUS` e `COR_STATUS` em `constants.js` (a lista da tela, `STATUS_LISTA`, sai sozinha de `STATUS` sem os "… e retirado"); se ele aceita o switch "Retirado", ponha em `PODE_RETIRAR` e grave também o "… e retirado" em `STATUS` e `RETIRADOS`; se o aparelho sai da loja, também `RETIRADOS`; se mudar o nome ou tirar um status, ponha o antigo em `STATUS_ANTIGOS`, senão `migrarOS` joga os equipamentos com ele de volta para "Em análise" ao recarregar. Atenção: `"Consertado e retirado"` está escrito direto em `regras.js`, `OSForm.jsx`, `EquipForm.jsx`, `Relatorios.jsx` e `ImpressaoOS.jsx` (garantia e pagamento pendente); renomeá-lo exige procurar no código |
| nova forma de pagamento | `PAGTO` em `constants.js`. Cuidado ao renomear ou tirar uma: ao recarregar, o pagamento que não está na lista fica vazio nas OS e vira "Dinheiro" (o primeiro da lista) nas vendas. O mesmo vale para `GARANTIA_OPCOES` (prazo fora da lista volta a 90 dias) |
| novo link nas ferramentas | `LINKS` em `constants.js` |
| nova chave no banco | `vazio()` e `normalizar()` em `model.js` (sem isso a chave some ao recarregar), `dadosDoBackup` em `backup.js` e um teste em `model.test.js` |
| novo campo no equipamento | `novoEquip` e `paraForm` em `formOS.js`, o objeto montado em `aplicarSalvarOS` (`regras.js`; sem isso o campo some ao salvar) e o objeto montado em `migrarOS` (`model.js`; sem isso o campo some ao recarregar, e é ali que as OS antigas ganham o valor padrão) |
| novo ícone no menu | `CAMINHOS` em `Icones.jsx` |
| nova frase de atalho | `frasesControle.js` ou `frasesConsole.js` (ver "Como acrescentar uma frase") |
| atalhos para Notebook ou Desktop | ver "Como criar atalhos para outro tipo" |

## Cuidados

- **O repositório é público.** Nada de CNPJ, nome da loja, telefones, nomes de clientes ou valores reais no código,
  nos testes ou nos exemplos. Use dados inventados (como em `lib/exemplo.js`).
- A chave do localStorage é `estoque_os_v1` (`KEY` em `constants.js`). Mudá-la faz o sistema "esquecer" os dados de
  quem já usa.
- O localStorage tem cerca de 5 MB para tudo. Por isso a logo é reduzida para 300 px e tem tamanho máximo.
