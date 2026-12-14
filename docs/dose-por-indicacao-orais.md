# Dose por Indicação nos orais — registro e origens

Data: 14/12/2026. Lucimar aprovou Dose por Indicação nos orais,
começando pelo NAC, após a auditoria de variantes por dosagem
(`docs/auditoria-variantes-dosagem.md`). Uma substância, uma ficha;
a dose muda conforme o uso, no mesmo bloco verde dos injetáveis
(pílula verde, frequência, via), com legenda pequena e a origem de
cada item no card.

Regra aplicada: cada item vem **somente** da ficha atual do ativo ou
dos protocolos dela (título citado na origem). Nenhuma indicação
clínica nova foi inventada. Divergência entre fontes sem resolução
entra com selo **Conferência pendente** (`revisao: true`), sem
escolher pela proprietária. Ela ainda enviará muitas fichas
incompletas — nada aqui é definitivo.

Fonte versionada: `data/fontes/dose-por-indicacao-orais.json`.
Script idempotente: `scripts/importar-dose-por-indicacao-orais.py`.

## Itens importados (12 fichas, 35 itens)

### N-AcetilCisteína (`n-acetilcisteina`, dose típica exibida: 300mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Suporte antioxidante combinado (fórmulas capilares) | 100 mg | 1 dose ao dia | Ficha do ativo (Observações) e protocolos Queda Capilar na Gestação e Resistência e Espessura Capilar | — |
| Suporte à barreira intestinal | 200 mg | 1 sachê em jejum | Protocolo Permeabilidade Intestinal | — |
| Detox para pele e acne, esteatose hepática e controle da inflamação e energia | 200 mg | 1 dose ao dia (pela manhã nos protocolos de detox/esteatose) | Protocolos Detox para Pele e Acne, Morosil - Esteatose Hepática e Controle Inflamação e Energia | — |
| Suporte à detoxificação hepática, esteatose e recuperação pós-viral | 300 mg | 1 dose ao dia (pela manhã no Detox Hepático e no Pós-Viral) | Protocolos Detox Hepático, Esteatose Hepática e Pós-Viral | — |
| Ação mucolítica (doses orais usuais da ficha) | 600–1200 mg/dia | — | Ficha do ativo (Observações e Benefícios) | — |

### Cúrcuma (`curcuma`, dose típica exibida: 100mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Redução do processo inflamatório no sobrepeso | 100 mg | 1 dose pela manhã | Protocolo Redução do Processo Inflamatório | — |
| Detoxificação e redução da inflamação na celulite (dose das fórmulas) | 200 mg | 1 dose pela manhã | Protocolo Detox e Redução da Inflamação e ficha do ativo (Observações) | — |

### Camellia sinensis (`camellia-sinensis`, dose típica exibida: 200mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Modulação lipolítica (emagrecimento/sobrepeso) | 200 mg | 1 dose pela manhã | Protocolo Modulação Lipolítica | — |
| Detox de metabólitos de estrogênio / edema e redução do processo inflamatório | 300 mg | 1 dose pela manhã | Protocolos Detox Metabólitos de Estrogênio e Redução do Processo Inflamatório | — |
| Alopecia androgênica (fórmula combinada) | 400 mg | 1 sachê por dia, antes de dormir | Protocolo Alopecia Androgênica | — |

### Cistina (`cistina`, dose típica exibida: 25mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Fortalecimento e prevenção da queda capilar (inclusive gestação/lactação) | 20 mg | 1 dose ao dia | Protocolos Fortalecimento e Prevenção da Queda, Queda Capilar na Gestação e Queda Capilar Gestação/Lactação | — |
| Antiqueda, resistência e espessura dos fios e fortalecimento de unhas | 25 mg | 1 dose ao dia (2x ao dia no Antiqueda Cápsulas) | Protocolos Antiqueda Cápsulas, Resistência e Espessura Capilar e Fortalecimento de Unhas | — |
| Antiqueda — dose de ataque | 100 mg | 1x ao dia, longe das refeições | Protocolo Antiqueda Dose de Ataque | — |

### Fosfatidilserina (`fosfatidilserina`, dose típica exibida: 200mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Modulação da ansiedade (esportista) e suporte cognitivo no pós-climatério | 100 mg | Manhã e final do dia (ansiedade esportista); 1 dose ao dia (pós-climatério) | Protocolos Modulação Ansiedade Esportista e Pós-Climatério Cognitivo | — |
| Modulação do cortisol (estresse) e suporte cognitivo e à memória | 200 mg | 1 dose pela manhã | Protocolos Estresse e Cortisol Alto e Performance Cognitiva e Memória | — |
| Redução de cortisol / testosterona | 300 mg | 1 dose pela manhã | Protocolo Redução de Cortisol / Testosterona | — |

### Zinco quelado (`zinco-quelado`, dose típica exibida: 15mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Fortalecimento capilar, resistência dos fios e pré-treino (fórmulas combinadas) | 10 mg | 1 dose ao dia (antes do treino no pré-treino) | Protocolos Fortalecimento e Prevenção da Queda, Resistência dos Fios e Pré-Treino Musculação | — |
| Reposição e suporte imune, capilar, ósseo e tireoidiano (dose típica da ficha) | 15 mg | 1 dose ao dia | Ficha do ativo (dose típica) e protocolos de reposição, imunidade, antiqueda (dose de ataque), climatério e hipotireoidismo | — |
| Dose da fórmula: queda capilar, acne, fertilidade masculina e testosterona | 20 mg | 1 dose ao dia | Ficha do ativo (Observações) e protocolos de alopecia, antiqueda, acne, fertilidade e testosterona | — |

