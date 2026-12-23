# Comparativo de verdade entre coletas — Fase 1 do relatório comparativo

Decisão da proprietária em 23/12/2026: "Aprovo: constrói a Fase 1,
comparação de verdade entre coletas", a partir da proposta preparada
da estrutura dos relatórios de exemplo gerados com o caderno
NotebookLM/Gemini (proposta em
`proactivity/nutriexpert-relatorio-comparativo/`). Nenhum dado dos
exemplos foi usado; exemplos aqui são fictícios.

## O que mudou

A aba **Comparativo** da ficha da paciente deixou de só demonstrar
(valor por data + variação %) e passou a comparar:

- **Tabela marcador × datas agrupada por sistema/grupo**, com
  referência/faixa ao lado do nome: faixa funcional só onde ela
  definiu (Vitamina D 50–70, "definida por você"); nos demais,
  referência impressa rotulada "a confirmar". Coleta sem o marcador
  aparece "—", sem inventar valor.
- **Variação absoluta e percentual** entre coletas vizinhas
  (detalhe "coleta a coleta") e primeira → última, traduzida pela
  direção desejável já cadastrada em **melhorou / piorou / estável**.
  A tradução usa a distância até a zona olhada (faixa funcional
  dela; senão o quartil desejado da faixa-base; limite impresso pelo
  lado certo), não só o sinal da variação — ferritina subindo em
  direção ao meio melhora, vitamina D caindo para fora da faixa
  dela piora.
- **Estável** com tolerância declarada de **5%**
  (`TOLERANCIA_ESTAVEL_PCT` em `lib/comparativo.ts`): regra geral
  inicial para ruído de laboratório não virar alerta, ajustável por
  ela, inclusive por marcador no futuro.
- **Quartil/posição em cada data** sob cada valor (ex.: "2º
  quartil", "na faixa funcional · 3º quartil", "fora da faixa
  funcional"); valor fora da faixa-base não ganha quartil inventado.
- **Mini-gráfico evolutivo** próprio por marcador (SVG verde
  NutriExpert, com leitura acessível dos pontos).
- **Razões TG/HDL, neutrófilo/linfócito e TGO/TGP evoluindo por
  data**, só nas coletas com os dois marcadores, com valores de
  origem e variação sem selo de melhorou/piorou — meta continua "a
  definir por você, com fonte".
- **Hormônios femininos com fase/menopausa de cada coleta** no
  cabeçalho da coluna e sob o valor; alerta quando as fases diferem
  entre coletas ou quando falta DUM registrada.
- **Alertas de comparabilidade** por linha: laboratórios diferentes,
  unidades diferentes, salto de 50% ou mais entre coletas vizinhas
  pedindo conferência (laboratório, unidade, jejum, digitação) e
  marcador não lançado em coleta do período — sem concluir causa e
  sem transformar ausência em conclusão.
- **Alertas prioritários no topo**, por critério visível na tela:
  variação primeira → última piorou na direção desejável **e** a
  última coleta está fora da faixa definida ou no quartil oposto ao
  olhado. Texto de ponto de atenção, nunca diagnóstico.

Qualitativo, direção "não usar" e hormônio que depende da fase
mostram a variação **sem julgamento automático**, com o motivo
escrito. Direções seguem marcadas como sugestão aguardando revisão
dela.

## Exemplo fictício de leitura

"Ferritina sérica: 40 → 85 ng/mL: +45 ng/mL (+112,5%) — melhorou na
direção desejável (olhar o meio da faixa, sugestão aguardando sua
revisão). Leitura de tendência, não diagnóstico." Com laboratórios
diferentes e salto acima de 50%, a mesma linha carrega os dois
alertas de comparabilidade.

## Implementação

- Lógica pura em `lib/comparativo.ts` (`montarComparativoCompleto`,
  `lerVariacao`), reaproveitando quartis/direções (`lib/quartis.ts`),
  leitura de valor (`lib/marcadores.ts`) e contexto do ciclo
  (`lib/ciclo.ts`, gravado em `pacientes.anamnese.ciclos_analises`).
- Tela em `components/ComparativoPaciente.tsx`, na aba Comparativo
  da ficha; comparativo antigo removido de
  `components/PacienteArea.tsx`/`lib/paciente-area.ts`.
- **Sem SQL novo e sem IA**: usa análises/resultados já salvos no
  Supabase dela, com a mesma RLS.

## Testes

Testes puros executados com dados fictícios: direção
superior/inferior/meio, faixa funcional da vitamina D mandando,
tolerância de estável, qualitativo e hormônio dependente de fase
sem julgamento, percentual com base zero, tabela por grupo, razões
nas 3 definições evoluindo (TG/HDL 3 → 1,5 no exemplo), fases
menstrual × lútea com alerta, laboratórios diferentes, salto e
alerta prioritário só onde o critério fecha. `tsc --noEmit` limpo,
build de produção e rotas protegidas conferidos na entrega.

## Pendências honestas

- Tolerância de estável é regra geral inicial (5%): ela pode pedir
  ajuste por marcador.
- Direções de quartil seguem sugestão aguardando revisão dela;
  faixas funcionais seguem 91 de 92 pendentes de decisão com fonte.
- Fase 2 (upload do PDF com conferência item a item) e Fase 3
  (relatório modelo editável com PDF/assinatura) aguardam a palavra
  dela; IA opcional é decisão separada.
- Comparação real com coletas dela só o teste logado confirma.
