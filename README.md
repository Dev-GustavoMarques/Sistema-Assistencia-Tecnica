# Sistema de Assistência Técnica

Sistema de **ordens de serviço (OS)** e **controle de estoque** para uma assistência técnica de videogames.
Feito com **React + Vite**, funciona **100% no navegador** (sem servidor e sem banco de dados externo)
e guarda tudo no próprio computador de quem usa.

![Lista de ordens de serviço](docs/tela-lista-os.png)

## O que o sistema faz

- **Ordens de serviço:** cada OS tem um cliente e um ou mais equipamentos. Cada equipamento tem seu próprio
  status, técnico, valor, desconto, pagamento, garantia, insumos e produtos usados.
  Para ganhar espaço na tela, as seções de **defeitos e diagnósticos** (atalhos de controle e de console) e a de **produto levado e
  insumos usados** vêm recolhidas. Os acessórios ocupam metade da linha, com o switch **Já foi pago** ao lado (vale
  para todos os equipamentos; com mais de um, cada um também tem o seu). O botão **Ver OS inteira**, no título da OS,
  mostra a janela em 50% para ver tudo sem rolar (só no computador; a escolha fica lembrada). Os botões "PDF só deste equipamento" só aparecem quando a
  OS tem mais de um equipamento. O endereço Bluetooth não é mais guardado: no DualShock 4, ele já vem no campo Série.
- **Estoque de insumos:** peças e materiais usados nos consertos, com categoria, subcategoria, quantidade mínima,
  aviso de "abaixo do mínimo", movimentação manual e histórico completo. A lista de insumos da OS mostra só insumos:
  itens que ficaram na categoria "Produtos" (herança do sistema antigo) não aparecem ali e podem ser levados para
  "Produtos para revenda" pelo botão **Mover itens de categoria "Produtos"** da aba Estoque.
- **Produtos para revenda:** itens com preço de venda, vendidos junto do serviço (dentro da OS) ou em **vendas avulsas**.
- **Baixa automática no estoque:** ao salvar uma OS, os insumos e produtos usados saem do estoque. Se a OS for editada
  ou excluída, a diferença volta (estorno), sempre registrada no histórico.
- **Busca de OS:** por cliente, nº da OS, telefone ou **número de série** do aparelho (a partir de 4 caracteres;
  traços, espaços e maiúsculas não importam). O filtro de equipamento separa **tipo** (Console, Controle…) e **aparelho**
  (PlayStation 5…).
- **Clientes:** clicar num cliente abre a janela dele com todas as OS, **em aberto e finalizadas**; clicar numa OS abre
  a OS por cima e, ao fechá-la, volta para o cliente. Ao cadastrar um cliente (na aba ou dentro da OS) com **nome ou
  telefone já existentes**, o sistema mostra quem já está cadastrado e pede confirmação antes de criar outro.
- **Catálogo em 4 níveis (aba Cadastros):** **Equipamento** (tipo: Console, Controle, Notebook…) › **Marca** ›
  **Aparelho** (PlayStation 5, DualSense, Dell Inspiron…) › **Modelo** (CFI-1115A, BDM-030…), em 4 colunas lado a lado.
  Sem nada selecionado, tudo aparece; clicar num item filtra as colunas seguintes (o equipamento mostra só as marcas,
  aparelhos e modelos dele; a marca, só os aparelhos dela; o aparelho, só os modelos dele). Coluna filtrada tem o botão
  **Todos**, para ver tudo mesmo com a seleção. O **+** de cada coluna adiciona ali. Use **"."** como modelo quando o
  aparelho não tiver um (ex.: notebooks).
  Na OS, os quatro campos abrem uma lista de sugestões que filtra enquanto você digita (setas e Enter também
  funcionam). Cada campo sugere só o que combina com os anteriores, e escolher o aparelho preenche o tipo e a marca.
  Dá para digitar algo fora do catálogo. Em **controles**, o modelo é o da placa: aparece um campo **Modelo** só,
  com as sugestões do catálogo. Nos outros equipamentos o modelo é o quarto campo do catálogo; o antigo
  "Modelo da placa" saiu (só aparece, como "campo antigo", em OS que já o tinham preenchido). Os campos de baixo
  mudam por tipo: o **Controle** tem número de série com o botão **Ler controle conectado**, Cor e Modelo; o
  **Console** tem só o número de série (cor não faz diferença); os demais têm série e Cor lado a lado.
  Backups antigos (3 níveis) são convertidos ao importar: os "modelos" antigos viram aparelhos.
