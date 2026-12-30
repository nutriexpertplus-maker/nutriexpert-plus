# Análise de exames completa (30/12/2026)

Fechamento da parte de análise de exames, a pedido da proprietária
enquanto reanexa o Calixto completo no Drive.

## Referência normal conferida na página

83 marcadores com cobertura nos livros conferidos página a página
(`data/fontes-marcadores/referencia-normal-conferida.json`,
`docs/conferencia-referencia-normal.md`): **73 com faixa utilizável**
(234 faixas utilizáveis de 253 registradas; 19 conferidas mas não
utilizáveis por unidade ambígua/meta/valor pontual, mantidas com
observação). **10 pendentes na unidade padrão**: RDW, Blastos,
Colesterol não-HDL, Glicose estimada média, Anticorpo
antitireoglobulina, DHT, Calprotectina fecal, TNF, Indican e
Pesquisa de fungos — motivo declarado em cada ficha. Divergências
entre livros visíveis na ficha técnica, nunca no PDF limpo.
Conversão só inequívoca e declarada. Vitamina D laboratorial
30–100 registrada sem tocar a faixa funcional dela, 50–70.

O gerador do banco (`scripts/gerar-banco-marcadores-camadas.py`)
embute a conferência em `camadas.referencia_normal_conferida` e
atualiza `referencia_normal_estado` e as contagens
(`referencia_normal_utilizavel: 73`).

## Interpretação alto/baixo dos 92

Síntese própria, revisável, 92/92 por grupo
(`data/fontes-marcadores/interpretacao-marcadores.json`,
`docs/interpretacao-marcadores.md`): o que avalia, leitura baixo/
alto (positivo/negativo nos qualitativos), cuidados/interferências.
Sem diagnóstico, prescrição ou dose. Aparece na ficha do marcador
e, para os pontos de atenção, na Análise integrada do relatório
limpo — frase curta, sem fonte nem aviso técnico no PDF.

## Fluxo completo testado

`scripts/testar-fluxo-analise-completo.mjs` (47 testes, dados
fictícios): serviços → paciente → vários anexos em datas
diferentes → conferência bloqueando pendente/ciclo → relatório
limpo só com seções marcadas → edição por abas refletindo no PDF
(inclusive referência/classificação editadas à mão) → PDF sem
termos técnicos → reabrir em Pacientes. Defeitos corrigidos:
vazamento de "critério/fonte" pelo plano alimentar, serviço
desconhecido liberando seções, edição "1.234,56", marcador fora
do banco sumindo da tabela, aviso/erro saindo impresso.

## Pendências honestas para ela decidir

Ver `docs/fluxo-analise-completo.md` (16 itens) e as fichas:
revisar interpretação grupo a grupo; decidir os 10 pendentes de
referência normal e os 27 nomes novos; aprovar faixas funcionais
grupo a grupo (37 provisórias governando com rótulo); material
integrativo completo (Calixto) entra pelo importador versionado;
arquivo original do laudo ainda não guardado (Storage aguarda
aprovação); teste logada com exames reais.
