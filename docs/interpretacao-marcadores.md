# Interpretação dos marcadores — cobertura

Textos de leitura alto/baixo dos 92 marcadores de análise, em síntese própria e linguagem simples,
guardados em `data/fontes-marcadores/interpretacao-marcadores.json` (agrupado por grupo, por `id`).

- Cada marcador traz: o que avalia (1 frase), leitura quando baixo e quando alto
  (nos qualitativos, leitura negativo/positivo), cuidados/interferências comuns
  (jejum, ciclo, medicamento, coleta) quando relevantes, unidade, tipo de resultado
  e direção de quartil vindas de `data/marcadores.json`.
- Hormônios lembram fase do ciclo/DUM e menopausa; sem esse contexto, vários números perdem sentido.
- Linguagem de apoio à leitura — “pode estar relacionado / merece olhar junto com a história”.
  Sem diagnóstico, sem prescrição, sem dose e sem faixa nova: faixas funcionais e direção de quartil
  continuam como estão nos arquivos de marcadores, aguardando decisão/revisão da proprietária.
- Todos os 92 itens estão com `revisavel: true` e `status: aguardando_revisao` (8 qualitativos com leitura negativo/positivo).

## Cobertura por grupo (92/92)

| Grupo | Marcadores |
|---|---:|
| Hemograma — série vermelha | 7 |
| Hemograma — série branca | 10 |
| Plaquetas e coagulação | 6 |
| Cardiovascular / lipídios | 7 |
| Perfil metabólico / glicêmico | 6 |
| Hepático | 7 |
| Proteínas | 4 |
| Renal | 2 |
| Eletrólitos e minerais | 6 |
| Ferro / anemia | 2 |
| Vitaminas | 4 |
| Tireoide | 6 |
| Hormônios | 12 |
| Intestino / fungos / imunidade | 13 |
| **Total** | **92** |

## Marcadores por grupo

### Hemograma — série vermelha (7)

CHCM (`chcm`), HCM (hemoglobina corpuscular média) (`hcm`), Hematócrito (`hematocrito`), Hemoglobina (`hemoglobina`), Hemácias (`hemacias`), RDW (`rdw`), VCM (volume corpuscular médio) (`vcm`).

### Hemograma — série branca (10)

Bastões (`bastoes`), Basófilos (`basofilos`), Blastos (`blastos`), Eosinófilos (`eosinofilos`), Leucócitos (`leucocitos`), Linfócitos (`linfocitos`), Metamielócitos (`metamielocitos`), Mielócitos (`mielocitos`), Monócitos (`monocitos`), Segmentados (`segmentados`).

### Plaquetas e coagulação (6)

Atividade da protrombina (`atividade-da-protrombina`), INR (`inr`), Padrão do dia (TAP) (`padrao-do-dia-tap`), Plaquetas (`plaquetas`), PTT (tempo de tromboplastina) (`ptt`), TAP (tempo de protrombina) (`tap`).

### Cardiovascular / lipídios (7)

Colesterol LDL (`colesterol-ldl`), Colesterol não-HDL (`colesterol-nao-hdl`), Colesterol total (`colesterol-total`), Colesterol VLDL (`colesterol-vldl`), HDL-colesterol (`hdl-colesterol`), Homocisteína (`homocisteina`), Triglicerídeos (`triglicerideos`).

### Perfil metabólico / glicêmico (6)

Glicose (`glicose`), Glicose estimada média (`glicose-estimada-media`), Hemoglobina glicada (A1c) (`hemoglobina-glicada-a1c`), Insulina basal (`insulina-basal`), Peptídeo C (`peptideo-c`), Ácido úrico (`acido-urico`).

### Hepático (7)

Bilirrubina direta (`bilirrubina-direta`), Bilirrubina indireta (`bilirrubina-indireta`), Bilirrubina total (`bilirrubina-total`), Fosfatase alcalina (`fosfatase-alcalina`), Gama GT (`gama-gt`), TGO (AST) (`tgo-ast`), TGP (ALT) (`tgp-alt`).

### Proteínas (4)

Albumina (`albumina`), Globulinas (`globulinas`), Proteínas totais (`proteinas-totais`), Relação A/G (`relacao-a-g`).

### Renal (2)

Creatinina (`creatinina`), Ureia (soro) (`ureia-soro`).

### Eletrólitos e minerais (6)

Cloretos (soro) (`cloretos-soro`), Cálcio (soro) (`calcio-soro`), Magnésio (`magnesio`), Potássio (sangue) (`potassio-sangue`), Sódio (`sodio`), Zinco (`zinco`).

### Ferro / anemia (2)

Ferritina sérica (`ferritina-serica`), Ferro sérico (`ferro-serico`).

### Vitaminas (4)

Vitamina B12 (`vitamina-b12`), Vitamina C (`vitamina-c`), Vitamina D3 25-hidroxi (`vitamina-d3-25-hidroxi`), Ácido fólico (`acido-folico`).

### Tireoide (6)

Anti-TPO (tireoperoxidase) (`anti-tpo`), Anticorpo antitireoglobulina (`anticorpo-antitireoglobulina`), T3 total (`t3-total`), T4 livre (`t4-livre`), TRAb (anticorpo antirreceptor de TSH) (`trab`), TSH ultrassensível (`tsh-ultrassensivel`).

### Hormônios (12)

Androstenediona (`androstenediona`), Cortisol basal (`cortisol-basal`), DHEA-S (sulfato de dehidroepiandrosterona) (`dhea-s`), Di-hidrotestosterona (DHT) (`di-hidrotestosterona-dht`), Estradiol (`estradiol`), Estrona (`estrona`), FSH (hormônio folículo-estimulante) (`fsh`), LH (hormônio luteinizante) (`lh`), Progesterona (`progesterona`), Prolactina (`prolactina`), SHBG (`shbg`), Testosterona (`testosterona`).

### Intestino / fungos / imunidade (13)

Anticorpos IgA anti-Helicobacter pylori (`anticorpos-iga-anti-helicobacter-pylori`), Anticorpos IgM anti-Candida albicans (`anticorpos-igm-anti-candida-albicans`), Calprotectina fecal (`calprotectina-fecal`), Candida albicans IgA, anticorpos anti (`candida-albicans-iga-anticorpos-anti`), Candida albicans IgG, anticorpos anti (`candida-albicans-igg-anticorpos-anti`), Enolase neuronal específica (`enolase-neuronal-especifica`), Fator de necrose tumoral (TNF) (`fator-de-necrose-tumoral-tnf`), Helicobacter pylori IgG (`helicobacter-pylori-igg`), IgE total (`ige-total`), Indican, pesquisa (`indican-pesquisa`), Pesquisa de fungos (`pesquisa-de-fungos`), Sangue oculto, pesquisa (`sangue-oculto-pesquisa`), Título IgM anti-Candida albicans (`titulo-igm-anti-candida-albicans`).

## Como revisar

Editar o texto direto no JSON, marcador a marcador; ao aprovar um item, trocar o `status` dele
de `aguardando_revisao` para o estado combinado. Nada aqui entra na tela sem essa revisão.
