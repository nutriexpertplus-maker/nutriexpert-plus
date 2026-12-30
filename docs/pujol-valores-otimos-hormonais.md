# Pujol — Valores Ótimos + Exames Hormonais (30/12/2026)

A proprietária aprovou o lote Pujol após os lotes Gabriel de
Carvalho: os dois documentos (Valores Ótimos de Exames
Laboratoriais, 3 páginas; Exames Hormonais, 4 páginas) entram como
**terceira fonte integrativa provisória**, em síntese própria, com
página citada. Material licenciado com marca d'água nominal:
nenhuma identificação do arquivo foi reproduzida no sistema nem
compartilhada. Extração item a item em
`data/fontes-marcadores/pujol-valores-otimos-hormonais.json`.

Regra aplicada (a dela): governa rotulada
("integrativa provisória, aguardando sua revisão") onde é a
melhor/única utilizável; onde coincide, vira confirmação; onde
diverge, candidata com divergência visível na ficha técnica, sem
trocar governante em silêncio. **Vitamina D 50–70 decidida
intacta** (a fonte traz 40–65, registrada como divergência).
Unidade ambígua, corte dependente de método/kit e limite por
estrato de risco **não governam**. Do documento hormonal entrou só
o acréscimo hormonal; as repetições dos perfis viraram
divergência/confirmação interna visível, sem duplicar item.

## Cobertura

70 itens: 61 do documento de valores ótimos + 9 hormonais.
8 identidades novas lançáveis, 19 marcadores passando a governar
pela Pujol, 3 confirmações exatas, 17 divergências internas
registradas, 4 itens do 2º documento registrados como não
importados (fora do acréscimo hormonal aprovado). Banco:
**949 identidades, 90 provisórias governando + 1 decidida**.

## O que passou a governar (19)

Sem faixa governante antes, unidade clara: ferro sérico
50–100 µg/dL; insulina <10 mU/L (as candidatas Ryuza/Gabriel
<6/máx. 11 seguem visíveis); ácido metilmalônico
0,08–0,56 µmol/L (a candidata do Gabriel tinha unidade
implausível); proteína ligadora de retinol 2,1–6,4 mg/dL;
vitamina E >16,2 µmol/L; e as identidades novas folato
eritrocitário >226 nmol/L, holotranscobalamina 23–100 pmol/L,
saturação de transferrina 20–45%, capacidade total de ligação do
ferro (TIBC) 250–390 µg/dL e zinco eritrocitário >600 µg/dL —
saturação, TIBC e holotranscobalamina ganharam a candidata do
Gabriel na mesma ficha como segunda fonte divergente.

Hormonais por contexto (9): estradiol, FSH e LH por sexo e
**fase do ciclo/menopausa**; testosterona livre por idade
(homens) e fase/menopausa (mulheres); SHBG e DHT por
sexo/idade/menopausa; DHEA-S por sexo e idade; prolactina por
sexo; cortisol salivar em curva por horário de coleta.

## Faixas por fase ligadas ao DUM/menopausa

Novo campo `variantes_contexto` na candidata/governante (sexo,
fases do ciclo, menopausa, idade, horário). A resolução
(`faixaGovernantePara`/`faixaAnalisePara`/`lerValor`/
`lerResultado`) recebe o contexto da análise — situação e fase
vindas do passo obrigatório DUM/menopausa, idade do cadastro — e
**só governa com o contexto conhecido**: sem fase, sem idade ou
sem horário, devolve nulo e a leitura cai para a referência
normal/laudo, sem inventar faixa. A fonte não traz faixa para a
fase menstrual (estradiol/FSH/LH/testosterona livre): nessa
coleta a provisória não julga, e o texto do ciclo avisa isso.
SHBG/DHT "pré-menopausa" resolve quando a análise registra DUM
(mulher ciclando). A variante de testosterona livre
pós-menopausa **com** reposição fica só no texto: o sistema não
registra reposição, então não governa leitura automática.

## Cortisol salivar em curva

Tetos por horário: 7–9h <0,736; 16–17h <0,252; 23–24h
<0,274 mcg/dL, com a regra de queda da fonte (tarde no máximo
1/3 da manhã; noite levemente abaixo da tarde) registrada como
nota de interpretação. Só governa com o horário de coleta
conhecido. Tensão visível: o teto da noite (0,274) é maior que o
da tarde (0,252), contra a própria regra de queda — registrado
sem correção silenciosa. As candidatas do Gabriel (nmol/L,
outros horários) continuam na ficha.

