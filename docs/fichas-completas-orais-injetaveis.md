# Fichas completas orais e injetáveis — 17/12/2026

Pedido da proprietária: gravar o Word
`Fichas_completas_-_ativos_orais_e_injet_veis.docx` com as fichas
completas dos ativos orais e injetáveis. Peptídeos ela avisou que
por enquanto não tem.

## Inventário do Word

- 1 tabela de 70 linhas, 16 vazias no início, **54 fichas**:
  **30 orais e 24 injetáveis**, sem duplicadas entre si, nenhuma
  fundida nem truncada (dose colada no título da primeira pesquisa
  em Creatina e Leucina foi separada na extração).
- **Orais:** 30 das 33 magras. **Não vieram Ácido ascórbico, Ácido
  R-Alfa Lipóico e Actrisave** — continuam magras.
- **Injetáveis:** todas as 24 que restavam (23 magras + Vitamina B6
  incompleta). Mas 23 vieram no mesmo formato já importado na
  Etapa 6, com referências ainda como placeholder ("Referências
  serão adicionadas em breve") e, na maioria, "Nenhuma interação
  documentada": quase nada de conteúdo novo. A exceção é a
  **Vitamina B6**, que veio em formato de ficha oral completa, com
  mecanismo, pesquisas e interações que faltavam na injetável.

## O que foi gravado

Script reproduzível
`scripts/importar-fichas-completas-orais-injetaveis.py` (extrai o
Word para a fonte versionada
`data/fontes/fichas-completas-orais-injetaveis.json` e aplica em
`data/ativos.json` com união sem duplicar; idempotente — segunda
rodada com arquivo idêntico).

Acréscimos líquidos na base:

- **146 benefícios, 93 pesquisas/referências, 161 sinergias e
  87 interações** novas, além de apelidos, frases de o que é,
  observações, contraindicações e mecanismo unidas sem apagar nada
  anterior, e 32 protocolos mencionados novos;
- nas injetáveis magras, só acréscimos pontuais extraídos das
  observações: sinergia citada em frase (Vitamina A, HMB,
  Geranilgeraniol, SAMe, L-Prolina, Colina, Metionina) e
  contraindicação citada (Vitamina A, L-Fenilalanina).

## Completude — selo só saiu onde realmente completou

- **Oral: 30 fichas deixaram de ser magras** (200 → 230 completas
  de 233). Cimicifuga racemosa e Red Orange seguem sem interações
  conhecidas porque a própria ficha diz que nenhuma está
  documentada.
- **Injetáveis: a Vitamina B6 completou** (mecanismo, 3 pesquisas e
  25 sinergias entraram; 32 → 33 completas de 56). As **23 magras
  continuam magras**: sem pesquisas novas, não seria honesto tirar
  o selo. Para completarem, precisam de referências/pesquisas (e,
  na maioria, interações/sinergias e contraindicações) — o que
  falta em cada uma está no relatório de incompletas restantes.
- **Peptídeos: 6 incompletas**, sem material novo, como avisado.
- **Tópico: nenhuma** incompleta.

## Divergências — nada resolvido sozinho

- **Vitamina B6 injetável**: a ficha veio em formato oral — dose
  típica "25mg" × dose injetável exibida (deficiência/antídoto) e
  meia-vida detalhada × "Variável; P5P plasmático com meia-vida de
  dias" viraram pendências abertas com selo Conferência pendente.
  Os 26 protocolos mencionados dela são orais (cápsula/sachê) e
  **não** entraram como menção da apresentação injetável.
- Categoria e evidência das demais conferem com a base (L-Fenilalanina
  e Colina vieram sem categoria preenchida no Word; mantida a da base).

## O que ainda falta

Relatório completo, por aba e com o que falta em cada ficha, em
`docs/fichas-incompletas-restantes.md` e
`docs/fichas-incompletas-restantes.xlsx` (regenerados por
`scripts/gerar-relatorio-fichas-incompletas.py`):

- **Oral: 3 magras** — Ácido ascórbico, Ácido R-Alfa Lipóico,
  Actrisave;
- **Injetáveis: 23 magras** — faltam sobretudo pesquisas/referências
  (todas), interações/sinergias, contraindicações e concentração
  da ampola;
- **Peptídeos: 6 incompletas** — aguardando material;
- **Tópico: nenhuma**.

Total ainda magra/incompleta: **32** (antes 63).

## Revisão com os 3 orais acrescentados — 17/12/2026, à noite

A proprietária reenviou o Word como
`Fichas_completas_-_ativos_orais_e_injet_veis-29ff107d.docx`,
acrescentando Ácido ascórbico, Ácido R-Alfa Lipóico e Actrisave.

- **Conferência:** 1 tabela de 58 linhas, 1 vazia e **57 fichas**
  (33 orais + 24 injetáveis). Comparado ao Word anterior, só os
  3 orais são novos; as outras 54 fichas conferem idênticas, sem
  alteração de conteúdo.
- **Os 3 vieram completos** pelo mesmo critério das demais orais:
  benefícios, observações, contraindicações, sinergias, mecanismo
  de ação e pesquisas/referências preenchidos. Ácido ascórbico
  trouxe 3 interações, Ácido R-Alfa Lipóico 1 e Actrisave declarou
  nenhuma interação documentada. Dose típica, meia-vida, categoria
  e evidência conferem com a base — **nenhuma divergência nova**.
- **Gravado:** mesmo script reproduzível e idempotente, fonte
  versionada regenerada com as 57 fichas; segunda rodada sem
  acréscimo e arquivo idêntico. As 3 perderam o selo de incompleta:
  **Oral 233 de 233 completas**.
- **Ainda incompletas: 29** — Oral 0 · Injetáveis 23 magras ·
  Peptídeos 6 · Tópico 0. Lista e planilha regeneradas em
  `docs/fichas-incompletas-restantes.md` e `.xlsx`.