- **Cadastros da loja:** Na aba **Configurações** ficam os
  técnicos, o nome e o **CNPJ da loja** e as **condições de serviço** do comprovante de entrada (uma por linha). Esses dados saem nos
  comprovantes e ficam salvos no navegador, não no código; entram no backup.
- **Relatórios:** OS que entraram e equipamentos que saíram por dia, semana, mês ou período, com valores por forma de
  pagamento e garantia. A forma de pagamento aparece ao lado de cada equipamento, na tela e no PDF. Histórico de movimentação do estoque por período.
- **Logo e margens dos comprovantes:** em Configurações dá para carregar a **logo da loja** (imagem quadrada, de
  preferência PNG com fundo transparente). Ela sai no topo dos comprovantes, fica só no navegador e no backup (nunca
  no código). A página A4 é impressa com margem de 18 mm em cima e embaixo e 16 mm nos lados.
- **PDFs (impressão do navegador):** comprovante de entrada em duas vias na mesma folha (cliente e interna, com as
  condições de serviço cadastradas), comprovante de saída com termos de garantia, valores e data/hora de saída (da OS
  toda ou de um equipamento), relatório de OS e relatório de estoque. Ao gerar o PDF de saída, o sistema pergunta os
  **dias de garantia** de cada equipamento consertado (30, 60, 90, 180 ou 365; padrão 90) e grava o prazo escolhido.
- **Avisos de OS paradas:** lista as OS paradas há 30 dias ou mais e monta a mensagem para o cliente. O botão
  **Abrir no WhatsApp** abre a conversa do cliente (aplicativo ou WhatsApp Web) com a mensagem já escrita: é só conferir
  e enviar. O sistema **não envia nada sozinho**. O telefone precisa ter DDD; sem ele, o botão fica desativado e dá
  para usar **Copiar mensagem**. O botão **Avisar todos** abre uma conversa por clique, na ordem da lista (o navegador bloqueia
  abrir várias de uma vez), mostra quantas faltam e pula quem está sem DDD; não marca nada como avisado. A lista pode ser ordenada (parada há mais tempo, OS mais
  antigas, OS mais novas) e filtrada por tipo de equipamento ou aparelho.
- **Anotações** livres e **ferramentas** (links úteis, como teste de controle).
- **Observação da OS:** cada card das OS em aberto tem o botão **📝 Observação**, para lembretes que não vão no papel
  nem nos campos da OS. A observação vai para a aba **Anotações** e o card mostra um trecho dela, com o botão em
  amarelo ("Ver observação"). Cada OS tem uma observação só: escrever de novo edita a mesma. Na aba Anotações, os
  filtros **Todas / Das OS / Livres** separam as observações das anotações livres; o card da observação mostra o
  resumo da OS, e tocar nele abre a OS para editar. **Editar observação** e **Remover** mexem só na observação (a OS
  continua). A observação não sai na impressão. Ela fica no navegador e no backup, como o resto: outro técnico só a
  vê se usar o mesmo navegador ou receber o backup.
- **Resumo nos cards de OS:** o botão **Resumo**, na barra de filtros da lista de OS, mostra em todos os cards o
  aparelho, o defeito, o diagnóstico, os acessórios e a data de entrada, sem abrir a OS. Ligado, o aparelho sai da
  linha do card e aparece só no resumo. A escolha fica salva no navegador.
- **Leitor de controle PlayStation:** com um DualShock 4 ou DualSense ligado por USB, preenche número de série, cor e
  modelo da placa (o botão fica só na OS de Controle).
- **Backup:** exporta e importa um arquivo JSON, com lembretes de horário para lembrar de fazer o backup.
- **Janelas que não fecham sem querer:** a janela da OS (e todas as outras) só fecha pelo **✕** no canto ou pelos
  botões dela. Clicar no fundo escuro ou apertar Esc não fecha, para não perder o que foi digitado.
- **Interface animada:** as listas de seleção (status, pagamento, técnico, filtros, ordenação…) são próprias do
  sistema, no tema escuro, abrem e fecham animadas e funcionam pelo teclado (setas, Enter, Esc e a primeira letra).
  Itens de lista entram deslizando e saem encolhendo (avisos marcados, filtros dos Cadastros, busca de clientes,
  equipamentos, insumos e produtos da OS). Blocos que abrem e fecham (equipamento da OS, grupo de OS, novo cliente,
  garantia, seções recolhíveis) expandem e recolhem com animação. Campos preenchidos sozinhos (ao escolher o aparelho
  ou ler o controle) piscam em azul. Quem ativa "reduzir movimento" no sistema operacional vê tudo sem animação.

![Relatórios](docs/tela-relatorios.png)

## Como uma OS funciona

