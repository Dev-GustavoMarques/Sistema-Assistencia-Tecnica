# Instruções para o Claude neste repositório

Sistema de uma assistência técnica de videogames (ordens de serviço, estoque, vendas, relatórios, backup e leitor de controle).
React 19 + Vite, testes com Vitest, dados no localStorage do navegador, publicado na Vercel. O repositório é **público**.

## Publicação (regra mais importante)
- Só código funcional e documentação pública vão para o GitHub.
- **Nunca** colocar em arquivos do repositório (código, comentários, testes, exemplos, commits, PRs): CNPJ, nome da loja,
  telefones, nomes de clientes, valores ou textos reais da loja. Use dados inventados. Os dados reais ficam no navegador e no backup.
- `commit`, `push` e abertura de PR só são feitos quando o usuário os menciona no pedido (ex.: "faça o commit", "faça o PR"). Sem essa menção, não faça.
- **Merge** só com autorização clara e explícita do usuário. Pedido de PR, CI verde ou aviso automático de hook não autorizam merge.
- Mudanças no código: só faça commit se o usuário pedir. Se não pedir, entregue os arquivos alterados em `.zip` (veja "Como entregar mudanças").
- PR e commit não mencionam `GUIA-DO-CODIGO.md` nem `ROADMAP.md`: são arquivos só locais (estão em `.git/info/exclude`).
- Commits e PRs terminam com as linhas de atribuição que a sessão indicar.
- Não abra PR enquanto o usuário não pedir. Quando pedir, o PR é de cada alteração pronta: não é preciso juntar várias funções antes de publicar.

## Documentação a cada alteração
- Atualize o `README.md` (o que o sistema faz, para quem usa) e o `GUIA-DO-CODIGO.md` (como o código é organizado).
- Atualize também o `ROADMAP.md` local, marcando o que foi feito.

## Como entregar mudanças ao usuário
- O usuário testa no próprio computador. Envie os arquivos alterados em `.zip`, com os caminhos preservados, para ele extrair por cima do projeto.
- Para mudanças visuais, envie prints reais do navegador.
- Antes de entregar: `npm test` e `npm run build`, e teste no navegador em desktop e em celular, conferindo erros no console.

## Visual
- Estilização e mudanças visuais seguem a mesma regra de PR das demais: só quando o usuário pedir.
- Mudanças funcionais vão em branch separada da estilização.
- Pedido de **modelo visual** (layout, aparência, "como ficaria"): entregar só o visual, como protótipo estático em
  HTML + print PNG, sem mexer no código do sistema. Só implementar no código quando o usuário pedir. Objetivo: gastar
  menos tokens enquanto o visual ainda está sendo decidido.
- As cores do sistema são variáveis em `src/styles.css` (`:root`). Não trocar a paleta sem pedido: isso é uma etapa futura.
- Em exemplos de design, priorizar modo escuro. Nada de fundo branco.
- **Para toda mudança visual, sempre estilize:** animação de entrada e de saída para o que aparece e some (itens de lista,
  avisos, blocos), expandir/recolher animado para o que abre e fecha, e listas de seleção estilizadas (o `Select` de
  `Campos.jsx` e o `CampoSugestao`, nunca o `<select>`/`<datalist>` do navegador). Aplique também aos elementos
  semelhantes. Use as peças de `src/components/animacao.jsx` e as classes `an-` de `src/estilo.css`.
- Impressão: A4 no Windows, pelo navegador (comprovantes e relatórios).

## Código
- As regras (estoque, OS, relatórios) ficam em `src/lib/`, sem nada de tela, e têm testes em `*.test.js`.
- Telas ficam em `src/components/`.
- Classes novas de CSS usam prefixo para não colidir: `cp-` no comprovante, `at-` nos atalhos, `an-` nas animações, `ls-` no Select. Não reutilize `.os`, `.seg` nem `.chip`.
- Comente todo o código em português, explicando o que cada parte faz e por quê: componentes, funções, regras, estilos, testes, scripts, workflows de CI e arquivos de automação. Ao alterar um trecho, mantenha os comentários dele corretos.

## Como trabalhar com o usuário
- Responda em português do Brasil, de forma direta e concisa.
- Não concorde por padrão: aponte primeiro o ponto fraco de uma ideia ou decisão. Sem elogio vazio.
- Quando algo não puder ser feito, diga isso logo na primeira frase.
