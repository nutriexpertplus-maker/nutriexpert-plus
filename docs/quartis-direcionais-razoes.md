# Quartis direcionais e razões calculadas

Decisão da proprietária em 17/12/2026: "constrói direção dos quartis e razões com suas sugestões, eu reviso depois". As direções abaixo são **sugestão aguardando revisão dela**, marcador a marcador — marcadas nos dados (`direcao_quartil_status: sugestao_aguardando_revisao`), editáveis em `data/marcadores.json` sem migração (script reproduzível: `scripts/aplicar-direcao-quartis.py`).

## Regras

- Quartil é leitura posicional dentro da faixa-base (laboratorial quando definida; senão a referência impressa no relatório, a confirmar). Direção **não** vira faixa funcional inventada.
- Onde ela já definiu faixa funcional (Vitamina D 50–70 ng/mL), a faixa continua mandando; o quartil é leitura complementar.
- Marcador com referência em limite (ex.: LDL < 100) não tem posição de quartil: a tela diz "sem quartil nesta leitura" e mostra a direção sugerida, sem inventar posição.
- Hormônio que depende da fase do ciclo não recebe direção forçada: com DUM/menopausa registrados na análise, a leitura cita dia/fase ou menopausa; sem contexto, diz que depende da fase.
- Razões calculadas da mesma coleta: **triglicerídeos/HDL, neutrófilo (segmentados)/linfócito e TGO/TGP**. Só aparecem quando os dois marcadores estão lançados, mostram os valores de origem, divisão por zero não gera razão e a meta fica "a definir por você, com fonte" — nenhuma meta inventada.

## Onde aparece

- Ficha do marcador: selo e campo "Direção do quartil (sugestão)" + leitura direcional no "Testar um valor".
- Nova Análise: barrinha do lançamento com leitura direcional (com a fase do ciclo quando informada), lista de lançados e conferência item a item com as razões calculadas.
- Relatório: leitura direcional em cada marcador, seção "Razões calculadas da mesma coleta" e as duas coisas também no texto editável gerado.

## Direções aplicadas, para ela revisar

### Hemograma — série vermelha

- CHCM: meio da faixa
- HCM (hemoglobina corpuscular média): meio da faixa
- Hematócrito: meio da faixa
- Hemoglobina: meio da faixa
- Hemácias: meio da faixa
- RDW: inferior (indesejável)
- VCM (volume corpuscular médio): meio da faixa

### Hemograma — série branca

- Bastões: inferior (indesejável)
- Basófilos: inferior (indesejável)
- Blastos: não usar (qualitativo)
- Eosinófilos: meio da faixa
- Leucócitos: meio da faixa
- Linfócitos: meio da faixa
- Metamielócitos: não usar (qualitativo)
- Mielócitos: não usar (qualitativo)
- Monócitos: meio da faixa
- Segmentados: meio da faixa

### Plaquetas e coagulação

- Atividade da protrombina: meio da faixa
- INR: meio da faixa
- Padrão do dia (TAP): meio da faixa
- Plaquetas: meio da faixa
- PTT (tempo de tromboplastina): meio da faixa
- TAP (tempo de protrombina): meio da faixa

### Cardiovascular / lipídios

- Colesterol LDL: inferior (indesejável)
- Colesterol não-HDL: inferior (indesejável)
- Colesterol total: inferior (indesejável)
- Colesterol VLDL: inferior (indesejável)
- HDL-colesterol: superior (desejável)
- Homocisteína: inferior (indesejável)
- Triglicerídeos: inferior (indesejável)

### Perfil metabólico / glicêmico

- Glicose: meio da faixa
- Glicose estimada média: inferior (indesejável)
- Hemoglobina glicada (A1c): inferior (indesejável)
- Insulina basal: inferior (indesejável)
- Peptídeo C: meio da faixa
- Ácido úrico: inferior (indesejável)

### Hepático

- Bilirrubina direta: inferior (indesejável)
- Bilirrubina indireta: inferior (indesejável)
- Bilirrubina total: inferior (indesejável)
- Fosfatase alcalina: meio da faixa
- Gama GT: inferior (indesejável)
- TGO (AST): inferior (indesejável)
- TGP (ALT): inferior (indesejável)

### Proteínas

- Albumina: superior (desejável)
- Globulinas: meio da faixa
- Proteínas totais: meio da faixa
- Relação A/G: meio da faixa

### Renal

- Creatinina: meio da faixa
- Ureia (soro): meio da faixa

### Eletrólitos e minerais

- Cloretos (soro): meio da faixa
- Cálcio (soro): meio da faixa
- Magnésio: superior (desejável)
- Potássio (sangue): meio da faixa
- Sódio: meio da faixa
- Zinco: superior (desejável)

### Ferro / anemia

- Ferritina sérica: meio da faixa
- Ferro sérico: meio da faixa

### Vitaminas

- Vitamina B12: superior (desejável)
- Vitamina C: superior (desejável)
- Vitamina D3 25-hidroxi: superior (desejável)
- Ácido fólico: superior (desejável)

### Tireoide

- Anti-TPO (tireoperoxidase): inferior (indesejável)
- Anticorpo antitireoglobulina: inferior (indesejável)
- T3 total: meio da faixa
- T4 livre: meio da faixa
- TRAb (anticorpo antirreceptor de TSH): inferior (indesejável)
- TSH ultrassensível: meio da faixa

### Hormônios

- Androstenediona: depende da fase/contexto
- Cortisol basal: meio da faixa
- DHEA-S (sulfato de dehidroepiandrosterona): depende da fase/contexto
- Di-hidrotestosterona (DHT): depende da fase/contexto
- Estradiol: depende da fase/contexto
- Estrona: depende da fase/contexto
- FSH (hormônio folículo-estimulante): depende da fase/contexto
- LH (hormônio luteinizante): depende da fase/contexto
- Progesterona: depende da fase/contexto
- Prolactina: inferior (indesejável)
- SHBG: meio da faixa
- Testosterona: depende da fase/contexto

### Intestino / fungos / imunidade

- Anticorpos IgA anti-Helicobacter pylori: inferior (indesejável)
- Anticorpos IgM anti-Candida albicans: não usar (qualitativo)
- Calprotectina fecal: inferior (indesejável)
- Candida albicans IgA, anticorpos anti: inferior (indesejável)
- Candida albicans IgG, anticorpos anti: inferior (indesejável)
- Enolase neuronal específica: inferior (indesejável)
- Fator de necrose tumoral (TNF): inferior (indesejável)
- Helicobacter pylori IgG: inferior (indesejável)
- IgE total: inferior (indesejável)
- Indican, pesquisa: não usar (qualitativo)
- Pesquisa de fungos: não usar (qualitativo)
- Sangue oculto, pesquisa: não usar (qualitativo)
- Título IgM anti-Candida albicans: não usar (qualitativo)

Totais: meio 36 · inferior 31 · superior 8 · depende do contexto 9 · não usar 8 = 92 marcadores.

## Pendências honestas

- Revisão dela das 92 direções (trocar qualquer uma é editar o dado e rodar o script, ou pedir no chat).
- Metas das razões: só entram por decisão dela com fonte.
- Faixas funcionais continuam pendentes (91 de 92); quartil direcional não substitui faixa.
- Razões futuras (ApoB/ApoA1, T3 livre/T3 reverso, cobre/zinco, DHEA/cortisol) exigem marcadores novos no banco de análise.