0. Ao clicar em **+ Nova OS**, escolha o tipo: **Console**, **Controle**, Notebook, Desktop ou **Geral** (a OS completa
   de sempre, **sem atalhos**: o que chega fora de console, controle e computador é raro e foge dos defeitos comuns).
   Os atalhos aparecem pelo campo **Equipamento**: "Controle" mostra os do controle e "Console" os do console, também
   em OS antigas. Notebook e Desktop ainda não têm atalhos.
   No **Controle** há atalhos de **Defeitos** e **Diagnósticos**: cada opção marcada escreve uma frase pronta nos campos
   "O que o cliente disse" e "Problema constatado" (e desmarcar remove só aquela frase). Primeiro aparecem só os
   **8 defeitos mais comuns** (o resto fica em "ver todos os defeitos"). O **Diagnóstico** fica escondido até marcar um
   defeito e mostra só o que costuma resolver aquele defeito (o resto fica em "ver todos os diagnósticos");
   **desmarcar um defeito tira os diagnósticos que ele sugeriu**, menos os que outro defeito marcado também sugere.
   - **Analógico com defeito**, **Trocar tampas**, **Troca de analógico** e **Analógico magnético** perguntam o lado
     (**Esquerda**, **Direita** ou os dois), dentro do próprio botão; o magnético também pede K-Silver ou TMR.
   - **Botão não funciona** (e "Botão apertando sozinho" / "Botão duro") abre uma caixa para escolher os botões: a do
     PlayStation (X, bola, quadrado, triângulo, L1, L2, R1, R2, PS, setas e touchpad) ou a do Xbox (A, B, X, Y, LB,
     LT, RB, RT e setas), conforme o campo **Aparelho**. Com o aparelho vazio, a caixa mostra as duas, separadas. Os
     botões escolhidos sugerem os diagnósticos certos (gatilho → mola e borracha; LB/RB → plástico e peça; setas →
     borracha do direcional; touchpad → flat).
   - **Cliente não quer fazer…** registra o que o cliente recusou (analógico, tampa, manta, bateria, conector, carcaça)
     numa frase só em "O que o cliente disse" ("Cliente não quer trocar a tampa direita e a manta.") e tira do
     "Problema constatado" os serviços daquela peça.
   - Se a frase foi editada à mão e não dá para achá-la no texto, o sistema avisa em vez de apagar a coisa errada.
   - A janela da OS ficou mais larga (até 900 px) para caber os atalhos. As frases ficam em
     `src/data/frasesControle.js`, para editar. OS antigas continuam abrindo com as opções antigas que estavam marcadas.

   No **Console** o painel funciona do mesmo jeito (8 defeitos direto na tela, diagnóstico depois do defeito,
   "Cliente não quer fazer…"), com duas diferenças:
   - **As sugestões seguem o campo Aparelho.** O mesmo defeito sugere coisas diferentes no PS4, PS5, PS3, Xbox One/Series
     e Xbox 360 (ex.: "Sem imagem" sugere CI HDMI no PS4, conector HDMI no PS5 e HD no Xbox). O título mostra para qual
     aparelho são as sugestões. Itens de um console só (metal líquido no PS5, CXD no PlayStation, chipset no Xbox)
     somem nos outros; com o aparelho vazio, aparece tudo e vale a lista do PS4.
   - **Opção grudada no botão:** **Cooler** pergunta "Parado" ou "Barulho" (cada um com a sua frase) e **HD com defeito**
     pergunta 500 GB, 1 TB ou 2 TB.
   - As frases ficam em `src/data/frasesConsole.js`. A lista e a ordem das sugestões saíram das OS de console do
     sistema antigo.
1. Cadastre o cliente (ou escolha um existente) e adicione os equipamentos que ele deixou, com os acessórios.
2. O equipamento começa **Em análise**. Conforme o serviço anda, o status muda:
   *Aguardando aprovação → Orçamento aprovado → (Aguardando peça) → Consertado* (ou *Recusado* / *Sem conserto*). Se o aparelho
   não for devolvido ao cliente (abandonado ou descartado a pedido dele), use **Descartado**. A lista tem 8 status. Os nomes
   antigos (Na bancada, Não autorizado, Pronto para retirada, Não autorizado e retirado) são convertidos sozinhos nas OS
   e backups já salvos.
3. Os insumos usados e produtos vendidos são adicionados ao equipamento e **saem do estoque ao salvar**.
4. Quando o cliente busca o aparelho, ligue o switch **Retirado** ao lado do status. Ele só liga com **Consertado**,
   **Recusado** ou **Sem conserto**, e o equipamento passa a mostrar "Consertado e retirado" (ou "Recusado e retirado",
   "Sem conserto e retirado"). Com "Consertado" e Retirado ligado aparece a escolha da garantia.
