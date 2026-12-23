# Rascunho persistente da Nova Análise

Correção de 23/12/2026, depois do teste real da proprietária: ela
aceitou todos os itens de 5 coletas, recarregou a página para só dar
continuidade e nenhum exame estava salvo — o estado da Nova Análise
vivia só na memória da tela. Com razão, ela reclamou.

## Como ficou

- **Salvamento automático contínuo** do estado completo: serviços,
  paciente, etapa, coletas (arquivos já lidos, conferência item a
  item com aceito/recusado/editado, auditoria, data/laboratório),
  DUM/menopausa de cada coleta e lançamento manual em andamento
  (busca, marcador escolhido e valor digitado).
- **Onde salva, sem SQL novo:** no navegador dela (`localStorage`),
  sempre; havendo paciente selecionado, também no Supabase dela, em
  `pacientes.anamnese.rascunho_nova_analise` (jsonb já existente,
  relendo antes para não apagar anamnese/ciclo/auditoria/relatório
  modelo/plano alimentar). Com paciente, dá para continuar em outro
  aparelho logado na mesma conta.
- **Indicador visível:** "Rascunho salvo às HH:MM — neste navegador e
  no seu Supabase", ou só navegador quando ainda não há paciente ou
  o Supabase falhou (tenta de novo na próxima alteração).
- **Ao voltar/recarregar:** a tela oferece cada rascunho salvo
  (paciente, hora, coletas, resultados lançados, pendentes) com
  "Continuar de onde parei" — restaura exatamente onde parou —,
  "Descartar rascunho" e "Começar nova análise". **Nada é apagado
  sem confirmação dela**; enquanto ela não decide, o salvamento
  automático pausa para não sobrescrever o rascunho antigo.
- **Rascunho por paciente:** trabalhos de pacientes diferentes
  coexistem; navegador × Supabase do mesmo trabalho ficam com a
  cópia mais recente.
- **Ao gerar com sucesso**, o rascunho correspondente é limpo
  (navegador e Supabase). **Se gerar falhar**, ele fica preservado
  para tentar de novo sem refazer a conferência.
- **Arquivo original continua não guardado**, declarado na tela: o
  rascunho guarda os itens já lidos e as decisões dela, não o
  PDF/foto. Fechar/recarregar no meio da digitação também grava na
  hora no navegador (`beforeunload`).
- Tela recém-aberta, sem nada feito, não vira rascunho fantasma;
  esvaziar tudo remove o rascunho daquele trabalho.

## Limite honesto

O que ela já tinha aceitado antes desta correção não volta — não
estava salvo em lugar nenhum. Daqui para frente, fica salvo
automaticamente. O teste logado dela (aceitar itens, recarregar,
continuar de onde parou) é o que confirma no aparelho dela.

## Arquivos

- `lib/rascunho-analise.ts` — tipo, conteúdo, interpretação segura,
  mescla navegador × Supabase, descartar só confirmado, limpar só
  após gerar, armazenamento no navegador.
- `lib/fase-b-dados.ts` — `salvarRascunhoNovaAnalise` (salva/limpa no
  jsonb existente).
- `components/FluxoNovaAnalise.tsx` — salvamento automático,
  indicador, oferta de continuar, limpeza após gerar.
- `scripts/testar-rascunho-analise.mjs` — salvar/restaurar estado
  completo, continuar após recarregar simulado, rascunho por
  paciente, mescla, não apagar sem confirmação, limpar só após
  gerar com sucesso.
