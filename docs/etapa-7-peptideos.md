# Etapa 7 — Peptídeos (65 fichas do Word da proprietária)

Pedido aprovado por Lucimar em 15/12/2026: "importa os 65 peptídeos
e publica". Construído e testado localmente; publicação (push +
Vercel) em seguida, pelo fluxo aprovado. Nenhuma etapa é dada como
concluída sem o teste dela no link.

## Fonte e conferência

- `Pept_deos.docx`: 65 fichas, cobertura **65/65** do resumo
  `Peptideos.pdf`, sem faltantes nem excedentes.
- **Cerebrolisina** vinha duplicada no Word (células 12 e 13): a
  primeira cópia truncada foi descartada; vale a completa, que
  contém tudo da primeira. Registrado na ficha.
- Fontes versionadas em `data/fontes-peptideos/`; script
  reproduzível e idempotente `scripts/importar-peptideos.py`
  (rodado 2× sem mudar o arquivo).
- Conflito resumo × Word: praticamente nenhum. O selo **"1ª linha"**
  do BPC-157 veio do resumo (categoria "Recuperação 1ª linha") e
  entrou como selo registrado, pois não consta no Word.

## Modelo e contagens

Uma substância com apresentações por via, como na Etapa 6:
**Oral 233 · Injetáveis 56 · Peptídeos 65 · Tópico 3** — 357
apresentações de **324 substâncias**. Os 292 registros anteriores
não mudaram (diff registro a registro vazio).

- **3 apresentações de substância existente**, sem duplicar:
  L-Carnitina (oral + injetável + peptídeo), NAD+ e Glutationa
  reduzida (injetável + peptídeo), com navegação "Mesma substância,
  outra apresentação" entre as fichas.
- **62 substâncias próprias novas.**
- Categoria da ficha exibida como **área/objetivo** (filtro da aba
  Peptídeos e bloco Classificação): GH/Secretagogos 10, Nootrópicos
  9, Emagrecimento 8, Biorregulador 8, Anti-aging 5, Hormonal 5 e
  outras 10 áreas. Filtro de evidência inclui **Aprovado Rússia
  (15)** e **Pré-clínico (2)**.
- Nomes aportuguesados com o original/inglês como apelido
  (Retatrutida, Mazdutida, Survodutida, Cagrilintida, Gonadorrelina,
  Kisspeptina, Ocitocina, Sermorrelina, Tesamorrelina, Ipamorelina,
  Timosina alfa-1, Cerebrolisina, Glutationa, L-Carnitina) — a busca
  acha pelos dois jeitos, e também por apelido/marca (Mounjaro →
  Tirzepatida) e por componente (Wolverine → KLOW).

## Ficha

- **Dose por Indicação** onde a fonte traz: BPC-157 (5), GHK-Cu (4)
  e TB-500 (4) — 13 cards em pílula verde, com origem registrada.
- **Tabela de Titulação** em cards por etapa: Tirzepatida
  (2.5 → 5 → 7.5 → 10 → 12.5 → 15 mg) e Semaglutida
  (0.25 → 0.5 → 1 → 1.7 → 2.4 mg, com semanas).
- **Linha do Tempo de Resultados**: 230 períodos em 59 fichas.
- Reconstituição como campo da apresentação; benefícios,
  mecanismo, observações, contraindicações extraídas e pesquisas
  (106 estudos em 59 fichas; nas magras, aviso honesto).
- **Protocolos**: 38 menções, 18 títulos únicos, em 15 fichas —
  título, objetivo e duração, sem composição e **sem link falso**,
  com aviso de que o protocolo completo ainda não foi importado.
  Protocolos orais ligados e o vai-e-volta ativo ↔ protocolo
  seguem como estavam.
- **Sinergia** só com combinações/interações e a legenda da
  proprietária: 72 interações, todas com parceiro ligado à ficha
  dele; sinergias no bloco Sinergias e o espelhamento "Também
  listado em" automático (agora também a partir das sinergias
  listadas como "A + B — texto").

## Selos honestos