5. Com todos os equipamentos retirados ou descartados (e valor e pagamento informados nos consertados), a OS pode ser
   **finalizada**. O equipamento descartado conta como saída nos relatórios e no comprovante de saída.
   Ela vai para "OS finalizadas" e a contagem de dias congela. Uma OS finalizada pode ser **reaberta**.

As cores da lista seguem o status: azul (em análise), amarelo (aguardando aprovação ou peça), verde claro (orçamento
aprovado), verde escuro (consertado), vermelho (recusado / sem conserto) e cinza (finalizada). Os retirados e o
descartado ficam sem cor.

## Onde ficam os dados (importante)

Os dados ficam no **`localStorage` do navegador**, neste computador. Isso significa:

- Não há conta nem servidor: nada sai do computador.
- **Limpar os dados do navegador apaga tudo.** Faça backups com frequência (aba **Backup**).
- Cada endereço tem seus próprios dados. `localhost`, `127.0.0.1` e o endereço onde o sistema está publicado **não compartilham**
  informações. Para trocar de um para outro, exporte o backup e importe no novo.

## Leitor de controle

O botão **Ler controle conectado** (dentro de cada equipamento) usa a API WebHID. Requisitos:

- **Chrome ou Edge** no computador (Firefox e Safari não têm WebHID).
- Site aberto por `https` (como em qualquer hospedagem) ou `http://localhost`.
- Controle ligado por **cabo USB**; o navegador pede permissão para o dispositivo.

| Controle | Lê |
|---|---|
| DualSense | série, cor, modelo da placa |
| DualSense Edge | série, cor |
| DualShock 4 | série (que é o endereço Bluetooth) e modelo da placa |

Campos que o controle não informa ficam como estavam: a leitura nunca apaga o que você já digitou.

## Rodando no seu computador

Precisa do [Node.js](https://nodejs.org) 22 (ou 20.19 ou mais novo).

```bash
npm install     # instala as dependências (só na primeira vez)
npm run dev     # abre o sistema em http://localhost:5173
npm test        # roda os testes das regras do sistema
npm run build   # gera a versão final na pasta dist/
npm run preview # testa a versão final localmente
```

## Como o código está organizado

```
src/
  main.jsx            ponto de entrada do React
  App.jsx             tela principal: menu, abas e janelas
  AppContext.jsx      estado global: banco de dados, mensagens, confirmação e impressão
  constants.js        status, formas de pagamento, cores, links
  data/               frases editáveis dos atalhos (frasesControle.js e frasesConsole.js)
  estilo.css          animações (entrada/saída de itens, expandir/recolher, listas de seleção), hover e janelas
  styles.css          estilos (tema escuro, layout do computador e do celular, impressão)
  lib/                regras do sistema, sem nada de tela (e com testes)
    model.js          estrutura dos dados, limpeza de dados importados, localStorage
    regras.js         regras de OS, estoque, vendas, relatórios e avisos
    formOS.js         ajuda do formulário da OS
    atalhos.js        marcar/desmarcar atalhos e atualizar os textos da OS
    backup.js         exportar e importar
    exemplo.js        dados fictícios para testar
    leitorControle.js leitura de controles PlayStation (WebHID)
    utils.js          dinheiro, telefone, datas, texto
    animacao.js       cálculo de quais itens saíram de uma lista (para animar a saída)
  components/         as telas (uma por aba) e as janelas
    animacao.jsx      peças de animação reutilizáveis (lista com saída, bloco recolhível, campo que pisca)
    Campos.jsx        lista de seleção própria (Select), campo de dinheiro e de quantidade
    impressao/        o que sai no papel/PDF
```

A ideia central: **as regras ficam em `src/lib`** (funções simples que recebem o banco e devolvem o resultado) e
**as telas em `src/components`** só mostram dados e chamam essas regras. Por isso as regras têm testes automáticos
(`*.test.js`) e as telas são mais curtas.

Detalhes de como o código funciona por dentro (fluxo dos dados, atalhos do Controle e do Console, animações, receitas para
mudanças comuns) estão no [GUIA-DO-CODIGO.md](GUIA-DO-CODIGO.md). O que foi feito e o que falta está no
[ROADMAP.md](ROADMAP.md).

## Tecnologias

React 19, Vite, Vitest (testes) e GitHub Actions. Sem bibliotecas de interface nem de estado: só React.

## Créditos e licença

- Projeto sob licença MIT (arquivo `LICENSE`).
- O leitor de controles foi adaptado do [DualShock Tools](https://github.com/dualshock-tools/dualshock-tools.github.io)
  (MIT, © the_al). Veja `NOTICE.md`.
