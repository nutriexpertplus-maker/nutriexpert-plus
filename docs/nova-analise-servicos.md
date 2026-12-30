# Nova Análise — os 4 serviços sempre na cara (30/12/2026)

## Causa de não aparecerem
Entrando pela ficha da paciente (ou pela lista de Pacientes/Dashboard),
o fluxo abria direto na etapa 2 (Paciente) com "exame" pré-marcado
escondido. A etapa Serviços existia, mas ela nunca via as opções.

## Correção
- Nova Análise sempre começa na etapa 1, Serviços, venha de onde vier.
- Os 4 cartões: Análise de Exame Laboratorial; Plano Alimentar +
  Suplementação Oral; Suplementação Injetável; Peptídeos — descrição
  curta, multi-seleção clara ("pode marcar mais de um"), nenhum
  pré-marcado, Próximo visível e só libera com ao menos um marcado.
- Nas etapas seguintes, faixa "Serviços escolhidos" com
  "Voltar e trocar os serviços"; na Conferência, "Trocar os serviços".
- Rascunho restaurado mostra os serviços no cartão; rascunho sem
  serviço volta para a etapa 1; gerar sem serviço pergunta antes.
- Relatório inclui só as seções dos serviços marcados
  (`secoesDoRelatorio`): exame → alertas, evolução, análise integrada,
  pontos para conduta, reavaliação; plano → suplementação oral e plano
  alimentar; injetável → Injetáveis; peptídeos → Peptídeos. Análise
  antiga sem serviço marcado mantém todas as seções.
- Abas de edição do relatório seguem os serviços marcados.
- Dashboard na ordem do print dela: contadores, Nova Análise /
  Protocolo em destaque, pacientes e relatórios recentes.
