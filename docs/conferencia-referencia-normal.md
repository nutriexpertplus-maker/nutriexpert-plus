# Conferência da referência normal dos livros — 83 marcadores

Data da conferência: 30/12/2026. Arquivo de dados: `data/fontes-marcadores/referencia-normal-conferida.json`.

## Resultado

- Marcadores conferidos: **83** (os 92 de análise principal menos os 9 sem cobertura nos livros).
- Com pelo menos uma faixa utilizável conferida na página: **73**.
- Pendentes, sem faixa utilizável na unidade padrão: **10**.
- Faixas registradas no JSON: **253** (234 utilizáveis e 19 conferidas mas não utilizáveis, mantidas para não esconder erro de unidade, meta terapêutica ou contexto errado).

“Utilizável” aqui quer dizer apenas: faixa ou limite visto atribuído ao marcador na página do livro, com fonte, página do PDF, texto original curto, unidade e contexto (sexo, idade, jejum, fase do ciclo/menopausa quando houver), em unidade compatível com a unidade padrão do marcador ou com conversão inequívoca declarada. Não é escolha de faixa governante, não substitui a faixa funcional decidida pela Lucimar e não substitui a referência do laudo do laboratório/método.

## Método

- Texto dos PDFs extraído com `pdftotext -layout`; página citada é o índice 1-based da página no PDF.
- A faixa só entrou quando estava na mesma linha, tabela ou contexto imediato do marcador/sinônimo. Faixa de item vizinho não foi atribuída (ex.: creatina ≠ creatinina, cálcio ionizado ≠ total, folato eritrocitário ≠ sérico, T3 livre ≠ total, 17-hidroxiprogesterona ≠ progesterona, DHEA ≠ DHEA-S, testosterona livre/biodisponível ≠ total).
- Conversão só quando inequívoca e declarada na própria faixa: g/L→mg/dL ×100; mg/L→mg/dL ÷10; g/L→g/dL ÷10; µg/L = ng/mL; ng/L = pg/mL; UI/L = mUI/mL; mU/L = µIU/mL; mmol/L = mEq/L em íon monovalente; ng/mL→ng/dL ×100; pg/mL→ng/dL ÷10; ng/dL→ng/mL ÷100; kU/L = UI/mL; G/L→/mm³ ×1.000; T/L = milhões/mm³.
- Na dúvida de unidade, inconsistência interna, meta terapêutica ou valor pontual sem intervalo, a faixa ficou registrada com `utilizavel=false` e observação.
- Divergências entre livros — e dentro da mesma obra, como tabela-resumo × capítulo do Caquet — ficaram registradas em `divergencias`, sem escolha escondida.
- Fontes prioritárias: Wallach, Caquet, Maria José e Bolso; apostilas/cursos como contraponto. Gabriel Carvalho é caso clínico/olhar funcional e só entrou como registro não utilizável quando faltava unidade. O guia Hormônios é fisiologia e não trouxe faixas laboratoriais úteis para estes marcadores.

## Pendentes e por quê

| Marcador | Unidade padrão | Motivo |
|---|---|---|
| RDW (`rdw`) | % | Sem faixa conferível em %: Wallach dá 12,1–14 fL e Gabriel Carvalho 11,5–15 sem unidade. Não converter nem presumir %. |
| Blastos (`blastos`) | % | Nenhuma tabela diferencial conferida lista blastos como item normal do sangue periférico; não inferir 0% só da ausência na tabela. |
| Colesterol não-HDL (`colesterol-nao-hdl`) | mg/dL | Sem referência normal conferível: os livros trazem apenas metas de tratamento por risco cardiovascular/diabetes. |
| Glicose estimada média (`glicose-estimada-media`) | mg/dL | Sem faixa normal impressa nos livros; só a fórmula de cálculo a partir da HbA1c (Wallach p.949). Não derivar faixa a partir da A1c sem decisão registrada. |
| Anticorpo antitireoglobulina (`anticorpo-antitireoglobulina`) | UI/mL | Sem limite conferível em UI/mL nas obras: presença/menção sem faixa de referência atribuída ao anticorpo antitireoglobulina. |
| Di-hidrotestosterona (DHT) (`di-hidrotestosterona-dht`) | pg/mL | Sem faixa conferível em pg/mL: DHT aparece só em fisiologia/menção nas obras, sem verbete com valores de referência. |
| Calprotectina fecal (`calprotectina-fecal`) | µg/g | Sem faixa quantitativa conferível em µg/g: Wallach só declara resultado negativo para calprotectina nas fezes. |
| Fator de necrose tumoral (TNF) (`fator-de-necrose-tumoral-tnf`) | pg/mL | Sem faixa conferível em pg/mL: nenhuma obra traz valores de referência para dosagem de TNF. |
| Indican, pesquisa (`indican-pesquisa`) | qualitativo | Sem referência conferível: indican não tem verbete/faixa nas obras; a menção localizada é interferência analítica, não resultado normal. |
| Pesquisa de fungos (`pesquisa-de-fungos`) | qualitativo | Sem referência conferível para pesquisa de fungos: presença do termo nos livros não traz resultado normal atribuído a este exame. |

