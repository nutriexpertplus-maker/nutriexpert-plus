# Fase A2 — Camada de catálogo do banco de marcadores

Aprovada pela proprietária em 16/12/2026: importar a camada de catálogo,
cada exame com um pequeno resumo do que ele marca, no desenho de duas
camadas no mesmo banco. As faixas funcionais seguem para decisão dela
na planilha, sem nada registrado antes da aprovação.

## O que entrou

- **831 exames** em `data/catalogo-marcadores.json` (~570 KB), gerados
  por `scripts/gerar-catalogo-marcadores.py` a partir das fontes
  versionadas em `data/fontes-marcadores/` (estrutura do índice do
  Manual de Exames Hermes Pardini 2015/2016 + códigos TUSS dos
  cabeçalhos). Das 923 entradas do índice, saíram 70 subitens de
  procedimento e as duplicidades de nome entre seções.
- Grupos: Patologia Clínica 517, Genética humana 133, Anatomia
  patológica/patologia molecular 47, Toxicologia 44, Drogas
  terapêuticas 26, Biologia molecular infecciosas 17, Triagem
  neonatal 16, Citogenética 14, Líquido seminal 10, Drogas de abuso 7.
  Genética e anatomia patológica entraram como grupos próprios, como
  aprovado no desenho de catálogo completo.
- Selo rotina (100) × especializado (731): classificação sugerida por
  seção/nome, revisável por ela.
- Código TUSS em 502 exames, onde consta no cabeçalho do manual.
- **Resumo de cada exame em síntese própria** (1–2 frases do que ele
  avalia), nenhum texto do manual copiado: 136 específicos de exames
  frequentes, 452 por padrão do tipo de exame (anticorpos, cultura,
  PCR/molecular, genética, toxicologia etc.) e 243 mais genéricos,
  declarados no campo `resumo_nivel` para revisão dela em lotes —
  exame raro com resumo genérico não inventa detalhe clínico.
- Referência laboratorial não foi inventada: o manual só a traz de
  forma explícita em parte dos exames e sem estrutura uniforme; entra
  como "a confirmar no laudo do laboratório". Faixa funcional pendente
  em todos os 831.
- **Ligação com os 92**: 87 marcadores de análise ligados a exames do
  catálogo (direto ou por painel, ex.: Hemograma liga 18, Tempo de
  Protrombina liga TAP/INR/atividade/padrão do dia). Os 5 sem entrada
  no manual (anticorpos anti-Candida ×4 e H. pylori IgA) seguem como
  estavam, só com as fontes dela.

## Tela

- Biblioteca de Marcadores com alternância **Análise (92) × Catálogo
  completo (831)**. A camada de análise não mudou, inclusive o painel
  de faixas funcionais pendentes (91 de 92).
- Catálogo: busca por nome/sinônimo/resumo/código TUSS, filtros
  rotulados por grupo e frequência, contador, cards com resumo e
  "carregar mais" de 60 em 60 para não pesar.
- Ficha resumida em `/bibliotecas/marcadores/catalogo/[id]`: resumo,
  grupo, frequência, TUSS, referência honesta, faixa funcional
  pendente, fonte/página do manual e link para a ficha completa do
  marcador de análise quando houver.

## Testes

- `python3 scripts/gerar-catalogo-marcadores.py --check`: 831 exames,
  ids únicos, resumo em todos, faixa funcional nula em todos, 87
  marcadores de análise ligados, arquivo idêntico ao gerado.
- `tsc --noEmit` limpo e build de produção aprovado.
- Rotas protegidas: sem sessão, biblioteca e ficha de catálogo
  redirecionam para o login.
- Preservado: 92 marcadores intactos, ativos 233/56/65/3, protocolos
  205/23/18, Meus Protocolos e login.

## Pendências abertas

- Revisão dos resumos em lotes, começando pela rotina; 243 genéricos
  aguardam refinamento com ela.
- Selo rotina × especializado a revisar.
- Faixas funcionais: decisão dela na planilha (hemograma livro ×
  tabela primeiro), depois grupo a grupo.
- Promoção de exame de catálogo a marcador de análise quando ela
  quiser usar na prática (Fase B em diante).
