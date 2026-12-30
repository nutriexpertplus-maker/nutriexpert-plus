# Relatório da seleção com os resultados de verdade (30/12/2026)

Defeito relatado pela proprietária com print: subiu os exames um a
um, selecionou todos no histórico para gerar o relatório temporal
e saiu relatório puro — "Análise de 0 marcadores em 5 coletas",
"Nenhum marcador fora da faixa", sem marcadores alterados.

## Causa

`RelatorioConjunto` montava a tela assim que paciente/análises
chegavam, com a lista de resultados ainda vazia (busca separada,
depois). `RelatorioModelo` congela o texto inicial no estado na
primeira montagem; quando os resultados chegavam, a tabela
atualizava, mas o texto editável/PDF continuava o vazio da
montagem — "0 marcadores". Agravante: o corte "análises até a
atual" derrubava exame selecionado quando dois empatavam na data
de coleta (6 selecionados, 5 coletas no texto).

## Correção

- Conjunto só monta com os resultados em mãos (busca antes de
  liberar a tela).
- Editor sincroniza o texto quando os dados chegam/corrigem:
  seções não editadas recebem o texto novo, edição manual dela é
  preservada (`mesclarRegeneracao`).
- Seleção do histórico entra inteira (`incluirTodasAnalises`),
  inclusive exames com a mesma data.
- Leitura atual = resultado mais recente de cada marcador entre
  as coletas selecionadas; marcador só de exame antigo continua
  analisado.
- Análise integrada ganha "Marcador por marcador": valores por
  data, faixa que governa (integrativa primeiro; sem ela, normal
  conferida dos livros), tendência temporal e interpretação
  alto/baixo quando fora da faixa — além de matriz por sistemas,
  correlação queixas × alterados, objetivos e itens escolhidos.
  PDF limpo, sem referências/poluição; editável como antes.
- Exame selecionado sem nenhum marcador lançado bloqueia a
  geração na ficha, nomeado pela data/laboratório, em vez de
  relatório vazio em silêncio. Conjunto já criado com exame vazio
  mostra o bloqueio nomeado na tela (fora do PDF).

Teste: `scripts/testar-relatorio-conjunto-resultados.mjs` (22/22,
dados fictícios: seis exames, selecionar todos, gerar).
