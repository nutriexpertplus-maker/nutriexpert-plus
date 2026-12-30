# Relatório simples e fácil de encontrar

Pedido da proprietária em 30/12/2026: ela gerou o relatório da
paciente, saiu da tela e não conseguiu encontrá-lo. No sistema de
referência, em Pacientes a análise e o relatório ficam visíveis,
com opção de editar. Ela quer relatório mais simples, guiado pelo
nosso app, inspirado na estrutura do relatório do caderno
(NotebookLM/Gemini) em síntese própria — simples e funcional.
Prints de referência foram usados só como fluxo de telas, sem copiar
conteúdo nem dados de paciente.

## Caminho clique a clique

1. **Pacientes** — guia no topo e, no cartão de cada paciente com
   relatório, **Abrir relatório** (mais recente) e **Editar**.
   Busca por nome leva ao cartão e ao botão.
2. **Ficha da paciente** — botão **Abrir relatório** no topo e aba
   **Exames e Relatórios** com lista (data, status) e ações
   **Abrir relatório / Editar / Baixar PDF** por linha.
3. **Dashboard** — painel **Relatórios recentes** clicável, com
   Abrir relatório e Editar.
4. Sair da tela não apaga nada: o relatório fica salvo na ficha.

## Relatório simples

Primeira tela é o relatório direto: resumo e alertas, evolução dos
exames por sistema (tabela simples), análise integrada, pontos para
conduta, suplementação oral, injetáveis, peptídeos, plano alimentar,
reavaliação e assinatura. Linguagem direta; fonte/provisória e
detalhes técnicos ficam na aba **Detalhes técnicos**, em segundo
plano. Números vêm dos lançamentos confirmados; sem diagnóstico,
sem meta sem fonte, sem dose automática.

## Editar

Abas **Marcadores | Resumo | Plano Alimentar | Suplementação |
Injetáveis | Peptídeos**:

- Marcadores: tabela editável (valor, unidade, referência,
  classificação), Salvar por linha e remover. Valor/unidade gravam
  em `analise_resultados`; referência/classificação editadas ficam
  em `pacientes.anamnese.edicoes_resultados` (jsonb existente, sem
  SQL novo).
- Textos editáveis por seção, **Salvar alterações** visível,
  regenerar preservando edições, confirmação na própria tela para
  regenerar do zero (sem confirmação nativa do navegador).
- **Baixar PDF** no topo do relatório e na lista da ficha;
  WhatsApp/e-mail só abrem mensagem pronta, sem valores no link.
- Relatório salvo antigo ganha as seções Injetáveis/Peptídeos sem
  apagar texto (`preencherSecoesRelatorio`).

## Testes

`scripts/testar-relatorio-simples.mjs` — recentes por paciente,
classificação, validação de edição, guia, abas e botões nas telas,
sem confirmação nativa. Dados fictícios.
