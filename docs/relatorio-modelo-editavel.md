# Relatório modelo editável com PDF — Fase 3 do relatório comparativo

Aprovada pela Lucimar em 23/12/2026 ("Pode ir para a Fase 3:
relatório modelo editável com PDF"), seguindo a proposta em
`proactivity/nutriexpert-relatorio-comparativo/proposta-relatorio-comparativo.md`.
Construído localmente, sem push/deploy neste passo. Nenhum dado dos
relatórios de exemplo foi usado; o formato é o deles, o conteúdo
nasce dos números confirmados no NutriExpert.

## Seções do modelo

Na tela da análise (`/analises/[id]`), abaixo do relatório da coleta:

1. **Cabeçalho** — nome/frase/contato configuráveis, paciente,
   contexto (idade/sexo/menopausa quando registrados), período
   analisado (esta coleta e as anteriores), serviços e emissão.
2. **Resumo clínico e principais alertas** — abre com o resumo do período (nº de coletas e de marcadores confirmados; ausência numa coleta é "—", nunca valor inventado) e depois os alertas — cada alerta cita o **critério visível**
   que o gerou: piora na direção desejável com última coleta fora da
   faixa/quartil oposto, valor fora da faixa laboratorial, fora da
   faixa funcional definida por ela, ou problema de comparabilidade
   (laboratório/unidade diferentes, salto). Sem critério, sem frase.
3. **Evolução laboratorial comparativa marcador × datas por sistema** — todos os
   marcadores confirmados do período (repetidos e de uma coleta só),
   referência rotulada (funcional só onde ela definiu com fonte;
   impressa "a confirmar"), posição/quartil em cada data, fase do
   ciclo nos cabeçalhos, tendência melhorou/piorou/estável e razões
   calculadas por data sem meta inventada. **Números travados**:
   a tabela vem dos dados e não é editável.
4. **Análise integrada: exames e anamnese** — anamnese resumida e saúde da mulher
   cruzadas com queixas, contagem de tendências e razões.
5. **Pontos prioritários para conduta e encaminhamento** — fora da faixa
   laboratorial, tendência em piora e medicamentos em uso, sem
   sugerir ajuste de prescrição.
6. **Sugestões de suplementação para avaliação dela** — ativos e
   categorias de protocolos relacionados aos marcadores em atenção,
   **sem dose automática**; ela organiza por horário/objetivo ao
   editar.
7. **Plano alimentar** — seção editável que nasce com objetivo e
   hábitos registrados e o esqueleto por refeição para ela escrever.
8. **Reavaliação** — prazo editável; o sistema não fixa prazo.
9. **Assinatura** — nome, registro e texto configuráveis.

Sem diagnóstico, sem meta sem fonte e sem prescrição automática —
regras já vigentes, mantidas.

## Editar, regenerar e salvar

- Texto editável **por seção**; seção editada à mão ganha o selo
  "editada por você" (comparação com a base gerada por regras).
- **Regenerar preservando edições**: seção editada fica como está,
  seção não editada recebe o texto novo; a tela lista o que foi
  preservado. **Regenerar do zero** pede confirmação antes de apagar
  edições.
- Salvar grava em `pacientes.anamnese.relatorios_modelo`, ligado
  pelo `analise_id` — jsonb já existente, **sem SQL novo**, relendo
  antes para não apagar anamnese/ciclo/auditoria. Versão incrementa
  a cada salvamento; `prepararPaciente` preserva o campo ao editar
  cadastro/anamnese.
- O texto complementar antigo da análise continua existindo e
  salvando junto dela; nada foi apagado.

## PDF e compartilhamento

- **Baixar PDF / imprimir**: salva, registra a emissão (data, canal
  e versão) e abre a impressão do navegador com layout próprio
  verde NutriExpert (`@media print`: só a prévia do modelo sai;
  menu e editor ficam fora). Ela escolhe "Salvar como PDF" e o nome
  do arquivo nasce com paciente e versão.
- **WhatsApp/e-mail**: só abrem a mensagem pronta, **sem valores de
  exame no link** e sem enviar nada sozinho; ela confere, anexa o
  PDF baixado e envia. A emissão também fica registrada.
- **Cabeçalho/assinatura**: editáveis no próprio relatório e em
  **Configurações** (que deixou de ser só "em construção"), guardados
  por usuária nos metadados da própria conta Supabase — cada login
  tem os seus, sem tabela nova.

## Implementação

- Lógica pura em `lib/relatorio-modelo.ts` (geração por regras,
  tabela, mescla de regeneração, mensagem de compartilhamento,
  configuração do documento).
- Tela em `components/RelatorioModelo.tsx` + `components/ConfigDocumento.tsx`;
  gravação em `lib/fase-b-dados.ts` (`salvarRelatorioModelo`,
  `buscar/salvarConfigDocumento`).
- Coletas do período: a análise atual e as anteriores dela — um
  relatório antigo não passa a incluir coleta futura sozinho.

## Testes

`node scripts/testar-relatorio-modelo.mjs` — dados fictícios:
período, alerta com critério, sem diagnóstico, cruzamento com
anamnese, pontos médica sem ajuste de prescrição, sugestões sem
dose, reavaliação sem prazo automático, tabela com números dos
dados, marcador de uma coleta presente, razão TG/HDL evoluindo,
detecção de edição manual, regeneração preservando edição,
mensagem sem valores e configuração padrão. Parser do laudo
(Fase 2) reexecutado, `tsc --noEmit` limpo, build de produção e
rotas protegidas conferidos na entrega, nenhum dado real em teste,
nenhum segredo no diff.

## Pendências honestas

- Teste logado dela: gerar, editar, salvar, baixar o PDF e
  compartilhar de verdade.
- Logo/imagem no cabeçalho não entrou (só texto configurável);
  entra se ela pedir, com arquivo dela.
- Direções de quartil seguem sugestão aguardando revisão; faixas
  funcionais seguem 91 de 92 pendentes de decisão com fonte.
- IA opcional (Fase 4) continua decisão separada, não construída.

Atualização 23/12/2026: títulos e ordem aproximados da inspiração do
relatório que ela trouxe (resumo clínico e principais alertas, evolução
laboratorial comparativa, análise integrada, pontos prioritários,
suplementação, plano, reavaliação e assinatura), em síntese própria,
sem copiar texto e sem inventar alvo ou dose. A estrutura já cobria a
inspiração; o ajuste foi nomeação, numeração das seções e o resumo de
abertura do período.