- **6 fichas magras incompletas**: 5-Amino-1MQ, AICAR, L-Carnitina,
  Melanotan-II, MOTS-c e SLU-PP-332 (sem evidência/meia-vida/
  benefícios/linha do tempo/mecanismo/pesquisas na fonte).
- **9 doses vagas** ("conforme protocolos/fabricante"): Retatrutida,
  Adamax, Gonadorrelina, HCG, HMG, KLOW, Mazdutida, Survodutida e
  o blend Tesamorrelina + Ipamorelina.
- **1ª linha**: BPC-157 (do resumo, registrado na ficha).
- **Conferência pendente** nas 3 apresentações de substância
  existente (divergências entre vias, abaixo).

## Ambíguos — sem fusão silenciosa

Substância própria ligada por "Formas relacionadas", para revisão
dela: **KLOW** e **Tesamorrelina + Ipamorelina (blend)** como ativo
composto com componentes listados e ligados às fichas próprias;
**CJC-1295 DAC × CJC-1295 sem DAC**; **AOD-9604 × HGH Fragment
176-191**; **P21 (mimético) × Cerebrolisina**; **HGH 191AA**
(hormônio) × secretagogos. NAD+ (dinucleotídeo não-peptídico, como
a própria ficha diz) e L-Carnitina (não-peptídeo) entraram na aba
como vieram no material dela, com nota registrada.

## Pendências abertas novas (decidir depois)

Divergências entre vias em L-Carnitina, NAD+ e Glutationa
reduzida, registradas na ficha da apresentação peptídeo (bloco
"Conferência pendente — decidir depois" + selo) e em
`docs/pendencias-fichas-mescladas.md`. Nenhuma versão foi escolhida:

- **NAD+**: evidência "Em estudos clínicos" (peptídeos) ×
  "Manipulação" (injetável); dose IV 500–1000 mg (peptídeos) ×
  250–750 mg (injetável).
- **Glutationa reduzida**: evidência "Aprovado FDA/EMA"
  (peptídeos) × "Manipulação" (injetável); dose IV 600–2400 mg
  1–2x/sem + SC 200–600 mg (peptídeos) × 600–2400 mg IV lento
  1–2x/semana + 600 mg IM (injetável).
- **L-Carnitina**: sem evidência na ficha de peptídeos × "Aprovado
  ANVISA" (oral/injetável); dose 200–500 mg SC pré-treino + 1–3 g
  VO/dia (peptídeos) × 500 mg (oral).

Também seguem abertas, no ritmo dela: documento dos 18 protocolos
de peptídeos completos e as fichas incompletas que ela ainda
enviará.

## Testes locais aprovados

- Script rodado 2× idempotente (mesmo arquivo); contagens
  233/56/65/3, 324 substâncias, 13 doses por indicação, 230
  períodos, 38 menções/18 títulos, 72 interações ligadas.
- Diff registro a registro: os 292 registros anteriores intactos.
- Busca por apelido/componente conferida nos dados (Mounjaro,
  Glutathione, L-Carnitine, Wolverine, Tesamorelin, Cerebrolysin,
  Retatrutide).
- BPC-157 e Tirzepatida conferidos item a item contra a fonte
  (benefícios, pesquisas, Dose por Indicação/titulação, menções,
  interações).
- `tsc --noEmit` limpo; build de produção aprovado (12/12
  páginas); servidor local com `/login` 200 e biblioteca, fichas
  do BPC-157/Tirzepatida e protocolos redirecionando para o login
  sem sessão; nenhum segredo no diff.

## Roteiro curto de teste dela (após publicar)

1. Aba **Peptídeos** mostrando **65**; buscar **"Mounjaro"** e
   **"Glutathione"**.
2. **BPC-157**: selo 1ª linha, Dose por Indicação com 5 cards,
   Linha do Tempo, aba Protocolos com as menções sem link.
3. **Tirzepatida**: Tabela de Titulação etapa a etapa.
4. **NAD+**: alternar injetável ↔ peptídeo e ver o bloco de
   conferência pendente.
5. Filtro de evidência **"Aprovado Rússia"** e **Sair**.
