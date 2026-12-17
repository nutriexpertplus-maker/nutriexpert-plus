# Complementação das fichas orais — 17/12/2026

Pedido da proprietária: gravar o Word
`Partes_das_fichas_incompletas.docx` e dizer se ainda há ficha de
ativo incompleta para ela enviar.

## O que o Word realmente traz

- 1 tabela, **56 fichas orais**, sem duplicadas entre si. A célula do
  Zinco quelado começa com rótulos de categoria antes do nome; o NAC
  casa com a ficha N-AcetilCisteína.
- **Nenhuma das 33 fichas orais magras veio neste Word.** As 56 já
  estavam marcadas **completas** na base, mas com partes ausentes —
  sobretudo mecanismo de ação (32 sem) e interações conhecidas.
  Por isso nenhum selo de incompleta saiu nesta importação: o que
  mudou foi o conteúdo das fichas completas.
- Cada ficha traz descrição, apelidos, o que é, benefícios,
  observações com contraindicações e sinergias, classificação,
  evidência, meia-vida, mecanismo, dose típica, pesquisas,
  protocolos mencionados e interações conhecidas.

## O que foi gravado

Script reproduzível `scripts/importar-complementacao-fichas-orais.py`
(extrai o Word para a fonte versionada
`data/fontes/complementacao-fichas-incompletas.json` e aplica em
`data/ativos.json` com união sem duplicar texto equivalente;
idempotente — segunda rodada sem acréscimo, arquivo idêntico).

Acréscimos líquidos na base:

- **Mecanismo de ação preenchido em 32 fichas** que estavam sem;
- **265 interações conhecidas** novas em 35 fichas (a Vitamina C,
  por exemplo, saiu de 0 para 50; o Zinco quelado manteve as 25
  estruturadas, sem duplicar);
- **146 pesquisas/referências** novas em 49 fichas;
- 22 benefícios, 18 sinergias e 370 protocolos mencionados novos;
- frases novas de o que é, observações e contraindicações unidas às
  existentes, preservando toda informação diferente;
- 52 das 56 fichas ganharam conteúdo novo; Cactin, CherryPURE,
  Testofen e Imunel já estavam cobertas pelo que havia.

## Divergências — nada resolvido sozinho

- **Morosil**: dose 500mg no Word × "400 a 500mg" exibido — nova
  pendência aberta na ficha, com selo Conferência pendente.
- Imunel (200 × 300mg), Rutina (100 × 200mg) e as meias-vidas de
  Gengibre, Bifidobacterium lactis, Ferro quelado, Vitamina E,
  Griffonia e NAC já constavam como pendências abertas da
  mesclagem anterior; não foram duplicadas nem resolvidas.
- Categoria e evidência das 56 conferem com a base.

## O que ainda falta

Relatório completo, por aba e com o que falta em cada ficha, em
`docs/fichas-incompletas-restantes.md` e
`docs/fichas-incompletas-restantes.xlsx` (gerados por
`scripts/gerar-relatorio-fichas-incompletas.py`):

- **Oral: 33 magras** de 233 — faltam benefícios, observações,
  contraindicações, sinergias, mecanismo, pesquisas e interações
  (6 nem descrição têm: Berberina, D-Manose, Hamamélis, Inositol,
  Salix Alba, Vitamina A);
- **Injetáveis: 24** de 56 (23 magras + Vitamina B6 incompleta) —
  faltam sobretudo contraindicações, sinergias, pesquisas,
  interações e concentração da ampola;
- **Peptídeos: 6 incompletas** de 65 — faltam descrição,
  benefícios, mecanismo, pesquisas, dose por indicação, linha do
  tempo, evidência e meia-vida;
- **Tópico: nenhuma** incompleta.

Além das magras/incompletas, o relatório lista fichas marcadas
completas ainda sem mecanismo (30 orais), sem interações
(33 orais, 27 injetáveis, 37 peptídeos, 2 tópicos) ou sem
pesquisas (2 orais, 18 injetáveis), para complementar quando
houver material.
