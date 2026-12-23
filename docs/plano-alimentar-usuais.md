# Plano alimentar a partir dos usuais (23/12/2026)

Aprovado pela Lucimar: "constrói anamnese alimentar e montagem do
plano a partir dos usuais". Ideia dela: pegar primeiro os alimentos
usuais do paciente, depois o que ele conseguiria adicionar, por
gosto e financeiro — plano lindo no papel que o paciente não pratica
não serve. Substituições sempre, por subgrupo, com porção
equivalente.

**Correção dela (23/12/2026):** folhoso foi só um exemplo. A ordem
é a normal dos planos alimentares — refeições na ordem do dia
(café da manhã, lanche da manhã, almoço, lanche da tarde, jantar,
ceia) e subgrupos na ordem usual de montagem (carboidratos,
leguminosas, proteínas, folhosos, frutas, laticínios, gorduras,
outros), sem priorizar folhosos em tela, lista de compras ou
revisão.

## Base de alimentos

- `data/alimentos.json` gerado por `scripts/gerar-alimentos.py`
  (reproduzível/idempotente) das fontes versionadas em
  `data/fontes-alimentos/`: tabelas IBGE POF 2008-2009 unidas
  (1.971 itens alimento × preparação, 1.121 alimentos, 37
  nutrientes por 100 g) + 59 medidas caseiras agregadas (mediana
  medida → gramas) dos planos-modelo dela. Material licenciado dos
  planos usado só como agregado; nenhum plano/texto copiado.
- Subgrupos iniciais de substituição, **sugestão para revisão dela**:
  carboidratos 328, leguminosas 45, proteínas 783, folhosos 74,
  frutas 90, laticínios 86, gorduras/oleaginosas 43, outros 522.
- Medidas caseiras ligadas por nome a 523 itens; folhosos ganham
  porção inicial declarada "1 xícara (chá) de folhas ≈ 30 g" e
  frutas "1 unidade/fatia média ≈ 100 g", para ela ajustar grupo a
  grupo (nenhum material trazia folhoso por xícara).
- A base fica no servidor: a tela consulta a API autenticada
  `GET /api/alimentos` (busca ou substituições); sem sessão, 401.
  Nutriente ausente na tabela é `null`, nunca zero: somas declaram
  cobertura ("fibra calculada sobre X de Y itens").

## Anamnese alimentar

- Nova seção "Anamnese alimentar" (12 perguntas) na anamnese
  completa — total agora **78 perguntas em 11 seções** — valendo na
  ficha e no **link público** sem quebrar o fluxo (mesma definição
  versionada por id; respostas antigas continuam válidas):
  refeições usuais/horários, alimentos frequentes, gostos, aversões,
  alergias/intolerâncias, orçamento, quem cozinha, onde compra,
  rotina/horários, marmita, adições possíveis e objetivo.
- Na aba **Plano alimentar** da ficha, a anamnese alimentar aparece
  editável, já preenchida do que veio do link/anamnese completa, e
  salva em `pacientes.anamnese.plano_alimentar` (jsonb existente,
  sem SQL novo), preservada ao editar cadastro/anamnese/relatório.

## Montagem do plano

- Refeições editáveis (café, lanches, almoço, jantar, ceia, com
  horário), busca na base por nome/subgrupo, chips dos alimentos
  usuais e das adições possíveis declaradas na anamnese.
- Cada item: gramas + medida caseira editáveis, origem marcada
  (**usual**, **adição viável gradual** ou ajuste combinado).
- Soma de energia/proteína/carboidrato/gorduras/fibra por refeição
  e do dia, com cobertura declarada.
- **Substituições sempre**: botão por item lista substitutos do
  mesmo subgrupo com porção equivalente calculada e critério
  visível, na ordem usual — carboidratos/leguminosas mesmo
  carboidrato; proteínas mesma proteína; folhosos mesma porção em
  gramas; frutas, laticínios e gorduras mesma energia; outros mesma
  energia dentro da categoria. Aversões e alergias da anamnese saem da lista.
  Trocar substitui o item mantendo a origem.
- **Lista de compras** gerada do plano: gramas/dia e gramas/semana
  por alimento, com as refeições onde aparece. Sem preço inventado.
- TMB (Mifflin-St Jeor, do kit dela) só como cálculo opcional
  rotulado candidato quando há peso/altura/idade/sexo — não vira
  meta sem decisão dela com fonte.

## Relatório modelo

A seção "Plano alimentar" do relatório modelo (Fase 3) passa a ser
preenchida do plano montado: refeições com porção/medida/origem,
soma por refeição e do dia com cobertura, lista de compras e a
declaração de sem meta automática. Continua editável por seção, e
regenerar preserva as edições dela como antes. Substituições
detalhadas por item ficam na aba do plano (o texto do relatório
aceita a lista quando gerado com ela).

## Testes

`scripts/testar-plano-alimentar.mjs` (dados fictícios + base):
1.971 itens, 59 medidas, subgrupos populados, folhosos com porção,
busca sem acento e com filtro, soma com cobertura (ausente ≠ zero),
equivalência por proteína e por gramas nos folhosos, filtro de
aversão, lista de compras dia/semana, texto do plano sem meta
automática, TMB candidata rotulada. `tsc --noEmit` limpo, build de
produção e rotas protegidas conferidos na entrega.

## Pendências honestas

- Revisão dela dos subgrupos e das porções iniciais de
  folhosos/frutas, grupo a grupo; medidas caseiras para a maioria
  dos 1.971 itens ainda não existem.
- Preço/orçamento real: hoje só o teto declarado na anamnese; sem
  lista de preços inventada.
- Metas de energia/macros/DRI: só por decisão dela com fonte.
- Teste logado dela: preencher anamnese (ficha e link), montar
  plano, trocar por substituição, salvar e ver no relatório.
