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
  anotacoes: [],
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

### Dados antigos e importados

Tudo que vem de fora (localStorage, backup, dados de exemplo) passa por `normalizar()` em `lib/model.js`, que parte
de `vazio()` e copia **chave por chave** o que é válido (chave que não estiver ali some ao recarregar):

- os `sanitizar*` descartam itens inválidos (sem nome, insumo usado sem `insumoId` ou com quantidade ≤ 0, etc.) e
  dão um id novo a quem não tem;
- `migrarOS` converte OS do formato antigo (um equipamento só, campos na OS) e troca nomes antigos de status
  (`STATUS_ANTIGOS` em `constants.js`), inclusive no histórico;
- o catálogo antigo de 3 níveis vira 4 níveis (os "modelos" antigos viram aparelhos);
- `sanitizarAtalhos` (em `lib/atalhos.js`) limpa os atalhos de controle.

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
  styles.css              layout e tema escuro; cores em variáveis no :root; regras de impressão (@page, A4)
  estilo.css              animações (classes an-), hover, janelas, listas de seleção e animações dos atalhos

  lib/                    regras, sem nada de tela; testes em *.test.js ao lado (formOS, backup e leitorControle
                          não têm arquivo próprio: os dois primeiros são testados por regras, model e atalhos)
    model.js              banco vazio, sanitizadores, migração de OS, normalizar, carregar e salvar no navegador
    regras.js             OS (salvar, finalizar, reabrir, excluir), estoque, vendas, relatórios, avisos, buscas
    formOS.js             equipamento em branco, banco → formulário (paraForm), estado inicial e total do formulário
    atalhos.js            atalhos da OS de Controle: marcar/desmarcar e manter os textos em dia
    catalogo.js           catálogo em 4 níveis: sugestões, colunas da aba Cadastros, validações
    backup.js             montar, baixar e ler o arquivo de backup
    logo.js               validação da logo (tipo e tamanho da imagem)
    utils.js              ids, datas, dinheiro, telefone, CNPJ, texto sem acento
    animacao.js           quais itens saíram de uma lista (para animar a saída)
    feedback.js           campo que treme (inválido) ou pisca em verde (ok)
    leitorControle.js     leitura de DualShock 4 / DualSense por WebHID (adaptado do DualShock Tools)
    exemplo.js            dados fictícios (Backup › Dados de exemplo)

  components/
    OSList.jsx            lista de OS (em aberto e finalizadas), busca e filtros
    TipoOS.jsx            primeira tela do "+ Nova OS": escolha do tipo
    OSForm.jsx            janela da OS: cliente, equipamentos, salvar, finalizar, reabrir, excluir, PDFs
    EquipForm.jsx         um equipamento dentro da OS (catálogo, status, textos, valores, insumos e produtos
                          usados, leitor de controle)
    AtalhosControle.jsx   painel de defeito → diagnóstico → "cliente não quer fazer" da OS de Controle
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
    Anotacoes.jsx, Backup.jsx, Configuracoes.jsx, Ferramentas.jsx, LembreteBackup.jsx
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

## Atalhos da OS de Controle

Três arquivos trabalham juntos:

- `src/data/frasesControle.js`: **só dados**. Defeitos, diagnósticos, recusas, botões de PlayStation e Xbox, com as
  frases que vão para o texto. O comentário no topo explica cada campo.
- `src/lib/atalhos.js`: **só regras**. Marcar, desmarcar e escolher lado, modelo ou botões. Cada função
  (`alternarItem`, `alternarLado`, `escolherModelo`, `alternarBotao`, `limparBotoes`) recebe o estado do equipamento
  (`{ relato, problema, atalhos }`) e devolve `{ patch, aviso }`: os campos a gravar e o aviso para a pessoa (ou "").
- `src/components/AtalhosControle.jsx`: **só tela**. Os chips, a caixa "Quais botões?" e as animações.

### O que fica guardado no equipamento

```js
atalhos = {
  tipo: "controle",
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
- `plataformasDoAparelho` lê o campo **Aparelho** para decidir a caixa de botões: "xbox" → Xbox; "playstation",
  "dualsense", "dualshock" ou "ps4/ps5" → PlayStation; vazio ou desconhecido → as duas.

### Como acrescentar uma frase

1. Em `frasesControle.js`, acrescente o item na lista certa, com um `id` novo (nunca reaproveite um id).
2. Se ele deve aparecer como sugestão de um defeito, coloque o id dele no `sugere` desse defeito.
3. Rode `npm test`: os testes de integridade conferem ids repetidos e sugestões que apontam para ids inexistentes.

## Visual

- **Cores:** variáveis no `:root` de `src/styles.css`. Não troque a paleta sem combinar antes (é uma etapa futura).
- **Prefixos de classe**, para não colidir: `cp-` (comprovante), `at-` (atalhos), `an-` (animações), `ls-` (Select),
  `cs-` (CampoSugestao), `cl-` (clientes), `cad-` (cadastros), `eq-` (campos do equipamento), `cr-` (cliente
  repetido). Não reutilize `.os`, `.seg` nem `.chip`.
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
  dados, atalhos, logo, utilitários e animações de lista. As telas não têm testes automáticos; são conferidas no
  navegador (computador e celular).
- Todo Pull Request roda `.github/workflows/ci.yml`: `npm ci`, `npm test` e `npm run build`.

## Receitas rápidas

| Quero… | Onde mexer |
|---|---|
| novo status | `STATUS` e `COR_STATUS` em `constants.js`; se o aparelho sai da loja, também `RETIRADOS`; se mudar o nome ou tirar um status, ponha o antigo em `STATUS_ANTIGOS`, senão `migrarOS` joga os equipamentos com ele de volta para "Em análise" ao recarregar. Atenção: `"Consertado e retirado"` está escrito direto em `regras.js`, `OSForm.jsx`, `EquipForm.jsx`, `Relatorios.jsx` e `ImpressaoOS.jsx` (garantia e pagamento pendente); renomeá-lo exige procurar no código |
| nova forma de pagamento | `PAGTO` em `constants.js`. Cuidado ao renomear ou tirar uma: ao recarregar, o pagamento que não está na lista fica vazio nas OS e vira "Dinheiro" (o primeiro da lista) nas vendas. O mesmo vale para `GARANTIA_OPCOES` (prazo fora da lista volta a 90 dias) |
| novo link nas ferramentas | `LINKS` em `constants.js` |
| nova chave no banco | `vazio()` e `normalizar()` em `model.js` (sem isso a chave some ao recarregar), `dadosDoBackup` em `backup.js` e um teste em `model.test.js` |
| novo campo no equipamento | `novoEquip` e `paraForm` em `formOS.js`, o objeto montado em `aplicarSalvarOS` (`regras.js`; sem isso o campo some ao salvar) e o objeto montado em `migrarOS` (`model.js`; sem isso o campo some ao recarregar, e é ali que as OS antigas ganham o valor padrão) |
| novo ícone no menu | `CAMINHOS` em `Icones.jsx` |
| nova frase de atalho | `frasesControle.js` (ver "Como acrescentar uma frase") |

## Cuidados

- **O repositório é público.** Nada de CNPJ, nome da loja, telefones, nomes de clientes ou valores reais no código,
  nos testes ou nos exemplos. Use dados inventados (como em `lib/exemplo.js`).
- A chave do localStorage é `estoque_os_v1` (`KEY` em `constants.js`). Mudá-la faz o sistema "esquecer" os dados de
  quem já usa.
- O localStorage tem cerca de 5 MB para tudo. Por isso a logo é reduzida para 300 px e tem tamanho máximo.
