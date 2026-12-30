# Fórmulas do Murilo — completar modelo + polivitamínico/Lipodetox (30/12/2026)

A proprietária aprovou a seção 7 da proposta dos sete documentos:
o caderno "Sugestões de Fórmulas — Modulação Intestinal" (Murilo
Pereira / BioPhormula, 10 páginas) completa o modelo "Modulação
Intestinal Murilo Pereira" e gera os modelos de polivitamínico por
público e Lipodetox. Síntese própria: nenhuma fórmula/dose foi
copiada como prescrição; cada item nasce com dose a conferir, sem
prescrição automática. Descrição e indicação dos comerciais entram
como **declaradas pelo autor/fornecedor, não evidência do sistema**
(material de farmácia de manipulação associada, com alegações
comerciais). Importação reproduzível e idempotente em
`scripts/importar-murilo-formulas.py`.

## Fichas novas marcadas (13)

Biblioteca: 357 → 370 apresentações (oral 233 → 246). Todas nascem
`incompleta`, com selos de ficha incompleta e conferência pendente,
evidência em branco e dose a conferir:

EpiCor, Biointestil, Microbiomex, IBS Care, Ganoderma lucidum,
Pool de BIO-MAMPs, BioSil, Siliciumax, Pectina, Goma guar,
Espinheira-santa, Betaína HCl e Genisteína.

- Biointestil e Microbiomex, comerciais sem ficha do modelo,
  ganharam a descrição/indicação declarada no caderno (SIBO com
  ômega 3 e coadjuvante na fibromialgia; extrato de Citrus
  sinensis, prebiótico flavobiótico/precursor de butirato).
- Wellmune, Exsynutriment e Nutricolin já tinham ficha completa:
  foram ligados sem duplicar. BioSil entrou como ficha própria
  marcada, relacionada a Nutricolin/Exsynutriment/silício orgânico,
  sem fundir (o Nutricolin já citava BioSil como análogo).
- Intense, Stomazinc, alho, pool de enzimas, tintura/fórmula
  digestivas, FOS, glicina oral e Streptococcus faecium seguem sem
  ficha, marcados no modelo. Intense e Stomazinc não aparecem no
  caderno conferido.

## Modelo intestinal completado

- Comerciais ligados às fichas novas (Biointestil, Microbiomex,
  IBS Care, Ganoderma, betaína HCl) e acréscimos do caderno nos
  blocos: vitamina B12 (declarada com inibidor de bomba de
  prótons), EpiCor/Wellmune, Siliciumax + glicina, silícios
  comerciais, pool de cepas, fibras prebióticas juntas (inulina,
  pectina, goma acácia/Fibregum B, goma guar) e bloco 5 de
  coadjuvantes declarados (Pool de BIO-MAMPs em autoimunes; NAC da
  combinação declarada para fibromialgia).
- **Alternativas "OU" como escolha editável por bloco**: item de Meu
  Protocolo ganhou o campo opcional `alternativa` (jsonb existente,
  sem SQL novo), preservado ao salvar e mostrado como selo no
  formulário e no detalhe ("escolha uma e apague as outras").
  Cinco grupos: SIBO (Biointestil + ômega 3 OU berberina), digestão
  (espinheira-santa OU tintura), beta-glucanas (EpiCor OU Wellmune),
  silício comercial (BioSil OU Exsynutriment OU Nutricolin) e
  recomposição (pool de cepas OU IBS Care).
- **Intest Booster conferido sem presumir**: o produto não aparece
  no caderno de fórmulas, então as duas entradas duplicadas ficam
  com a divergência visível e a nota da conferência; nenhuma dose
  foi escolhida.
- **Sinergias declaradas com fonte** nas fichas: Biointestil +
  ômega 3 (SIBO) e + NAC/betaína (fibromialgia), fibras prebióticas
  juntas para butirato, Siliciumax + glutamina (reparo do epitélio)
  e Lipodetox na ficha do Morosil — sempre rotuladas como declaradas
  pelo autor/fornecedor, não evidência do sistema; o espelhamento
  existente mostra a relação do outro lado.

## Modelos novos em Meus Protocolos

Seis cartões de modelo editável (`lib/modelos-murilo-formulas.ts`),
no molde do Murilo/Gabriel — criar cópia editável na conta dela,
itens ligados às fichas, sem ficha marcados, dose a conferir:

- **Polivitamínico Adulto / Idoso / Criança / Gestante — modelo
  Murilo**: composição por público em blocos Minerais/Vitaminas.
  Idoso inclui ferro e vitaminas C/E; criança não tem cromo nem
  vanádio e traz alerta de conferir cada item por idade/peso
  (alguns valores do caderno se aproximam dos de adulto); gestante
  não tem vanádio nem ferro neste modelo e traz conferência
  obrigatória da vitamina A e do pré-natal. Manganês quelado fica
  sem ficha oral, marcado; formas declaradas (selênio/cobre/cromo
  quelados, B9, vitamina A acetato) ficam anotadas para conferência
  na ficha ligada.
- **Polivitamínico Vitamix — modelo Murilo**: mix de vitaminas
  padronizado do caderno, só vitaminas.
- **Lipodetox — modelo Murilo**: Morosil, Cacti-Nea (ficha Cactin) e
  Altilix ligados, indicação declarada do autor/fornecedor, dose a
  conferir; bloco opcional de lipólise declarado (curcumina,
  resveratrol, EGCG/chá verde, genisteína, piperina), apagável na
  cópia.

## Testes

`scripts/testar-murilo-formulas.mjs` (fichas novas marcadas e sem
dose copiada, não duplicação de Wellmune/Exsynutriment/Nutricolin,
sinergias declaradas com fonte, seis modelos válidos/ligados/sem
dose/sem prescrição automática, diferenças por público, Lipodetox
ligado, cópia independente) e `scripts/testar-murilo-intestinal.mjs`
atualizado (cinco blocos, comerciais ligados, cinco grupos OU,
Intest Booster conferido e aberto, alternativa sobrevivendo ao
salvar). Suíte existente, `tsc` e build.

Pendências dela: criar as cópias e conferir doses item a item,
escolher as alternativas OU em cada bloco, resolver o Intest
Booster, revisar as 13 fichas novas e as indicações declaradas, e
só depois, se quiser, virar protocolo oficial. Local, sem
push/deploy nesta etapa. Limpeza da Amanda, Simone e Cícero não
foram tocados.
