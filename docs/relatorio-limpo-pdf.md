# Relatório limpo, bonito e PDF sem poluição técnica

Correção urgente de desenho pedida pela proprietária em 30/12/2026:
o relatório baixado estava poluído, com fonte, provisória e
conferência repetidas em cada linha, e nada perto do relatório de
exemplo gerado pelo caderno dela. Estrutura e apresentação
inspiradas nesse exemplo, em síntese própria, sem copiar texto nem
dados; verde NutriExpert.

## Como ficou

- Cabeçalho discreto: marca, olho "Avaliação clínica e nutricional
  integrada", título "Relatório de Análise Laboratorial", paciente,
  período e emissão. Sem versão, sem serviços, sem selos.
- 1. Resumo clínico e principais alertas em caixa verde clara,
  frases curtas: marcador, posição, valor e faixa.
- 2. Evolução laboratorial comparativa em tabela única: marcador
  (com unidade), valor por data, faixa só com números e
  tendência/leitura curta. Grupo como faixa de subtítulo. Valor
  fora da faixa em vermelho discreto e negrito; dentro, verde
  escuro. Cabeçalho da tabela repete a cada página impressa.
- Seções seguintes numeradas e curtas: análise integrada, pontos
  para conduta, suplementação oral, injetáveis, peptídeos, plano
  alimentar e reavaliação. Assinatura discreta no fim.
- Tela e PDF são o mesmo documento: o que ela edita nas abas é o
  que sai no PDF. Paginação sem página em branco inicial (o
  `break-inside: avoid` nas seções inteiras foi removido).

## O que saiu do PDF

Referências bibliográficas/fontes, "provisória", "pendente",
"candidata", "conferência", "a confirmar", "critério", "fonte",
"quartil", nomes de fontes e avisos de sistema. Garantia em três
camadas:

1. A geração já nasce limpa (`lib/relatorio-modelo.ts`).
2. `limparTextoParaPdf` remove qualquer linha com termo técnico
   antes de imprimir, mesmo em texto antigo ou editado.
3. Relatório salvo antigo não editado recebe a base nova limpa
   automaticamente; edição manual dela é preservada.

As fontes das faixas continuam visíveis só na tela, na aba
Detalhes técnicos ("Fontes das faixas (só na tela, fora do PDF)"),
junto dos demais detalhes técnicos.

## Testes

`scripts/testar-relatorio-modelo.mjs`: nenhum termo proibido nas
seções geradas, faixa só com números, classe de cor do valor,
filtro de PDF e migração do relatório antigo preservando edição.
Demais testes existentes, `tsc --noEmit` e build de produção
aprovados. Construção local, sem push/deploy neste passo.

## Anamnese fora do relatório (30/12/2026)

Correção da proprietária: a anamnese não vai para o relatório da
forma como foi. Saiu o dump (queixas/história/medicamentos/
suplementos/alergias/hábitos/objetivo/saúde da mulher) do relatório
limpo, do texto inicial e da aba de detalhes. Fica só a correlação
curta e editável queixas × marcadores alterados, em síntese própria
no estilo de análise do caderno. A anamnese completa continua na
ficha da paciente. `limparTextoParaPdf` também barra as linhas de
dump em relatório antigo. Teste de ausência em
`scripts/testar-relatorio-modelo.mjs`.

## Conduta pronta e anamnese fora (30/12/2026, noite)

Correção da proprietária: saiu "alinhar conduta com a equipe
médica" e equivalentes (encaminhamento, rodapé de acompanhamento
profissional, "a definir na avaliação"). A seção virou **Conduta
proposta**: para cada marcador fora da faixa, direção de correção,
suportes relacionados do sistema e reavaliação — pronta para a
avaliação dela, sem deixar para o médico. Quando o sistema tiver
perfil médico, a conduta segue o perfil de quem gera.

A palavra anamnese também não aparece mais no relatório: saiu a
frase do cabeçalho do conjunto e o objetivo registrado do plano;
fica só a correlação queixas × marcadores alterados.
`limparTextoRelatorio` varre relatório antigo ao abrir e ao
regenerar — dump e frase saem, edição manual dela e correlação
ficam, sem reintroduzir. Testes de ausência em
`scripts/testar-relatorio-modelo.mjs` e
`scripts/testar-relatorio-conjunto-resultados.mjs`.
