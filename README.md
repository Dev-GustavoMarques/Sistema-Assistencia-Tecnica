# Sistema de Assistência Técnica

Sistema de **ordens de serviço (OS)** e **controle de estoque** para uma assistência técnica de videogames.
Feito com **React + Vite**, funciona **100% no navegador** (sem servidor e sem banco de dados externo)
e guarda tudo no próprio computador de quem usa. Pode ser publicado de graça no GitHub Pages.

![Lista de ordens de serviço](docs/tela-lista-os.png)

## O que o sistema faz

- **Ordens de serviço:** cada OS tem um cliente e um ou mais equipamentos. Cada equipamento tem seu próprio
  status, técnico, valor, desconto, pagamento, garantia, insumos e produtos usados.
- **Estoque de insumos:** peças e materiais usados nos consertos, com categoria, subcategoria, quantidade mínima,
  aviso de "abaixo do mínimo", movimentação manual e histórico completo.
- **Produtos para revenda:** itens com preço de venda, vendidos junto do serviço (dentro da OS) ou em **vendas avulsas**.
- **Baixa automática no estoque:** ao salvar uma OS, os insumos e produtos usados saem do estoque. Se a OS for editada
  ou excluída, a diferença volta (estorno), sempre registrada no histórico.
- **Clientes e cadastros:** clientes com telefone, equipamentos, marcas, modelos e técnicos.
- **Relatórios:** OS que entraram e equipamentos que saíram por dia, semana, mês ou período, com valores por forma de
  pagamento e garantia. Histórico de movimentação do estoque por período.
- **PDFs (impressão do navegador):** ficha de entrada, comprovante de saída (da OS toda ou de um equipamento),
  relatório de OS e relatório de estoque.
- **Avisos de OS paradas:** lista as OS paradas há 30 dias ou mais e monta a mensagem para o cliente. Você copia e
  cola no WhatsApp; o sistema **não envia nada sozinho**.
- **Anotações** livres e **ferramentas** (links úteis, como teste de controle).
- **Leitor de controle PlayStation:** com um DualShock 4 ou DualSense ligado por USB, preenche número de série, cor,
  modelo da placa e endereço Bluetooth.
- **Backup:** exporta e importa um arquivo JSON, com lembretes de horário para lembrar de fazer o backup.

![Relatórios](docs/tela-relatorios.png)

## Como uma OS funciona

1. Cadastre o cliente (ou escolha um existente) e adicione os equipamentos que ele deixou, com os acessórios.
2. O equipamento começa **Na bancada**. Conforme o serviço anda, o status muda:
   *Aguardando aprovação → Orçamento aprovado → Consertado* (ou *Não autorizado* / *Sem conserto*).
3. Os insumos usados e produtos vendidos são adicionados ao equipamento e **saem do estoque ao salvar**.
4. Quando o cliente busca o aparelho, o status vira um dos três **"… e retirado"**.
5. Com todos os equipamentos retirados (e valor e pagamento informados nos consertados), a OS pode ser **finalizada**.
   Ela vai para "OS finalizadas" e a contagem de dias congela. Uma OS finalizada pode ser **reaberta**.

As cores da lista seguem o status: azul (na bancada), amarelo (aguardando aprovação), verde claro (orçamento aprovado),
verde escuro (consertado), vermelho (não autorizado / sem conserto) e cinza (finalizada).

## Onde ficam os dados (importante)

Os dados ficam no **`localStorage` do navegador**, neste computador. Isso significa:

- Não há conta nem servidor: nada sai do computador.
- **Limpar os dados do navegador apaga tudo.** Faça backups com frequência (aba **Backup**).
- Cada endereço tem seus próprios dados. `localhost`, `127.0.0.1` e o endereço do GitHub Pages **não compartilham**
  informações. Para trocar de um para outro, exporte o backup e importe no novo.
- O arquivo de backup é compatível com as versões anteriores do sistema (a versão de um arquivo só em HTML) e com o
  formato antigo de estoque (lista de insumos).

## Leitor de controle

O botão **Ler controle conectado** (dentro de cada equipamento) usa a API WebHID. Requisitos:

- **Chrome ou Edge** no computador (Firefox e Safari não têm WebHID).
- Site aberto por `https` (como no GitHub Pages) ou `http://localhost`.
- Controle ligado por **cabo USB**; o navegador pede permissão para o dispositivo.

| Controle | Lê |
|---|---|
| DualSense | série, cor, modelo da placa, endereço Bluetooth |
| DualSense Edge | série, cor, endereço Bluetooth |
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

## Publicando no GitHub Pages

O repositório já tem o workflow `.github/workflows/deploy.yml`. Para ativar:

1. No GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, escolha **GitHub Actions**.
3. A cada push na branch `main`, o site é testado, construído e publicado. O endereço aparece na própria
   página de Settings → Pages (e na aba **Actions**, no fim do deploy).

Em todo Pull Request, o workflow `ci.yml` roda os testes e confere se o site compila.

## Como o código está organizado

```
src/
  main.jsx            ponto de entrada do React
  App.jsx             tela principal: menu, abas e janelas
  AppContext.jsx      estado global: banco de dados, mensagens, confirmação e impressão
  constants.js        status, formas de pagamento, cores, links
  styles.css          estilos (tema escuro, layout do computador e do celular, impressão)
  lib/                regras do sistema, sem nada de tela (e com testes)
    model.js          estrutura dos dados, limpeza de dados importados, localStorage
    regras.js         regras de OS, estoque, vendas, relatórios e avisos
    formOS.js         ajuda do formulário da OS
    backup.js         exportar e importar
    exemplo.js        dados fictícios para testar
    leitorControle.js leitura de controles PlayStation (WebHID)
    utils.js          dinheiro, telefone, datas, texto
  components/         as telas (uma por aba) e as janelas
    impressao/        o que sai no papel/PDF
```

A ideia central: **as regras ficam em `src/lib`** (funções simples que recebem o banco e devolvem o resultado) e
**as telas em `src/components`** só mostram dados e chamam essas regras. Por isso as regras têm testes automáticos
(`*.test.js`) e as telas são mais curtas.

## Tecnologias

React 19, Vite, Vitest (testes) e GitHub Actions. Sem bibliotecas de interface nem de estado: só React.

## Créditos e licença

- Projeto sob licença MIT (arquivo `LICENSE`).
- O leitor de controles foi adaptado do [DualShock Tools](https://github.com/dualshock-tools/dualshock-tools.github.io)
  (MIT, © the_al). Veja `NOTICE.md`.