## Confirmações e divergências

Confirmam exatamente a governante (confirmação de fonte
independente, sem trocar nada): folato sérico 10–17 ng/mL,
vitamina C >1,0 mg/dL e hemoglobina glicada <5,4%. Quase
confirmam (divergem num limite): CHCM, magnésio sérico (piso),
zinco sérico (teto) e creatinina (teto). Todo o resto diverge em
algum grau e fica como candidata com a divergência na ficha
técnica — hemograma sem separar por sexo, ferritina 40–100,
B12 >350, homocisteína em dois degraus (bom <12, ótimo <7),
TSH 1,5–2,5, glicose 75–85, LDL <130, triglicerídeos <150,
ureia 17–43 etc. Nenhuma governante anterior foi trocada.

Divergências **internas** da fonte (17, visíveis na técnica):
ferritina por sexo no doc. hormonal × faixa única; glicose
<100 × 75–85; LDL <100/estratos × <130; HDL mulheres grafado
<50; não-HDL e PCR ultrassensível com estratos diferentes (e
unidades mg/L × mg/dL misturadas); cálcio iônico 1,05–1,30 ×
1,16–1,32; TSH teto 3,0 × 2,5; T3 livre >3,2 pg/mL ×
>0,28 ng/dL; T3 reverso <25 × <0,15 ng/dL (escalas muito
diferentes); anti-TPO <9,0 × <5,61 e anti-tireoglobulina
<4,0 × <4,11; fosfatase 70–100 × 20–120; ácido úrico
3,0–5,5 × degraus bom/ótimo; homocisteína sem o degrau ótimo;
zinco sem teto; insulina com unidade grafada mU/mL × mU/L.

## Não governa (ambíguo/método/risco)

PCR ultrassensível (unidades misturadas + estratos), PCR
convencional (sem identidade separada; candidata aguardando
decisão), anti-TPO/anti-tireoglobulina (corte de kit; vale
"negativo, abaixo do corte do laboratório"), colesterol
não-HDL (estrato de risco não registrado), HOMA-IR 1/2 e
HOMA-beta (identidade junta IR+beta; governante do Gabriel
continua), ApoA1/ApoB (identidade combinada), magnésio
urinário 24h (>80 "mg/dL"), magnésio eritrocitário (>40
"mg/L") e ácido ascórbico nos linfócitos (>15 "mg/dL") —
identidades novas lançáveis com pendência de conferir
unidade/método do laudo. T3 livre/reverso do documento 1 também
não governam (unidade ambígua/implausível); a governante do
Gabriel continua.

## Notas clínicas e Solicitar Exames

Notas curtas em síntese própria na interpretação: SHBG alto
reduz testosterona livre disponível (contraceptivo/TRH elevam
SHBG); relação LH/FSH >2 associada à SOP na fonte; T3 livre
preferencialmente ~3× o T4 livre; queda do cortisol salivar ao
longo do dia; homocisteína em dois degraus; magnésio como
leitura conjunta sérico + excreção urinária. Razões LH/FSH e
T3 livre/T4 livre registradas sem governar. Dois painéis novos
editáveis no Solicitar Exames: "Painel Hormonal Feminino — por
Fase do Ciclo" e "Painel Hormonal Masculino — por Idade", com
fase/horário de coleta anotados nos exames.

Não importados do 2º documento (registrados na fonte): VLDL,
razões TG/HDL e ApoA1/ApoB da repetição lipídica e curva de
tolerância à lactose — fora do acréscimo hormonal aprovado.
Limpeza de 3 dias, Simone, Cícero e micronutrientes não fazem
parte deste lote.

## Testes

`scripts/testar-pujol.mjs` (34 conferências: cobertura,
confirmação/divergência sem troca silenciosa, Vitamina D
intacta, resolução por fase/menopausa/idade/horário, fase
menstrual sem faixa, curva salivar, ambíguos sem governar,
painéis, nenhuma identificação do arquivo reproduzida).
Contagens atualizadas nos testes do banco e do lote 1 Gabriel
(949 identidades, 90 provisórias); duas asserções antigas
ajustadas porque insulina e DHEA-S/cortisol salivar passaram a
governar pela Pujol — as candidatas do Gabriel seguem
verificadas como não governantes. Commit local, sem push;
publicação e teste da proprietária pendentes.
