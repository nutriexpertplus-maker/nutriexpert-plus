# Curso Gabriel de Carvalho — Lote 4: plano alimentar, eliminação e reintrodução (30/12/2026)

A proprietária aprovou todos os lotes do curso Nutrição Funcional
2.0 do Gabriel de Carvalho na ordem sugerida. Lotes 1–3 já
commitados (`8d77914`, `298f5bb`, `7ddc830`). Este lote 4 é o
**modo eliminação/reintrodução sobre o plano alimentar existente**
(alimentos habituais, substituições por subgrupo, aversões e
alergias da anamnese — `docs/plano-alimentar-usuais.md`). Proposta
em `~/workspace/proactivity/nutriexpert-gabriel-curso/proposta.md`.
Síntese própria da estrutura dos temas (módulo 1: base da
pirâmide; módulo 2: alergias/hipersensibilidades, dieta de
eliminação e reintrodução, rotação de proteínas); nenhum texto,
tabela, grupo ou regra do curso copiado — os candidatos abaixo são
genéricos e selecionáveis por ela.

## O que entrou

Na aba **Plano alimentar** da ficha, novo seletor **Modo do
plano**: "Usual" (como já era) ou "Eliminação e reintrodução".
Salvo no mesmo `pacientes.anamnese.plano_alimentar` (jsonb
existente, **sem SQL novo**); plano antigo abre em modo usual, sem
suspeito pré-marcado.

- **Fase e prazos combinados**: retirada, reintrodução um a um ou
  concluído/manutenção; data de início, data de revisão e motivo
  registrados por ela — nenhum prazo automático ou rígido.
- **Suspeitos selecionáveis**: 14 candidatos genéricos (laticínios,
  trigo/glúten, ovo, soja, amendoim, castanhas, frutos do mar,
  milho, leguminosas mais consumidas, cafeína, açúcar/doces,
  álcool, fermentados, cítricos), nenhum pré-marcado, mais suspeito
  de nome livre. Marcar não é diagnóstico.
- **Conferência no plano**: item que casa com suspeito em retirada
  ganha selo "em retirada — conferir troca" e aviso na seção; o
  sistema sinaliza, não apaga nem troca sozinho. As
  **substituições** passam a excluir também os suspeitos (além de
  aversões e alergias), e a **lista de compras** vem sem os itens
  em retirada. Alimento liberado na reintrodução sai do aviso e
  volta à lista.
- **Reintrodução um a um com registro**: por teste — alimento, data,
  porção, sintomas, intensidade, quando começou, duração, decisão
  dela (aguardando, liberado com moderação, manter retirado,
  retestar depois), próxima data combinada e observação. Avisos
  suaves, sem bloquear: dois testes no mesmo dia, teste seguinte
  com anterior sem sintomas/decisão, registro sem data.
- **Rotação de proteínas**: candidatas já sem aversões, alergias e
  suspeitos em retirada; ela marca as que entram e vê o rodízio
  sugerido de 7 dias (ajustável), com observação livre (gosto,
  bolso, rotina).
- **Orientações da base da pirâmide editáveis**: hidratação, sono,
  janela alimentar, comida de verdade e outras — textos sugeridos
  em síntese própria para ela ajustar ou apagar (apagado não
  volta). Hidratação tem faixa candidata a partir do peso
  registrado (35–50 ml/kg/dia), rotulada sugestão ajustável por
  sede/clima/atividade/rotina, com botão "usar como texto
  editável" — não é regra nem meta automática.
- **Relatório/PDF limpo**: a seção Plano alimentar do relatório
  modelo ganha o bloco "Eliminação e reintrodução de alimentos"
  (fase e datas, retirados, testes com sintomas/decisão, rotação,
  orientações como ela deixou) e o aviso de que alimento com
  alergia conhecida só volta com avaliação profissional e de que
  não há prescrição automática. Sem fonte do curso, sem aviso
  técnico no PDF, como ela pediu. Eliminação configurada mesmo sem
  refeições montadas já gera o bloco, sem soma zerada.

Código: `lib/plano-alimentar.ts` (`eliminacaoPadrao`,
`itensEmRetirada`, `termosEvitarDoPlano`,
`proteinasRotacaoDisponiveis`, `rodizioProteinas`,
`avisosReintroducao`, `hidratacaoCandidata`,
`textoEliminacaoReintroducao`) e
`components/PlanoAlimentarPaciente.tsx`.

## Nutrigenética — só registro futuro, não construído

Conforme a proposta, leitura de laudo nutrigenético e registro de
polimorfismos na ficha ficam para depois, só se ela já pedir esse
exame na prática. Nada foi construído neste lote.

## Testes

`scripts/testar-gabriel-lote4.mjs` (dados fictícios): plano antigo
usual sem pré-marcação, suspeitos + manual, item em retirada
sinalizado e liberado fora do aviso, compras sem retirado,
substituição excluindo suspeito, rotação sem aversão/alergia/
suspeito, rodízio 7 dias, avisos um-a-um sem bloquear, hidratação
candidata rotulada, texto do relatório com fase/datas/sintomas/
decisão/rotação/orientações e limpo para PDF, eliminação sem
refeições, orientação apagada não volta. Testes existentes do
plano (`scripts/testar-plano-alimentar.mjs`) seguem verdes;
`tsc --noEmit` e build de produção conferidos na entrega.

## Pendências honestas

- Teste logado dela: ligar o modo, marcar suspeitos, conferir o
  aviso no item, registrar um teste de reintrodução, salvar,
  reabrir e ver o bloco no relatório/PDF.
- Os termos de casamento suspeito × item são por nome (ex.: "leite"
  casa "leite de coco") — é aviso para conferir, não troca
  automática; ela pode ajustar os suspeitos de nome livre.
- Publicação: commit local, aguardando aprovação dela para push.
