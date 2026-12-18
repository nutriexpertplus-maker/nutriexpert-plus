# Ciclo menstrual na análise laboratorial — DUM ou menopausa obrigatórios

Decisão da proprietária em 17/12/2026, a partir da ilustração
"Ciclo Hormonal Feminino: Fases, Hormônios e Principais Alterações"
que ela enviou como referência (arquivo dela, fora do app — a
ilustração **não** é copiada como arquivo do NutriExpert; o visual do
sistema é próprio, nas cores verdes).

Referência de fases (ciclo médio de 28 dias): **Menstrual dias 1–5,
Folicular 6–13, Ovulatória ≈14, Lútea 15–28**; hormônios do ciclo:
FSH, LH, estradiol (E2), testosterona e progesterona.

## Regra dela, como ficou

- Na Nova Análise, para paciente do sexo feminino é **obrigatório**
  informar a **data da última menstruação (DUM)** ou marcar a
  caixinha **"já fez menopausa"** antes de concluir. Sem isso, o
  botão de conferência não avança e a mensagem explica o porquê.
- Existe ainda **"não se aplica"**, só para não travar casos como
  histerectomia; a marcação fica registrada na análise como tal.
- Sexo não informado no cadastro também exige uma das marcações,
  para a regra não ser contornada por cadastro incompleto.
  Paciente do sexo masculino não tem exigência nenhuma.
- Se a anamnese completa já diz "Menopausa" na seção Saúde da
  mulher, a caixinha nasce marcada (ela pode trocar).
- Validação: DUM não pode ser depois da coleta; com DUM, a data da
  coleta também é obrigatória (é o cruzamento das duas que dá o dia
  do ciclo). Ciclo calculado acima de 28 dias gera **aviso** de ciclo
  longo/atraso (mais forte acima de 45), sem bloquear e **sem
  inventar fase**.

## Cálculo e leitura

- Dia do ciclo na coleta = **coleta − DUM + 1** (primeiro dia da
  menstruação = dia 1). Fase pela ilustração: 1–5 menstrual, 6–13
  folicular, 14 ovulatória, 15–28 lútea; acima de 28, mostra o dia
  e o aviso, sem fase atribuída.
- Conferência e relatório mostram DUM, data da coleta, dia do ciclo
  e fase — ou menopausa / não se aplica — com uma **linha de fases
  própria** (segmentos proporcionais aos dias, marcador no dia da
  coleta), nas cores do NutriExpert.
- Hormônios femininos do banco de 92 (estradiol, progesterona, FSH,
  LH, testosterona, androstenediona, DHEA-S, DHT, prolactina, SHBG)
  são lidos **com a fase ao lado**: texto de contexto em síntese
  própria do que sobe e desce em cada fase, cruzando com as
  respostas da seção Saúde da mulher da anamnese completa quando
  preenchidas. A referência mostrada continua sendo a do
  relatório/laudo, a confirmar.
- **Nenhuma faixa funcional por fase foi inventada.** Faixa por fase
  só entra quando a proprietária definir, marcador a marcador, com
  fonte — pendência honesta registrada.
- Análises antigas, criadas antes da exigência, mostram no relatório
  que não têm DUM/menopausa registrados e que os hormônios são lidos
  sem fase.

## Onde fica gravado (sem SQL novo)

A tabela `analises` não tem coluna jsonb. Para não exigir SQL novo,
o contexto do ciclo de cada análise (situação, DUM, coleta, dia,
fase) fica no jsonb já existente
`pacientes.anamnese.ciclos_analises`, ligado pelo `analise_id`, sob a
mesma RLS da paciente. Editar cadastro, anamnese resumida/completa,
link público aplicado e extensões da área do paciente preservam a
chave; editar o texto do relatório não a toca. Se a gravação do
contexto falhar na criação, a análise recém-criada é desfeita para
não deixar registro pela metade. O histórico de exames na ficha da
paciente mostra o resumo do ciclo de cada análise.

Proposta futura, **não executada**, se ela aprovar uma coluna própria:

```sql
alter table public.analises
  add column if not exists contexto_ciclo jsonb;
```

Nesse caso os registros de `ciclos_analises` seriam migrados para a
coluna e a leitura passaria a vir da própria análise.

## Arquivos

- `lib/ciclo.ts` — fases, cálculo, validação da obrigatoriedade,
  textos de contexto, hormônios femininos, saúde da mulher da
  anamnese (lógica pura).
- `components/LinhaCiclo.tsx` — visual próprio da linha de fases.
- `components/FluxoNovaAnalise.tsx` — campo obrigatório na etapa do
  exame, prévia do dia/fase e trava na conferência.
- `components/RelatorioAnalise.tsx` — seção do ciclo, saúde da
  mulher e contexto por hormônio.
- `components/DetalhePaciente.tsx` — resumo do ciclo no histórico.
- `lib/fase-b.ts` / `lib/fase-b-dados.ts` — texto do relatório com
  ciclo e gravação do contexto junto da criação da análise.

## Testes

Lógica pura compilada e executada fora do Next: fronteiras
1/5/6/13/14/15/28 com fase certa e sem aviso; dia 29 e dia 78 sem
fase e com aviso; DUM depois da coleta e data impossível rejeitadas;
obrigatoriedade para mulher (sem marcação, DUM vazia, sem coleta,
DUM futura), menopausa e não se aplica liberando, masculino sem
exigência, sexo vazio exigindo marcação; resumo e contexto de
hormônio (lútea e menopausa) sem faixa inventada; saúde da mulher
da anamnese; preservação em `prepararPaciente`; texto do relatório
com DUM/dia/fase, saúde da mulher e contexto do hormônio.
`tsc --noEmit` limpo e build de produção aprovado (ver registro da
entrega). A gravação real no Supabase só o teste logado dela confirma.
