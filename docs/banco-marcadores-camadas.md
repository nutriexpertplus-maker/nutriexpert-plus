# Banco de marcadores em camadas (30/12/2026)

Aprovado pela proprietária em 30/12/2026: "constrói o banco em
camadas, integrativa provisória já governando com rótulo".
Proposta e inventário em
`~/workspace/proactivity/nutriexpert-livros-exames/`.

## Estrutura

`data/banco-marcadores-camadas.json` é gerado por
`scripts/gerar-banco-marcadores-camadas.py` a partir de fontes
versionadas e sanitizadas (sem identificação pessoal):
`data/marcadores.json` (92), `data/catalogo-marcadores.json` (831),
`data/fontes-marcadores/livros-exames-candidatos.json` (406 dos
livros + 41 novos), `ryuza-valores-ideais-candidatos.json` e
`sara-candidatos.json`.

Contagens: 900 identidades únicas = 92 análise principal + 774
catálogo expandido + 7 painéis (componentes ligados, não lançáveis
como marcador) + 27 novos aguardando decisão. Dos 831 do catálogo,
50 fundiram em marcador de análise (variantes por
amostra/método/tempo guardadas na ficha) e 7 viraram painel. Os
406 dos livros = 83 dos 92 + 323 do catálogo; 9 dos 92 sem
cobertura declarados (Padrão do dia (TAP), Relação A/G, TRAb e os
anticorpos Candida/Helicobacter). Os 41 novos: 14 sinônimos
ligados à identidade existente e 27 candidatos aguardando decisão
dela (calcitriol virou candidato: é vitamina D 1,25, distinta da
25-OH, e não tinha alvo real no catálogo).

## Camadas de cada ficha

Identidade (nome, sinônimos, variantes, situação, grupo) ·
referência normal dos livros (fonte, página, valor original,
unidade, contexto; Caquet em g/L/mg/L com conversão pendente de
conferência — nenhuma faixa de livro é utilizável ainda: 256
identidades com candidata/divergência para conferir em lotes) ·
integrativa (candidatas Ryuza livro/tabela/pediátrico, SARA,
Gabriel de Carvalho como interpretação) · decisão dela.

## Integrativa provisória governando

57 marcadores com faixa provisória governando (37 Ryuza/SARA + 20 Gabriel de Carvalho como única integrativa utilizável; ver `docs/gabriel-carvalho-valores-ideais.md`) alertas, barrinha,
comparativo e relatório, sempre com o rótulo "integrativa
provisória, aguardando sua revisão" e a fonte. Escolha provisória
declarada e trocável: no hemograma, Ryuza livro antes da tabela e
do SARA; fora dele, tabela adulta Ryuza quando o valor é
inequívoco. Albumina, insulina basal, T3 total e cortisol basal
ficaram sem governante por ambiguidade de unidade/valor. Faixa por
sexo só governa com sexo conhecido. Vitamina D 50–70 ng/mL é a
faixa decidida dela e manda acima de qualquer provisória
(Ryuza 40–60 e SARA >50 ficam como divergência visível).
Plaquetas: provisória de consenso integrativo 250.000–300.000/mm³
(tabela Ryuza e Gabriel; teto SARA igual), corrigida em 30/12/2026
a pedido dela; livro Ryuza 150.000–250.000 e SARA por sexo como
divergências visíveis na técnica.

## Uso no sistema

Busca única com filtros (situação, grupo, camada) em
`/bibliotecas/marcadores`; ficha única em camadas; rota antiga de
catálogo fundido redireciona para a ficha única. Nova Análise
lança análise principal + catálogo expandido (painel e novo
aguardando decisão fora). Leitor de laudos reconhece os 92 + lote
do catálogo presente nos livros com nome específico; unidade do
catálogo ainda não conferida mantém valor/unidade do laudo com
aviso, sem conversão inventada; conferência item a item continua
obrigatória.

## Fonte futura

`lib/importador-fonte-integrativa.ts`: material integrativo
completo entra como fonte versionada, com diff
(confirma/diverge candidata/diverge decidida/sem marcador).
Aplicar exige aprovação item a item; candidata anterior vira
"substituída" preservada; faixa decidida nunca troca
automaticamente.

## Pendências dela

Publicar (aprovação) e testar logada; conferir referência normal
dos livros em lotes (começar pelos 83 dos 92); revisar as 57
provisórias grupo a grupo (hemograma primeiro); decidir os 27
novos; anexar o material integrativo completo quando conseguir.
Calixto-Lima obra completa encaixado em 30/12/2026 como camada
técnica (ver `docs/calixto-lima-banco.md`): 63 marcadores, 13
padrões, 5 divergências, página da edição completa a registrar
antes de qualquer faixa virar utilizável.

## Regra de prioridade da faixa (30/12/2026)

Decisão da proprietária: a análise sempre prioriza a integrativa
(decidida por ela, depois provisória governando). Sem integrativa
utilizável, usa a melhor referência normal conferida dos livros,
rotulada como normal na tela técnica e sem poluir o PDF
(`faixaAnalisePara` em `lib/marcadores.ts`, usada no relatório e
na leitura do resultado). Teste em
`scripts/testar-banco-marcadores.mjs`.

## Cópia da tabela Ryuza recebida (30/12/2026)

A proprietária enviou novamente a Tabela de Valores Ideais da
Dra. Ryuza Gonçalves (5 páginas). Conferência item a item contra
a tabela adulta já registrada e contra a extração completa de
107 itens + 9 razões: mesmos marcadores e faixas, sem acréscimo
nem divergência nova. Descartada como repetida, sem alterar o
banco nem qualquer faixa governante ou decidida.

## Lote 1 do curso Gabriel de Carvalho — exames (30/12/2026)

Aprovado pela proprietária junto dos demais lotes do curso.
Painel intestinal (47 itens, 41 identidades novas lançáveis,
14 provisórias governando rotuladas; unidade ausente fica
candidata sem governar), matriz por 8 sistemas funcionais
agrupando alterados no relatório, espécime hormonal
soro/urina/saliva na ficha e painéis autoimunes. Banco:
941 identidades, 71 provisórias governando + 1 decidida
(Vitamina D 50–70 intacta). Detalhe, divergências e
pendências em `docs/gabriel-curso-lote1-exames.md`.

## Lote Pujol — valores ótimos + hormônios (30/12/2026)

Aprovado pela proprietária após os lotes Gabriel: terceira fonte
integrativa provisória (70 itens, 8 identidades novas, 19
governando rotuladas; confirmação onde coincide, divergência
visível sem troca silenciosa, unidade ambígua sem governar).
Hormônios por sexo/idade/fase do ciclo ligados ao passo
DUM/menopausa (`variantes_contexto`: só governa com o contexto
conhecido) e cortisol salivar em curva por horário. Do documento
hormonal entrou só o acréscimo hormonal; repetições viraram
divergência interna visível (17). Banco: 949 identidades,
90 provisórias governando + 1 decidida (Vitamina D 50–70
intacta). Detalhe em `docs/pujol-valores-otimos-hormonais.md`.
