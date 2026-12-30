# Análise um exame por vez + juntar depois

Aprovado pela proprietária em 30/12/2026, a partir da proposta
`proactivity/nutriexpert-analise-um-a-um/proposta.md`: vários
marcadores ficavam sem analisar nos exames escaneados e o
relatório saía cortado na direita. Desenho novo: analisar um
exame por vez, com cobertura visível; juntar depois, por seleção.

## Como ficou, clique a clique

1. **Nova Análise → Serviços → Paciente → Exame.** Anexa um exame
   (PDF, escaneado ou foto) ou vários como atalho: eles entram
   numa **fila** e a conferência aberta é sempre de **um exame
   por vez**; os outros aguardam recolhidos, com a cobertura de
   cada um no cabeçalho. "Conferir este exame" troca o aberto.
2. **Cobertura visível por exame**: reconhecidos, aceitos,
   aguardando decisão, lançados, não reconhecidos para lançar à
   mão, descartados com motivo e **"esperado e não encontrado"**
   por painel (hemograma, lipídios, hepático, tireoide, ferro,
   renal, proteínas, glicêmico), com botão de lançamento manual
   já aberto no marcador que faltou.
3. **Leitura focada no escaneado/foto**: duas passadas de OCR
   sempre (suave + binarizada) e terceira com outro contraste
   quando a confiança continua abaixo de 85. O número de passadas
   aparece na cobertura. Perfil por laboratório aprende só o
   padrão (unidade deformada, correções), nunca valores —
   guardado em `pacientes.anamnese.perfis_leitura_laboratorios`.
4. **Gerar análise deste exame** (na conferência final, um botão
   por exame): salva só aquele exame como análise individual
   datada e, se resta fila, volta para ela sem perder nada, com
   link para o relatório gerado. Pendência de outro exame não
   trava este. "Gerar todos um a um" continua como atalho.
5. **Relatório individual** mostra só o exame dele. Na ficha da
   paciente, aba **Exames e Relatórios**, cada exame tem a
   cobertura da leitura e uma caixinha **Juntar**: marcando dois
   ou mais, **Gerar análise completa e temporal** cria o
   relatório conjunto em
   `/pacientes/[id]/conjunto/[conjuntoId]`, com tabela evolutiva
   só das datas selecionadas, sem reconferir.
6. **Desfazer seleção** apaga só o conjunto; as individuais ficam
   intactas. Se uma individual for corrigida depois, o conjunto
   é marcado desatualizado e **Regenerar** atualiza o registro
   sem perder as edições de texto (texto do conjunto salvo em
   chave própria, separado do individual).

## Tabela sem corte

- No máximo **4 datas por tabela**, com a coluna **Faixa**
  repetida em cada parte e aviso "Datas X–Y de N".
- Na tela, marcador fixo à esquerda e Faixa fixa à direita na
  rolagem, com sombra indicando mais colunas.
- No celular, a tabela vira **cartões por marcador** (data,
  faixa e tendência rotulados), sem rolagem horizontal.
- No PDF, tabela dimensionada para a página (`table-layout:
  fixed`), faixa inteira com unidade, nunca corte.

## Migração sem perder nada

- Análises existentes viram as individuais da lista, com
  cobertura calculada da auditoria já salva; o conjunto pode ser
  gerado a partir delas sem reconferir.
- Rascunho de lote em andamento abre como fila um a um, com a
  coleta ativa preservada; nada é apagado em silêncio.
- Sem SQL novo: conjuntos e perfis vivem no jsonb
  `pacientes.anamnese` já existente, sob a mesma RLS.

## Testes

`scripts/testar-analise-um-a-um.mjs` — 27/27 com dados
fictícios: cobertura, esperado faltante, fila, gerar sem travar
pelo outro, conjunto criar/desatualizar/regenerar/desfazer,
individual × conjunto, tabela em partes, perfil sem valores e
presença das proteções de tela/PDF/OCR. Suíte existente inteira
passando (banco, fluxo completo 47/47, laudo/OCR, plano,
rascunho, relatório modelo e simples), `tsc` limpo e build de
produção aprovado.