## Divergências que merecem decisão antes de qualquer uso

- **Ureia:** Maria José/apostila 20–40 mg/dL e Caquet 10–50 mg/dL são ureia total; Wallach 7–23 e Bolso 10–20 mg/dL parecem BUN/nitrogênio ureico e ficaram não utilizáveis para ureia sérica.
- **PTT/TTPa:** Wallach 22,3–34,0 s × Caquet 30–40 s. As duas fontes declaram dependência de reagente/equipamento; sem laudo do laboratório, não dá para escolher.
- **HbA1c:** normal <5,6–5,7% ou 4–6% nas fontes atuais × Bolso 2,2–4,8% em não diabético, divergência forte de método/época.
- **Lipídios:** LDL, HDL, colesterol total e triglicerídeos vêm como categorias de risco/desejável, não como intervalo populacional único; colesterol não-HDL só tem meta terapêutica e ficou pendente.
- **Hormônios:** estradiol, estrona, FSH, LH e progesterona só são utilizáveis com fase do ciclo/menopausa; testosterona, DHEA-S, androstenediona, prolactina e SHBG exigem sexo/idade. Faixa “geral” sem contexto seria erro.
- **Vitamina D:** suficiência laboratorial 30–100 ng/mL nos livros não muda a faixa funcional da Lucimar, 50–70 ng/mL.
- **Ferritina, B12, fosfatase alcalina, gama GT e TGP:** tetos/pisos variam muito por fonte, sexo e idade; o JSON guarda todas as conferidas para decisão, sem eleger uma.
- **Erros de unidade impressos:** CHCM em % (Maria José), HCM em μg (Maria José), potássio/sódio em “nmol/L” em tabelas de caso, ácido fólico em mg/mL (Bolso), T4 “livre” com valor de T4 total (apostila). Todos ficaram não utilizáveis, com observação.

## Exemplos de conferência

- **PTT:** Wallach p.1087, verbete “TEMPO DE TROMBOPLASTINA PARCIAL (TTP, TTPa)”, 22,3–34,0 s; Caquet p.638, TTPa 30–40 s. Divergência registrada, nenhuma escolhida.
- **Ácido úrico:** Caquet p.50 homem 40–60 mg/L → 4,0–6,0 mg/dL com conversão declarada (÷10), contra Wallach p.745 homem 2,5–8,0 mg/dL.
- **RDW:** Wallach p.984 dá 12,1–14 fL e Gabriel Carvalho p.3 dá 11,5–15 sem unidade; como o marcador é em %, ficou pendente em vez de presumir %.
- **Calprotectina fecal:** Wallach p.819 só diz “resultado negativo”; sem ponto de corte em µg/g, ficou pendente na unidade padrão.
- **Sangue oculto:** Wallach p.1040, “Valores de referência: resultado negativo” — qualitativo utilizável.

## Lista dos 73 com faixa utilizável (primeira faixa utilizável registrada; ver JSON para todas)

