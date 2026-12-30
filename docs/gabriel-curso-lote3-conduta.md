# Curso Gabriel de Carvalho — Lote 3: conduta (30/12/2026)

A proprietária aprovou todos os lotes do curso Nutrição Funcional
2.0 do Gabriel de Carvalho na ordem sugerida. Lote 1 (exames,
`8d77914`) e lote 2 (anamnese, `298f5bb`) já commitados. Este lote
3 é a **conduta**: pirâmide de prioridades ordenando as sugestões
do relatório e cinco modelos editáveis de Meu Protocolo, no molde
do Modulação Intestinal Murilo Pereira
(`docs/murilo-modulacao-intestinal.md`). Proposta em
`~/workspace/proactivity/nutriexpert-gabriel-curso/proposta.md`.
Síntese própria da estrutura dos temas (módulos 1–3); nenhum texto,
tabela, fórmula ou dose do curso copiado.

## Pirâmide de prioridades no relatório

Na seção **Suplementação oral** do relatório modelo, as sugestões
agora nascem ordenadas pelas camadas da pirâmide, da base ao topo:

1. **Base** — alimentação, hidratação, sono, atividade física e
   emoções: linha de revisão de hábitos antes de suplementar, sem
   suplemento nessa camada.
2. **Sensibilidades, intestino e detoxificação** — inclui a linha
   de sugestão do modelo Murilo quando ela aparece.
3. **Inflamação, mitocôndria e estresse oxidativo**.
4. **Metilação, complexo B, vitaminas e minerais** — o detalhamento
   fica por último, para a sugestão não começar pelo topo.

A camada de cada sugestão é decidida pelo ativo (ex.: glutamina e
silimarina na 2, ômega 3 e coenzima Q10 na 3, B12/metilfolato/
zinco quelado na 4) e, sem regra do ativo, pelo grupo do marcador
que a gerou. A pirâmide **só ordena a leitura**: sem dose, sem
prescrição automática; quem decide e monta a conduta é ela. O texto
continua editável e limpo para o PDF, como antes.

Código: `lib/modelos-gabriel-carvalho.ts`
(`CAMADAS_PIRAMIDE_GABRIEL`, `camadaDaSugestao`,
`montarSugestoesPiramide`), ligado em `lib/relatorio-modelo.ts`.

## Cinco modelos editáveis (molde Murilo)

Na aba **Meus Protocolos**, ao lado do modelo Murilo, cinco cartões
com **"Criar minha cópia editável"** (se a cópia já existe, vira
"Abrir minha cópia editável"). A cópia nasce na conta dela
(Supabase, RLS), editável item a item, sem mexer no modelo:

- **Programa 6R — Gabriel de Carvalho**: seis etapas simultâneas —
  remover, recolocar, reinocular, reparar, reequilibrar e
  reavaliar — para comparar com o modelo Murilo, sem substituí-lo.
- **Suporte à Detoxificação — Gabriel de Carvalho**: reduzir
  exposição, fase 1, fase 2 e eliminação.
- **Modulação da Inflamação — Gabriel de Carvalho**: base,
  modulação, suporte antioxidante e reavaliação.
- **Suporte Mitocondrial — Gabriel de Carvalho**: base de
  sono/exercício, produção de energia, cofatores e reavaliação.
- **Equilíbrio Adrenal — Gabriel de Carvalho (visão do curso)**:
  ritmo e sono, adaptógenos, nutrientes de suporte e reavaliação.

Em todos: ativos com ficha na biblioteca entram **ligados**
(`ativo_id`, conferido contra `data/ativos.json`); itens sem ficha
(betaína HCl, pool de enzimas, alho, glicina oral e etapas de
orientação/reavaliação) ficam **marcados** ("sem ficha na
biblioteca"); **nenhuma fórmula ou dose do curso foi copiada** —
cada item nasce com dose vazia ("dose a conferir e adaptar por
você"). Contraindicações são cuidado nosso para revisão dela, não
texto do curso.

## Termos controversos

"Fadiga adrenal" e o enquadramento do modelo adrenal entram
**rotulados como visão do curso**, tema controverso, para ela
validar — nunca como diagnóstico ou fato do sistema. O rótulo
aparece no nome do modelo e na descrição dele.

## Testes

`scripts/testar-gabriel-lote3.mjs`: quatro camadas na ordem e com
os temas certos; classificação de sugestões por ativo/grupo;
montagem ordenada base → 2 → 3 → 4, sem dose; cinco modelos com
nomes claros, válidos para salvar, em blocos (6R com seis etapas),
todo `ativo_id` existente, sem ficha marcados, nenhuma dose
copiada, sem prescrição automática, cópia independente e
bloco/observação sobrevivendo ao salvar; adrenal rotulado;
integração no relatório e na aba Meus Protocolos. Suíte existente,
`tsc` e build.

Pendências dela: criar as cópias que quiser usar e conferir doses
item a item, validar blocos/etapas e o enquadramento adrenal, e
decidir fichas novas para os itens sem ficha. Local, sem
push/deploy nesta etapa.
