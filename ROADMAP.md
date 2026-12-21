# Roadmap

O que já foi feito e o que falta, em ordem. Marque `[x]` ao terminar e escreva em uma linha o que mudou.
Como o código está organizado: [GUIA-DO-CODIGO.md](GUIA-DO-CODIGO.md).

## Feito

### Base
- [x] Sistema refeito em React + Vite, com dados no navegador (localStorage) e testes com Vitest.
- [x] Verificação automática em todo PR (testes e build no GitHub Actions); publicação na Vercel.
- [x] Backup em arquivo JSON (exportar e importar), com lembretes de horário e cópia guardada antes de importar.
- [x] Leitor de controle PlayStation por USB (WebHID): preenche série, cor e modelo da placa.
- [x] Anotações livres e janela de ferramentas (links úteis).
- [x] Aba Configurações: técnicos, nome e CNPJ da loja, condições de serviço (só no navegador e no backup).

### Ordens de serviço
- [x] OS com vários equipamentos; cada um com status, técnico, valores, pagamento, garantia, insumos e produtos.
- [x] Comprovantes de entrada (duas vias) e de saída (termos de garantia, valores), em A4.
- [x] Garantia de 30 a 365 dias escolhida ao gerar o PDF de saída; condições de serviço nas Configurações.
- [x] Nova OS guiada pelo tipo de equipamento, com atalhos de frases no Controle.
- [x] Janelas só fecham pelo X ou pelos botões (Esc e clique no fundo não fecham).
- [x] Status "Descartado" para o aparelho que não volta ao cliente.
- [x] Status com nomes mais claros e novo "Aguardando peça"; nomes antigos convertidos sozinhos.
- [x] Seções recolhidas na OS, acessórios com "já foi pago" ao lado, logo e margens na impressão.
- [x] **Atalhos do Controle refeitos:**
  - os 8 defeitos mais comuns na frente;
  - o diagnóstico aparece só depois de marcar um defeito;
  - Esquerda/Direita no próprio botão (analógico, tampas, troca de analógico, magnético);
  - caixa de botões de PlayStation e Xbox, escolhida pelo campo Aparelho;
  - "Cliente não quer fazer…" com as recusas numa frase só;
  - janela da OS com até 900 px de largura.
- [x] **Atalhos do Console:** mesmo painel do Controle, com 8 defeitos na frente, sugestões que mudam conforme o
      aparelho (PS4, PS5, PS3, Xbox One/Series, Xbox 360), itens de um console só (metal líquido no PS5), opção no
      botão (cooler parado/barulho, tamanho do HD) e recusas. Lista tirada das OS de console do sistema antigo.
- [x] OS Geral sem atalhos (some o botão "Usar atalhos de Controle"); o painel aparece pelo campo Equipamento.
- [x] Campos por tipo: "Ler controle conectado" só no Controle; "Modelo da placa" trocado pelo Modelo do catálogo;
      Console sem Cor.
- [x] Status enxutos: 8 na lista ("Pronto para retirada" virou "Consertado") e switch "Retirado" ao lado, que só liga
      com Consertado, Recusado ou Sem conserto; nomes antigos convertidos sozinhos.
- [x] "Já foi pago" e "Cliente já pagou" viraram switch; botão "Ver OS inteira" (janela da OS em 50%, só no computador).
- [x] Botão "📝 Observação" nas OS em aberto: a observação vai para a aba Anotações (filtros Todas/Das OS/Livres),
      com o resumo da OS; tocar abre a OS, e dá para editar ou remover só a observação.
- [x] Botão "Resumo" na lista de OS: aparelho, defeito, diagnóstico, acessórios e entrada em todos os cards.

### Estoque, vendas e relatórios
- [x] Insumos separados dos produtos para revenda; baixa automática ao salvar a OS e estorno ao editar ou excluir.
- [x] Quantidade mínima com aviso de "abaixo do mínimo", histórico de movimentação e relatório de estoque impresso.
- [x] Vendas avulsas.
- [x] Relatórios de OS por período, com forma de pagamento; histórico do estoque por período.

### Clientes e catálogo
- [x] Janela do cliente com todas as OS dele; aviso de cliente repetido (mesmo nome ou telefone).
- [x] Catálogo em 4 níveis (Equipamento › Marca › Aparelho › Modelo) em colunas com filtro.
- [x] Busca de OS por número de série; filtro por tipo e por aparelho.

### Avisos
- [x] Lista de OS paradas há 30 dias ou mais, com ordenação e filtros.
- [x] "Abrir no WhatsApp" com a mensagem pronta e "Avisar todos" (uma conversa por clique).

### Visual
- [x] Tema escuro; Select e lista de sugestões próprios, animados e usáveis pelo teclado.
- [x] Animações de entrada e saída, expandir/recolher e campo que pisca ao ser preenchido sozinho.
- [x] Aviso de erro que some sozinho em 10 s e fecha com um clique.

## Próximos passos

- [ ] Atalhos de frases para Notebook e Desktop (Controle e Console já têm; receita no GUIA, "Como criar atalhos
      para outro tipo").
- [ ] Observações visíveis para outro técnico em outro computador (hoje só no mesmo navegador ou pelo backup;
      precisa de um servidor).
- [ ] Nova paleta de cores (as cores já estão em variáveis no `:root` de `src/styles.css`).
- [ ] Atalhos do Controle: quando uma recusa é desfeita, a frase do serviço volta para o fim do "Problema constatado"
      em vez do lugar de antes. Decidir se vale guardar a posição.