| Marcador | Exemplo de faixa utilizável conferida |
|---|---|
| CHCM (`chcm`) | 32–36 g/dL (adulto; limiar de normocromia) — caquet p.234 |
| HCM (hemoglobina corpuscular média) (`hcm`) | 27–34 pg (verbete do índice) — wallach p.951 |
| Hematócrito (`hematocrito`) | 37–47 % (mulheres adultas) — wallach p.947 |
| Hemoglobina (`hemoglobina`) | 12–16 g/dL (mulheres adultas) — wallach p.949 |
| Hemácias (`hemacias`) | 4,4–5,8 milhões/mm³ (homens) — bolso p.28 |
| VCM (volume corpuscular médio) (`vcm`) | 82–101 fL (verbete do índice) — wallach p.1138 |
| Bastões (`bastoes`) | 1–5 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Basófilos (`basofilos`) | 0–3 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Eosinófilos (`eosinofilos`) | 0–4 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Leucócitos (`leucocitos`) | 4500–10000 /mm³ (adulto) — maria-jose p.223 |
| Linfócitos (`linfocitos`) | 20–50 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Metamielócitos (`metamielocitos`) | 0–0 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Mielócitos (`mielocitos`) | 0–0 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Monócitos (`monocitos`) | 2–6 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Segmentados (`segmentados`) | 40–70 % (tabela diferencial do hemograma) — maria-jose p.223 |
| Atividade da protrombina (`atividade-da-protrombina`) | 80–100 % (tabela de valores normais) — caquet p.31 |
| INR (`inr`) | 0,8–1,2 índice (sem unidade) (indivíduo normal, sem anticoagulante) — caquet p.451 |
| Plaquetas (`plaquetas`) | 130000–400000 /mm³ (tabela de hemograma) — maria-jose p.223 |
| PTT (tempo de tromboplastina) (`ptt`) | 22,3–34 segundos (varia com lote/tipo de reagente e equipamento) — wallach p.1087 |
| TAP (tempo de protrombina) (`tap`) | 12–14 segundos (tempo de protrombina/Quick) — caquet p.632 |
| Colesterol LDL (`colesterol-ldl`) | limite 100 mg/dL (≥20 anos; categoria ótimo) — maria-jose p.46 |
| Colesterol total (`colesterol-total`) | limite 200 mg/dL (categoria desejável) — maria-jose p.36 |
| Colesterol VLDL (`colesterol-vldl`) | limite 30 mg/dL (categoria desejável) — apostila-monique p.4 |
| HDL-colesterol (`hdl-colesterol`) | limite 40 mg/dL (≥20 anos; limite de HDL baixo) — maria-jose p.46 |
| Homocisteína (`homocisteina`) | 5–15 µmol/L (homocisteína total) — wallach p.947 |
| Triglicerídeos (`triglicerideos`) | limite 150 mg/dL (≥20 anos; categoria ótimo) — maria-jose p.47 |
| Glicose (`glicose`) | 70–99 mg/dL (jejum) — maria-jose p.91 |
| Hemoglobina glicada (A1c) (`hemoglobina-glicada-a1c`) | limite 5,6 % (critério ADA 2010 citado) — wallach p.949 |
| Insulina basal (`insulina-basal`) | 2–17 µIU/mL (jejum) — caquet p.454 |
| Peptídeo C (`peptideo-c`) | 0,9–7,1 ng/mL (verbete do exame) — wallach p.1035 |
| Ácido úrico (`acido-urico`) | 2,5–8 mg/dL (homens) — wallach p.745 |
| Bilirrubina direta (`bilirrubina-direta`) | 0–0,4 mg/dL (fração direta/conjugada) — wallach p.810 |
| Bilirrubina indireta (`bilirrubina-indireta`) | limite 0,8 mg/dL (limite superior) — maria-jose p.180 |
| Bilirrubina total (`bilirrubina-total`) | 0,3–1,2 mg/dL (>4 meses) — wallach p.810 |
| Fosfatase alcalina (`fosfatase-alcalina`) | 30–115 U/L (>16 anos) — wallach p.917 |
| Gama GT (`gama-gt`) | 7–50 U/L (≥16 anos) — wallach p.928 |
| TGO (AST) (`tgo-ast`) | 10–40 U/L (>1 ano) — wallach p.762 |
| TGP (ALT) (`tgp-alt`) | 10–40 U/L (>1 ano) — wallach p.762 |
| Albumina (`albumina`) | 3,5–4,8 g/dL (>16 anos) — wallach p.752 |
| Globulinas (`globulinas`) | 1,3–3,2 g/dL (tabela de caso com valores de referência) — maria-jose p.190 |
| Proteínas totais (`proteinas-totais`) | 6–8 g/dL (3 anos até idade adulta) — wallach p.1058 |
| Creatinina (`creatinina`) | 0,9–1,3 mg/dL (homem) — caquet p.256 |
| Ureia (soro) (`ureia-soro`) | 20–40 mg/dL (soro) — maria-jose p.135 |
| Cloretos (soro) (`cloretos-soro`) | 97–110 mEq/L (soro) — wallach p.831 |
| Cálcio (soro) (`calcio-soro`) | 8,7–10,7 mg/dL (cálcio total sérico) — wallach p.813 |
| Magnésio (`magnesio`) | 1,6–2,4 mg/dL (soro) — wallach p.1005 |
| Potássio (sangue) (`potassio-sangue`) | 3,5–5,3 mEq/L (>1 ano) — wallach p.1046 |
| Sódio (`sodio`) | 135–145 mEq/L (soro) — wallach p.1079 |
| Zinco (`zinco`) | 70–120 µg/dL (adulto) — wallach p.1140 |
| Ferritina sérica (`ferritina-serica`) | 23–336 ng/mL (homens) — wallach p.908 |
| Ferro sérico (`ferro-serico`) | 28–170 µg/dL (mulheres) — wallach p.909 |
| Vitamina B12 (`vitamina-b12`) | 180–914 pg/mL (faixa de referência) — wallach p.1129 |
| Vitamina C (`vitamina-c`) | 0,4–2 mg/dL (jejum) — wallach p.1133 |
| Vitamina D3 25-hidroxi (`vitamina-d3-25-hidroxi`) | 30–100 ng/mL (categoria suficiência) — wallach p.1135 |
| Ácido fólico (`acido-folico`) | 5–15 ng/mL (sérico; eritrocitário é outro marcador) — caquet p.680 |
| Anti-TPO (tireoperoxidase) (`anti-tpo`) | limite 35 UI/mL (adulto, a título indicativo) — caquet p.116 |
| T3 total (`t3-total`) | 0,87–1,78 ng/mL (T3 total) — wallach p.1116 |
| T4 livre (`t4-livre`) | 0,58–1,64 ng/dL (adultos) — wallach p.1107 |
| TSH ultrassensível (`tsh-ultrassensivel`) | 0,28–3,89 µIU/mL (18 anos, ambos os sexos) — wallach p.968 |
| Androstenediona (`androstenediona`) | 0,5–4,3 ng/mL (mulheres 18–40 anos) — wallach p.768 |
| Cortisol basal (`cortisol-basal`) | 8,7–22,4 µg/dL (manhã) — wallach p.855 |
| DHEA-S (sulfato de dehidroepiandrosterona) (`dhea-s`) | 35–430 µg/dL (feminino, 95% centrais) — wallach p.875 |
| Estradiol (`estradiol`) | 27–122 pg/mL (mulheres não grávidas, metade da fase folicular) — wallach p.891 |
| Estrona (`estrona`) | 9–36 pg/mL (homens ≥18 anos) — wallach p.896 |
| FSH (hormônio folículo-estimulante) (`fsh`) | 1,27–19,26 mUI/mL (homens) — wallach p.971 |
| LH (hormônio luteinizante) (`lh`) | 1,24–8,62 mUI/mL (homens) — wallach p.971 |
| Progesterona (`progesterona`) | 0,14–2,06 ng/mL (homens) — wallach p.1055 |
| Prolactina (`prolactina`) | 2,64–13,13 ng/mL (homens) — wallach p.1056 |
| SHBG (`shbg`) | 13–71 nmol/L (homens, 95% centrais) — wallach p.941 |
| Testosterona (`testosterona`) | 400–1080 ng/dL (homens 18–39 anos, testosterona total) — wallach p.1102 |
| Enolase neuronal específica (`enolase-neuronal-especifica`) | 3,7–8,9 ng/mL (soro) — wallach p.883 |
| IgE total (`ige-total`) | limite 53 UI/mL (0–2 anos) — wallach p.975 |
| Sangue oculto, pesquisa (`sangue-oculto-pesquisa`) | negativo qualitativo (fezes) — wallach p.1040 |

## Observação de cobertura

O denominador seguiu a lista oficial do banco: 83 com cobertura e 9 sem cobertura. Há uma divergência interna nessa lista: **Helicobacter pylori IgG** está entre os 9 “sem cobertura”, mas o próprio banco registra presença dele em Maria José, Caquet, Bolso e Wallach, sempre sem faixa extraída. Ele ficou fora dos 83 nesta conferência; se a Lucimar quiser, entra como 84º marcador a conferir, provavelmente pendente por falta de faixa.

Nada foi commitado nem publicado nesta tarefa; nenhum arquivo de `app/`, `components/` ou `lib/` foi alterado.
