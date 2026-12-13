# Etapa 6 — Injetáveis (56 apresentações)

Registro de construção, decisões de ligação e testes. Construído
localmente sobre o commit `a5a8cb9` (Dose por Indicação, Linha do
Tempo e destaque de dose). Sem push/deploy até aprovação da
proprietária — a publicação é feita depois, com o teste dela no link.

## O que entrou

- **56 apresentações injetáveis** importadas das 56 fichas completas
  do Word da proprietária (`Injet_veis.docx`, cobertura 56/56 do
  resumo `Injetaveis.pdf`) por `scripts/importar-injetaveis.py`
  (reproduzível e idempotente). Fontes versionadas em
  `data/fontes-injetaveis/` (transcrição do Word, cards do resumo e
  extração dos prints de conferência).
- **Modelo substância + apresentações**: cada registro de
  `data/ativos.json` é uma apresentação (oral/injetável/tópica)
  ligada por `substancia_id`, com ficha, dose, evidência e meia-vida
  próprios. Contagens: **Oral 233 · Injetáveis 56 · Peptídeos 0
  (vazio honesto) · Tópico 3** = 292 apresentações de **262
  substâncias**. Os IDs orais não mudaram, preservando os links dos
  205 protocolos.
- **30 injetáveis são apresentação nova de substância que já era
  oral** (vitaminas B1/B2/B3/B5/B6/B12/C/D3/A/E/K2, Biotina,
  Magnésio, Selênio, Cobre, Ácido alfa-lipóico, Coenzima Q10,
  L-Carnitina, Taurina, Arginina, Glutamina, Resveratrol, NAC, BCAA,
  L-Tirosina, Morosil, PQQ, Silício orgânico, Colina, Metionina),
  com id `<oral>--injetavel` e navegação "Mesma substância, outra
  apresentação" nas duas fichas.
- **26 são substância própria** (novas na base ou forma/sal
  diferente do oral, abaixo): Complexo B, Ácido fólico, Vitamina
  K1, Cálcio (gluconato), Fósforo, Zinco, Manganês, Cromo,
  Glutationa, NAD+, DMAE, MIC, Glicina, Complexo de aminoácidos,
  Ácido deoxicólico, Procaína/Gerovital H3, Ferro EV, HMB,
  L-Fenilalanina, Baicalina, Curcumina lipossômica,
  Geranilgeraniol, NADH, Timomodulina, SAMe e L-Prolina.
- **Ficha completa do injetável**: Visão Geral com Dose por
  Indicação (102 indicações, dose em pílula verde, frequência e via
  normalizada + observação), Linha do Tempo de Resultados (82
  períodos), O que é, Benefícios, Mecanismo, Observações,
  Contraindicações quando marcadas na ficha, componentes de blends,
  classificação, reconstituição e notas de importação/revisão;
  Protocolos distinguindo **protocolos orais ligados** (com
  vai-e-volta e seta de retorno para a apresentação de origem) de
  **menções a protocolos injetáveis** (123 menções, 26 títulos, sem
  composição: sem link falso, com aviso honesto); Pesquisa com
  referências reais (14 fichas, 20 referências) ou aviso honesto
  (42); Sinergia só com sinergias/interações (17 pares).
- **Busca e filtros** funcionam na aba Injetáveis (nome, apelidos —
  incluindo marcas como Citoneurin e Tationil — e componentes;
  categoria e evidência), com dose típica destacada nos cards.

## Decisões nos ambíguos (para revisão da proprietária)

Nada de fusão silenciosa: forma/sal diferente virou substância
própria ligada por `relacoes` (link "Formas relacionadas" nas duas
fichas). Registro completo também em
`meta.etapa6_injetaveis.decisoes_ambiguos` no JSON.

- **Zinco injetável** (sulfato/cloreto) ≠ Zinco quelado e Zinco
  carnosina orais → substância própria relacionada.
- **Ferro EV** (sacarato/carboximaltose) ≠ Ferro quelado/bisglicinato
  orais → substância própria relacionada; apelido "Bisglicinato
  ferroso" removido da ficha injetável por ser a forma oral; via EV
  saiu do nome.
