# Curso Gabriel de Carvalho — Lote 2: anamnese (30/12/2026)

A proprietária aprovou todos os lotes do curso na ordem sugerida
(proposta em `~/workspace/proactivity/nutriexpert-gabriel-curso/`).
Este lote constrói o Lote 2 (anamnese), local, sem push/deploy —
publicação só com aprovação dela. Lote 1 já commitado (8d77914).

Material licenciado (Creative Commons, sem uso comercial e sem
derivações): aproveitamento como referência de estudo dela, em
síntese própria, com página citada. A apostila apresenta o QRM e
suas faixas, mas não reproduz os itens do instrumento — os itens
foram redigidos em palavras próprias, por sistema corporal,
mantendo a lógica de pontuação. Nenhum diagnóstico automático,
nenhuma prescrição.

Código: `lib/qrm.ts` (definições e pontuação puras),
`components/QuestionariosQrm.tsx` (resumo, blocos e foto
funcional). Teste: `scripts/testar-gabriel-lote2.mjs` (24
conferências), além de toda a suíte existente, tsc e build.

## 1. QRM pontuado por seção (módulo 1, passo 1 da consulta)

- 15 seções por sistema corporal (cabeça, olhos, ouvidos, nariz,
  boca/garganta, pele, coração/circulação, pulmões,
  digestão/intestino, articulações/músculos, peso/apetite,
  energia, mente, emoções, outros sinais), 67 itens, cada um
  pontuado 0–4 (nunca/raramente → frequente/forte).
- Pontuação por seção e total, com as seções de maior carga
  destacadas em barras ordenadas. Destaque segue a referência do
  curso: ≥10 pontos numa seção ou 4 itens marcados.
- Faixas do total rotuladas como referência do curso, em palavras
  próprias e sem fechar diagnóstico: abaixo de 20 carga baixa,
  20–30 moderada, acima de 30 alta, acima de 40 muito alta,
  acima de 100 extrema. O texto do curso que fala em "certeza"
  de hipersensibilidade não foi reproduzido como fato do sistema.
- Cada seção se liga a um sistema da matriz funcional (lote 1),
  o que alimenta a correlação e a foto funcional abaixo.

## 2. Onde responde: ficha e link público

- Na ficha do paciente, a anamnese completa ganhou as abas "QRM
  pontuado" e "Questionários dirigidos", ao lado das seções das
  78 perguntas — que seguem intactas, com progresso próprio.
- No link público (7 dias, uso único), o QRM vem primeiro, antes
  das seções da anamnese, e os dirigidos opcionais por último.
  As respostas continuam pendentes de revisão: só entram na
  ficha quando ela clica em "Aplicar à anamnese", mesclando sem
  apagar o que já estava registrado. A revisão mostra a
  pontuação legível (ex.: "4 — Frequente, forte").
- Validação no servidor igual à existente: id desconhecido,
  pontuação fora de 0–4 ou opção fora da lista rejeitam o envio.
- Armazenamento no mesmo jsonb
  (`pacientes.anamnese.completa.respostas`), ids prefixados
  `qrm_`/`dir_`: nenhum SQL novo, dados salvos compatíveis.

## 3. Questionários dirigidos opcionais

Aplicados conforme a queixa, nunca obrigatórios; pontuação
descritiva, sem corte clínico inventado:

- **Sono** (8 itens 0–4): soma e itens 3–4 em destaque.
- **Sinais de síndrome fúngica** (10 sim/não): contagem de
  sinais presentes, rotulado como não-diagnóstico.
- **Sinais de hiperpermeabilidade intestinal** (8 itens 0–4).
- **Exposição a toxinas e detoxificação lenta** (módulo 2):
  6 sinais parafraseados da anamnese do curso (café à tarde e
  sono, acordar inchado, cheiros, dor de cabeça com fadiga,
  gosto metálico, efeito forte de medicamento) contados à parte
  de 6 exposições do dia a dia.
- **Escala de Bristol** (tipos 1–7 descritos em palavras
  próprias, tipo 4 como referência de fezes bem formadas —
  módulo 2) + frequência e esforço evacuatório.

## 4. Correlação queixa × marcador alterado e foto funcional

- Relatório modelo: a Análise integrada ganha "Queixas e
  marcadores no mesmo sistema:", cruzando as seções do QRM em
  destaque (ou as três de maior carga) com os marcadores
  alterados do mesmo sistema funcional. Texto limpo, sem fonte
  e sem despejar anamnese — seguro para o PDF baixado (testado
  contra `TERMOS_FORA_DO_PDF`). Sem QRM respondido, nada muda.
- Foto funcional na aba Anamnese da ficha: por sistema da
  matriz (reutilizando `lib/matriz-sistemas.ts` do lote 1), a
  carga do QRM, os dirigidos respondidos e os marcadores
  alterados da coleta mais recente, numa tela só. Sistema sem
  dados aparece vazio, sem inventar marcador (mental/emocional
  segue sem marcador direto, como no lote 1).

## Pendências dela

Testar logada quando publicar (ficha, link público, aplicar,
foto funcional e relatório com QRM respondido); dizer se quer
ajustar itens, faixas ou o destaque. Lotes seguintes na ordem
aprovada: 3 conduta (pirâmide/modelos), 4 plano alimentar
(eliminação/reintrodução).