### L-Teanina (`l-teanina`, dose típica exibida: 300mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Redução da ansiedade (shot) e suporte na síndrome do intestino irritável | 100 mg | 1 dose ao dia | Protocolos Redução da Ansiedade Shot e Síndrome do Intestino Irritável | — |
| Ansiedade leve e indução/manutenção do sono | 200 mg | 1 dose ao final da tarde (ansiedade) ou 30 minutos antes de dormir (sono) | Protocolos Ansiedade Leve e Insônia e Sono Não Reparador | — |
| Controle da compulsão alimentar na TPM | 300 mg | 1 dose ao dia pela manhã | Protocolos TPM / Compulsão Alimentar e TPM Vitex | — |

### L-Carnitina (`l-carnitina`, dose típica exibida: 500mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Suporte à fertilidade e qualidade espermática (fórmula) | 500 mg | 1 dose ao dia por 90 dias | Protocolo Fertilidade Masculina | — |
| Fertilidade masculina (faixa usual da ficha) | 1–2 g/dia | — | Ficha do ativo (Observações) | — |

### Imunel (`imunel`, dose típica exibida: 300mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Prevenção de gripes e resfriados em crianças (primeira infância) | 72 mg | Conforme protocolo (cápsula aberta na papinha ou leite materno) | Protocolo Imunidade Primeira Infância e ficha do ativo (Observações) | — |
| Modulação/fortalecimento da imunidade em adultos (esportiva, fase adulta e intestinal) | 200 mg | 1 dose ao dia | Protocolos Imunidade Esportiva, Imunidade Fase Adulta e Imunidade Intestinal | sim |
| Dose usual de adultos conforme fornecedor (ficha) | 300–500 mg/dia | — | Ficha do ativo (Observações) | sim |

### Rutina (`rutina`, dose típica exibida: 200mg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Ação anticelulítica com bioflavonoides | 50 mg | 1 dose pela manhã | Protocolo Anticelulítico I | — |
| Anticelulítico, circulação e edema na TPM | 100 mg | 1 dose pela manhã | Protocolos Anticelulítico Definição, Celulite/Circulação II e Circulação / Edema TPM | — |
| Suporte venotônico e capilar (faixa usual da ficha) | 100–500 mg/dia | — | Ficha do ativo (Observações) | — |

### Bifidobacterium lactis (`bifidobacterium-lactis`, dose típica exibida: 2 bilhões UFC)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| Fotoenvelhecimento, cicatrização e manutenção da saúde intestinal | 1 bilhão UFC (1 BLH) | 1 dose ao dia | Protocolos Prevenção do Fotoenvelhecimento, Probiótico Cicatricial, Reposição para Saúde Intestinal e Saúde Intestinal | — |
| Disbiose intestinal, cistite e probiótico gestacional | 2 bilhões UFC | 1 dose ao dia | Protocolos Disbiose Intestinal, Probiótico Cistite Fase Ativa/Latente e Probiótico Gestacional | — |
| Anti-inflamação e cândida (fase ativa e latente) | 4 bilhões UFC | 1 sachê antes de dormir | Protocolos Probiótico Anti-Inflamação e Probiótico Cândida Fase Ativa/Latente | — |

### Picolinato de cromo (`picolinato-de-cromo`, dose típica exibida: 200mcg)

| Indicação | Dose | Frequência | Origem | Revisão |
|---|---|---|---|---|
| SOP — resistência insulínica | 25 mcg | 1 dose ao dia | Protocolo SOP - Resistência Insulínica | sim |
| Compulsão alimentar/por doces, controle de apetite, resistência insulínica e SOP (metabolismo de glicose) | 200 mcg | 1 dose ao dia (antes do almoço e jantar no protocolo de resistência insulínica) | Protocolos de compulsão/apetite, Resistência Insulínica e SOP - Metabolismo de Glicose; ficha do ativo (posologia usual 200 mcg/dia) | sim |

## Pendências de revisão dela

- **Picolinato de cromo 25 × 200 mcg:** as duas doses estão na ficha
  com selo de conferência pendente, sem escolha nossa. Fora do bloco,
  os protocolos dela também usam 50 mcg e 100 mcg, e um protocolo
  (Moduladores de Insulina) traz "250mg" — provável erro de unidade
  na fonte, para ela conferir; não entrou no bloco.
- **Imunel 200 mg (protocolos) × 300–500 mg/dia (ficha/fornecedor):**
  os dois itens estão na ficha com selo de conferência pendente.
- **L-Carnitina 300 mg:** aparecia numa fonte antiga sem uso
  associado; ficou fora do bloco, aguardando ficha dela. Entraram
  500 mg (protocolo de fertilidade) e a faixa 1–2 g/dia da ficha.
- **Camellia sinensis 400 mg** (protocolo Alopecia Androgênica) está
  acima da faixa típica da ficha (200 mg/dia); o card registra o
  alerta de hepatotoxicidade que a própria ficha traz.
- **Rutina 200 mg** (dose típica exibida) não tem protocolo associado;
  o bloco mostra 50 mg, 100 mg e a faixa usual 100–500 mg/dia da ficha.
- Nenhuma das 12 ficou sem bloco: todas tinham dose+uso sustentados
  por ficha ou protocolo dela. Quando ela enviar as fichas
  incompletas restantes, novas doses por indicação entram pelo mesmo
  caminho (fonte versionada + script), sem fechar nada como definitivo.

## Testes

- Script rodado 2× sem duplicar (idempotente); só os 12 registros
  orais mudaram na base (292 apresentações: Oral 233 · Injetáveis 56 ·
  Tópico 3, contagens inalteradas).
- Fichas com bloco Dose por Indicação: 68 (56 injetáveis + 12 orais),
  137 itens no total (102 injetáveis + 35 orais).
- Build de produção e rotas protegidas: ver relatório da etapa.