- **Curcumina lipossômica** ≠ Curcumina e Cúrcuma orais →
  substância própria relacionada.
- **Cromo injetável** (cloreto) ≠ Picolinato de cromo oral →
  substância própria relacionada.
- **Ácido fólico (B9)** ≠ Metilfolato e Ácido folínico orais →
  substância própria relacionada; apelidos dessas formas removidos.
- **Cálcio (gluconato)** ≠ cálcios orais (citrato, quelado,
  D-glucarato) → substância própria relacionada.
- **Vitamina B12**: mesma substância do oral Vitamina B12 (a ficha
  cita ciano/hidroxo/metil/adenosilcobalamina); Metilcobalamina
  oral fica como forma relacionada, sem fusão.
- **Vitamina C**: mesma substância do oral Vitamina C; Ácido
  ascórbico oral (separado desde a Etapa 1) fica relacionado.
- **Vitamina K1 × K2 separados**: K1 (fitomenadiona) é substância
  própria, classificação corrigida e apelido de K2 removido; K2
  MK-7 injetável é apresentação da substância oral Vitamina K2 MK-7.
- **Magnésio injetável** (sulfato) ligado à substância Magnésio
  oral genérica, sem fundir os sais orais específicos.
- **Blends como ativo composto** com componentes listados: Complexo
  B (B1+B6+B12), MIC (metionina+inositol+colina), BCAA
  (valina+leucina+isoleucina) e Complexo de aminoácidos (pool).
- **Vitamina B6**: ficha do Word sem mecanismo e sem dose típica;
  dose veio do resumo, marcada na ficha; mecanismo "não informado".
- **Doses PO** dentro de ficha injetável (8 indicações contendo via
  oral, 6 só PO): ficam como observação da apresentação injetável,
  sem inventar apresentação oral nova.
- Nomes aportuguesados/limpos (via fora do nome: D3 IM, Ferro EV,
  "injetável" no título), com o nome original e nomes em inglês
  preservados como apelidos buscáveis.

## Selos honestos

- **Ficha magra** (23): 1 dose por indicação, 1 período de linha do
  tempo e sem referências — DMAE, Procaína/Gerovital H3, B2, B3, A,
  E, K2 MK-7, BCAA, HMB, L-Tirosina, L-Fenilalanina, Baicalina,
  Curcumina lipossômica, Geranilgeraniol, Morosil, NADH, PQQ,
  Timomodulina, SAMe, L-Prolina, Silício orgânico, Colina,
  Metionina.
- **Ficha incompleta** (1): Vitamina B6 (sem mecanismo).
- **Revisão clínica pendente** (2): Morosil e Silício orgânico
  injetáveis, como aprovado.
- **Dose em ampola sem concentração** (20 fichas): Complexo B, B5,
  A, E, K2 MK-7, Ferro EV, BCAA, HMB, L-Tirosina, L-Fenilalanina,
  Baicalina, Curcumina lipossômica, Geranilgeraniol, Morosil,
  Timomodulina, SAMe, L-Prolina, Silício orgânico, Colina,
  Metionina. (Selênio e CoQ10 citam ampola com dose/concentração,
  por isso sem selo.)

## Testes

Ver relatório da etapa na conversa: build de produção, contagens
233/56/0/3 e 102/82/123/26 conferidas nos dados, busca por apelido
(Tationil, Citoneurin, NAC), fichas de Glutationa e Complexo B
conferidas contra os prints, vai-e-volta ativo ↔ protocolo oral
preservado (incluindo origem na apresentação injetável), rotas
protegidas sem sessão e grep de segredos limpo.

## Pendências

- Teste da proprietária após publicar: aba Injetáveis (56), abrir
  Glutationa e Complexo B (Dose por Indicação e Linha do Tempo),
  abrir NAC oral ↔ injetável, vai-e-volta com protocolo e Sair.
- Documento dos 26 protocolos injetáveis completos, quando ela
  enviar: menções viram registros linkados na Biblioteca de
  Protocolos.
- Revisão dela: decisões dos ambíguos acima, Morosil/Silício
  injetáveis, concentrações das ampolas e mecanismo da B6.
