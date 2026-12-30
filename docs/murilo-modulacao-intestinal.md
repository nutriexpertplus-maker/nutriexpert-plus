# Modulação Intestinal Murilo Pereira — Meu Protocolo modelo (30/12/2026)

A proprietária aprovou o protocolo de modulação intestinal do
Murilo Pereira como **Meu Protocolo modelo editável** (não oficial),
com o nome exato definido por ela: **"Modulação Intestinal Murilo
Pereira"**. Proposta em
`~/workspace/proactivity/nutriexpert-murilo-intestinal/proposta.md`.

## Como ficou

- Na aba **Meus Protocolos**, um cartão do modelo com o botão
  **"Criar minha cópia editável"**: a cópia nasce na conta dela
  (Supabase, RLS), editável item a item, sem mexer no modelo.
  Se a cópia já existe, o cartão vira "Abrir minha cópia editável".
- **Quatro blocos** (leitura nossa da ordem do documento, para ela
  validar): 1 reduzir carga microbiana; 2 digestão e proteção
  gástrica; 3 reparar barreira e nutrir mucosa; 4 repovoar e
  alimentar a microbiota. Ciclo em torno de 12 semanas, a confirmar.
- Ativos com ficha na biblioteca entram **ligados** (`ativo_id`):
  berberina, óleo de orégano, cranberry, glutamina, silício
  orgânico, magnésio, arginina, vitaminas A e D3, zinco quelado,
  ômega 3, psyllium, inulina e Fibregum B.
- Comerciais/sem ficha ficam **marcados** ("sem ficha na
  biblioteca"): Biointestil, Microbiomex, Intense, Intest Booster,
  IBS Care, Stomazinc (relação com zinco carnosina a confirmar, sem
  fundir), alho, betaína HCl, pool de enzimas, tintura e fórmula
  digestivas, Ganoderma e FOS.
- **Intest Booster duplicado**: as duas entradas do documento ficam,
  com "DIVERGÊNCIA PARA VOCÊ RESOLVER" visível nas duas — ela
  confirma qual dose vale e apaga a outra. Nada foi escolhido por ela.
- **Doses não foram copiadas**: cada item nasce com dose vazia
  ("Dose a conferir") para a conferência e adaptação dela.
- Item de Meu Protocolo ganhou campos opcionais `bloco` e
  `observacao` no jsonb existente (sem SQL novo); detalhe agrupa por
  bloco e o formulário mostra bloco, selo sem ficha e observação.

## Sugestão no relatório

Na seção de suplementação do relatório limpo, uma linha curta —
"Avaliar protocolo de modulação intestinal (modelo Murilo, adaptado
por você) — sugestão para sua avaliação, sem prescrição
automática." — só quando há marcador intestinal alterado (grupo
intestino/fungos) ou queixa intestinal (queixas, hábitos/intestino,
funcionamento ou detalhe do intestino na anamnese). Sem dose, sem
prescrição automática; sem marcador/queixa, não aparece.

## Cuidados registrados

Contraindicações do modelo são cuidado nosso para revisão dela
(gestação/amamentação/anticoagulantes nos antimicrobianos e
berberina; betaína HCl × úlcera/gastrite/IBP; fibras com água e
distância de medicamentos; probióticos em imunossupressão; vitamina
A em dose alta na gestação) — não texto do documento.

## Testes

`scripts/testar-murilo-intestinal.mjs`: nome exato, quatro blocos,
todo `ativo_id` existe na biblioteca, comerciais marcados,
duplicado com divergência visível, nenhuma dose copiada, cópia
independente, bloco/observação sobrevivem ao salvar e sugestão do
relatório com/sem gatilho, sem dose. Suíte existente, `tsc` e build.

Pendências dela: criar a cópia e conferir doses item a item,
resolver o Intest Booster, validar os blocos como fases, decidir
fichas novas para os comerciais e só depois, se quiser, virar
protocolo oficial. Local, sem push/deploy nesta etapa.

## Atualização 30/12/2026 — caderno de fórmulas

Com o caderno "Sugestões de Fórmulas" do mesmo autor, aprovado por
ela, o modelo foi completado: comerciais ligados às fichas novas
marcadas com indicação declarada pelo autor/fornecedor, alternativas
"OU" como escolha editável por bloco, bloco 5 de coadjuvantes
declarados e sinergias declaradas com fonte. O Intest Booster foi
conferido no caderno, não aparece lá e a divergência segue aberta,
sem dose presumida. Detalhe, polivitamínicos por público e Lipodetox
em `docs/murilo-formulas-polivitaminico-lipodetox.md`.
