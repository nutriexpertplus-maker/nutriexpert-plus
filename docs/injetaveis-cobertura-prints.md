# Injetáveis — cobertura dos prints x resumo (13/12/2026)

Pedido de Lucimar: conferir os 3 prints enviados contra o resumo
`Injetaveis.pdf` (56 injetáveis) e verificar se falta algum; trazer o
destaque de dosagens dos prints para o nosso design verde.

## Resultado da conferência

- **Resumo:** 56 injetáveis, cada um com card (categoria, nome,
  subtítulo, dose típica, evidência, meia-vida).
- **Prints recebidos:** 3 imagens, cobrindo **parcialmente 2 dos 56**:
  - **Glutationa reduzida (injetável)** — seções "Dose por Indicação"
    (3 indicações: suporte antioxidante/detox 600–1200 mg IV;
    neuroproteção em quimioterapia 1,5 g/m² IV; aplicação IM
    manipulada 600 mg) e "Linha do Tempo de Resultados"
    (imediato/minutos; semanas).
  - **Complexo B injetável** — só a seção "Dose por Indicação"
    (3 indicações, todas 1 ampola I+II IM: neuralgia/neurite;
    reposição/manutenção; anemia perniciosa).
- **Faltam fichas/prints de 54 dos 56** (lista abaixo). Do resumo só
  temos o card curto de cada um; ficha completa, de nenhum ainda.
- **Mesmo nos 2 cobertos, falta o resto da ficha:** comparando com a
  estrutura que já usamos (Visão Geral com O que é, Benefícios,
  Mecanismo de ação, Meia-vida, Observações, Contraindicações,
  Também conhecido como, Classificação; aba Protocolos; aba
  Pesquisa; aba Sinergia), os prints só trazem Dose por Indicação
  (os 2) e Linha do Tempo (só Glutationa). Faltam todas as outras
  seções dos 2, inclusive a Linha do Tempo do Complexo B.
- Conferência com o card do resumo: Glutationa no resumo é
  "600–2400 mg IV 1–2x/semana; 600 mg IM" — o print detalha por
  indicação e acrescenta a indicação de quimioterapia, que não está
  no card. Complexo B no resumo descreve a aplicação I+II IM e o
  ritmo em quadros agudos — o print detalha 3 indicações com
  frequências. Sem contradição direta; o print é mais detalhado.
- Dados dos prints extraídos, sem completar campos ausentes, em
  `~/workspace/nutriexpert-versoes/injetaveis-prints-extraidos.json`
  (provisório; nada entrou na base definitiva).

## Os 54 sem ficha/print (só card do resumo)

1. Vitamina B12 (Cobalamina)
2. Vitamina B1 (Tiamina)
3. Vitamina B6 (Piridoxina)
4. Ácido Fólico / Folato (Vitamina B9)
5. Vitamina C (Ácido ascórbico)
6. Vitamina D3 (Colecalciferol) IM
7. Vitamina K (Fitomenadiona)
8. Biotina (Vitamina B7)
9. Magnésio (Sulfato de Magnésio)
10. Cálcio (Gluconato de Cálcio)
11. Fósforo (Fosfato de potássio / sódio)
12. Zinco (Oligoelemento injetável)
13. Selênio (Selenito de sódio)
14. Cobre (Oligoelemento injetável)
15. Manganês (Oligoelemento injetável)
16. Cromo (Oligoelemento injetável)
17. Ácido Alfa-Lipoico (injetável)
18. NAD+ injetável
19. Coenzima Q10 injetável (ubiquinona/ubiquinol)
20. DMAE injetável (dimetilaminoetanol)
21. MIC (Metionina + Inositol + Colina)
22. L-Carnitina injetável
23. Taurina injetável
24. Arginina injetável
25. Glutamina injetável
26. Glicina injetável
27. Complexo de aminoácidos (pool injetável)
28. Ácido Deoxicólico (Desoxicolato de sódio)
29. Procaína / Gerovital H3 (histórico)
30. Resveratrol injetável
31. Vitamina B2 (Riboflavina)
32. Vitamina B3 (Niacina / Nicotinamida)
33. Vitamina B5 (Ácido Pantotênico / Dexpantenol)
34. Vitamina A (Palmitato de Retinol)
35. Vitamina E (Tocoferóis)
36. Vitamina K2 (Menaquinona-7 / MK-7)
37. Ferro injetável (Sacarato / Carboximaltose férrica) EV
38. NAC (N-Acetilcisteína)
39. BCAA injetável (Valina + Leucina + Isoleucina)
40. HMB (Beta-Hidroxi-Beta-Metilbutirato)
41. L-Tirosina
42. L-Fenilalanina
43. Baicalina
44. Curcumina lipossômica
45. Geranilgeraniol (GGOH)
46. Morosil (Citrus sinensis moro)
47. NADH
48. PQQ (Pirroloquinolina quinona)
49. Timomodulina
50. SAMe (S-Adenosilmetionina)
51. L-Prolina
52. Silício Orgânico
53. Colina
54. Metionina

## Componente visual implementado (nosso design verde)

- **Dose por Indicação** (aba Visão Geral da ficha, quando o ativo
  tiver `dose_por_indicacao[]`): grade de cards em fundo verde bem
  claro (#F2F7F3), título da indicação, dose em **pílula verde
  sólida** (#1A7A4C, texto branco, negrito), frequência e via em
  texto suave abaixo.
- **Linha do Tempo de Resultados** (quando houver
  `linha_tempo_resultados[]`): linha vertical verde-clara com
  marcadores circulares verdes, período em verde maiúsculo e
  descrição abaixo.
- **Dose típica em destaque** onde já exibíamos: cards da Biblioteca
  de Ativos, cabeçalho da ficha e bloco Classificação — selo em
  fundo menta (#EAF6EF) com texto verde-profundo (#0E3D28) em
  negrito. Baixo risco: só apresentação, nenhum dado muda.
- Modelo: campos opcionais `dose_por_indicacao[]`
  (indicacao, dose, frequencia?, via?) e
  `linha_tempo_resultados[]` (periodo, descricao) dentro da ficha
  do ativo. Ativo sem esses campos não mostra as seções (sem bloco
  vazio falso).
- **Base definitiva não foi populada** com os dados parciais dos
  prints: a aba Injetáveis continua em 0 até a importação auditada
  com o Word das fichas completas (ou prints das fichas restantes)
  e a aprovação das recomendações de importação.

## O que falta enviar para completar

1. Word com as fichas completas dos 56 injetáveis (como anunciado),
   ou prints das fichas dos 54 restantes + restante das fichas de
   Glutationa e Complexo B.
2. Idealmente cada ficha com as seções completas: Visão Geral
   (incl. Dose por Indicação e Linha do Tempo), Protocolos,
   Pesquisa e Sinergia.
