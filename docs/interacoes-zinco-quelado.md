# Interações conhecidas do Zinco quelado (13/12/2026)

A proprietária (Lucimar) enviou a lista de 25 "Interações conhecidas" do
Zinco quelado e aprovou a importação. Antes, a ficha tinha só 2 interações
resumidas (Cobre e Vitamina C); a ficha em si já estava completa nas
demais seções.

## O que entrou

- **25 interações** na aba Sinergia da ficha `zinco-quelado`, bloco
  "Interações conhecidas (25)": **22 sinergias** e **3 de
  competição/cuidado** (Cálcio quelado, Ferro quelado e Cobre), estas com
  selo âmbar "Atenção — competição/cuidado" e fundo destacado.
- Texto fiel ao enviado, com acentuação corrigida apenas onde óbvio
  (ex.: "imunologico" → "imunológico", "formulas" → "fórmulas").
- **Todas as 25 ligadas à ficha do parceiro** (nome do parceiro clicável):
  Magnésio dimalato, Vitamina C, Testofen, Wellmune, Tribulus terrestris,
  Betacaroteno, Selênio Quelado, Echinacea purpurea, Vitamina C revestida,
  Própolis verde, Beta glucana, Vitamina A, Selênio, Cálcio quelado,
  Bilberry, Piridoxal (→ Piridoxal 5-fosfato, por apelido), Mucuna
  pruriens, Quercetina, Vitamina B6, Silício orgânico, Vitamina B5,
  Cistina L (→ Cistina, por apelido), Ferro quelado, Lisina e Cobre.
  Entre apresentações da mesma substância, o link vai para a oral.
  Nenhum parceiro ficou sem ficha.
- As 2 interações resumidas anteriores foram substituídas pela redação da
  proprietária (Cobre e Vitamina C constam uma única vez, sem duplicar).
- As 4 sinergias-resumo da ficha foram preservadas, sem alteração.
- Nenhum outro registro da base foi alterado (292 apresentações intactas,
  conferido por comparação registro a registro).

## Fonte e reprodução

- Fonte versionada: `data/fontes/zinco-quelado-interacoes.json`
- Script idempotente: `scripts/importar-interacoes-zinco-quelado.py`
  (resolve `parceiro_id` por nome/apelido exato, prefere apresentação
  oral, falha se um parceiro ficar ambíguo)
- Registro também em `meta.interacoes_zinco_quelado` de `data/ativos.json`

## Modelo de dados

`ficha.interacoes` agora aceita objetos estruturados
`{ parceiro, parceiro_id?, tipo: "sinergia" | "competicao_cuidado", texto }`,
além dos formatos antigos da base fundida (texto solto e
`{ ativo, descricao }`), que continuam renderizando. A aba Sinergia
segue só com combinações/interações, sem lista de protocolos.

De quebra, o renderizador de listas da ficha passou a aceitar os
formatos mistos já presentes na base (texto solto em
benefícios/sinergias/pesquisas/interações e pesquisas como
`{ titulo, ano }`), que antes quebrariam a aba correspondente.
Nenhum dado dessas fichas foi alterado.
