# Relatório v5 — última data, plaquetas e análise integrada limpa (30/12/2026)

Correções apontadas pela proprietária no relatório gerado (v5),
comparado ao relatório modelo limpo que ela aprovou.

## 1. Resumo usando coleta antiga como principal

Causa: "exame mais recente" era só a última análise da lista
ordenada. Como ela sobe um exame por vez, dois arquivos da mesma
coleta (ex.: hemograma e tireoide de 22/12/2026) são análises
separadas — o marcador do outro arquivo da mesma data caía como
"histórico" de coleta antiga no resumo.

Correção em `lib/relatorio-modelo.ts`: a coleta mais recente é a
**maior data**, com **todos os exames daquela data**. Marcador
alterado em qualquer exame da data mais recente manda no resumo,
na conduta e na prescrição, com valor e data ao lado. Teste
fictício com datas fora de ordem e dois exames na mesma data em
`scripts/testar-relatorio-notebooklm.mjs`.

## 2. Faixa de plaquetas

O que cada fonte nossa diz (integrativa primeiro, regra dela):

| Fonte | Faixa |
|---|---|
| Ryuza — livro vol. 1 (hemograma) | 150.000–250.000/mm³ |
| Ryuza — tabela adulta de valores ideais | 250.000–300.000/mm³ |
| Gabriel de Carvalho — tabela de valores ideais | 250.000–300.000/mm³ |
| SARA Health | H 250.000–300.000; M 180.000–300.000/mm³ |
| Normal dos livros (técnica) | Maria José 130.000–400.000; Caquet 150.000–400.000 (e 150.000–500.000 na tabela); apostila 150.000–450.000; Calixto-Lima 150.000–400.000/mm³ |

A provisória governando era a do livro da Ryuza (150–250 mil),
escolha declarada "livro antes da tabela no hemograma" — mas ela
diverge do consenso integrativo: a tabela da própria Ryuza,
Gabriel e o teto da SARA convergem em **250.000–300.000/mm³**.
Correção no gerador (`scripts/gerar-banco-marcadores-camadas.py`)
e no banco regenerado: governa 250–300 mil provisória rotulada;
o livro fica candidata com divergência visível na ficha técnica,
sem escolha silenciosa. Valor acima de 300 mil continua acima da
faixa integrativa; a referência normal dos livros segue na
técnica para conferência.

## 3. Análise integrada poluída

A tabela já traz todos os marcadores. A seção repetia marcador
por marcador (inclusive dentro da faixa), contagem de
tendências, matriz por sistemas, correlação QRM e razões.

Agora a Análise integrada traz **só as alterações do exame mais
recente, com interpretação e conduta** (suportes do banco com
dose), uma linha para alterados históricos sem resultado na data
mais recente e a correlação das queixas — sem anamnese, sem
repetir a tabela, no formato limpo do relatório modelo.

## Testes

Novo caso fictício (mesma data fora de ordem, plaquetas,
integrada limpa) em `testar-relatorio-notebooklm.mjs` (34/34);
`testar-banco-marcadores.mjs`, `testar-relatorio-conjunto-resultados.mjs`
e `testar-relatorio-modelo.mjs` atualizados para a faixa e a
integrada novas. Suíte inteira, `tsc --noEmit` e build de
produção aprovados. Commit local, sem push/deploy.
