# Etapa 9 — Protocolos de peptídeos importados

Registro de construção e testes. Commit local, sem push/deploy neste passo
(publicação pelo fluxo aprovado — ela pediu "Confira o word com o pdf,
veja se faltou algum e publique os protocolos de pepetídeos" em
15/12/2026; o push é feito fora deste passo).

## Fontes e conferência Word × PDF

- Word `Protocolos_-_Pept_deos.docx`: 1 tabela, **18 células/fichas**,
  nenhuma fundida, truncada ou duplicada. Uma ficha (SIBO e Disbiose
  Intestinal) traz o resíduo "Voltar para Biblioteca de Protocolos",
  descartado na transcrição.
- Resumo `RESUMO_-_Protocolos_Peptideos.pdf`: **18 cards** (3 por linha),
  com categoria temática, título, objetivo, duração e botão Prescrever —
  **sem composição** (nenhum ativo/dose no card, sem truncamento "+N").
- **Não faltou nenhum: 18/18**, títulos idênticos, sem sobras nem
  duplicados; categoria, objetivo e duração conferem card a card.
- Estrutura de cada ficha: selo "Peptídeo" + categoria temática, título,
  objetivo, **taxa de sucesso (18/18)**, "Ativos e Dosagens", duração
  total, benefícios esperados, avisos/monitoramento e contraindicações —
  nenhuma ficha magra. Categorias: Recuperação 6 · Outros 2 ·
  Cardiovascular 2 · Emagrecimento 2 · Gut Health 2 · Anti-aging 1 ·
  Nootrópicos 1 · GH / Secretagogos 1 · Imunidade 1.
- **Limitação da fonte (importante):** a seção "Ativos e Dosagens" lista
  só os **nomes** dos ativos — sem dose, via nem frequência por item, e
  o resumo também não traz composição. Portanto não há "itens
  visíveis + ocultos" para fechar como na Etapa 8: a composição são
  **38 itens nomeados**, todos sem dose/via/frequência na fonte. Nada
  foi inventado: cada item entra como "Não informada na ficha", com a
  pendência visível no protocolo e na aba, para ela completar/decidir
  depois. Doses citadas dentro de benefícios (ex.: titulação até
  15 mg/sem da Tirzepatida) não foram promovidas a dose do item.
- Fontes versionadas em `data/fontes-protocolos-peptideos/`
  (`protocolos-peptideos-word-provisorio.json` e
  `protocolos-peptideos-resumo-provisorio.json`); script reproduzível e
  idempotente `scripts/importar-protocolos-peptideos.py` (rodado 2× sem
  mudar o arquivo). Os 205 orais e os 23 injetáveis ficaram idênticos
  registro a registro; só entrou o bloco de meta da etapa.

## Casamento com as fichas dos ativos

- **38/38 itens ligados** à apresentação peptídeo existente: 34 pelo
  nome exato e 4 por apelido em inglês (Ipamorelin → Ipamorelina ×3;
  Thymosin Alpha-1 → Timosina alfa-1), com o nome original do protocolo
  exibido quando difere. Nenhum item sem ficha, nenhum blend/variante
  ambíguo nesta composição (BPC-157 ×9, TB-500 ×6, GHK-Cu ×4, LL-37 ×3,
  CJC-1295 sem DAC ×3, Ipamorelin ×3, MOTS-c ×2 e 8 ativos ×1).
- Cruzamento com as menções: as fichas dos peptídeos registravam
  **38 menções / 18 títulos** — exatamente os 38 itens da composição,
  par a par (título × ativo). Nenhuma menção sobra sem protocolo e
  nenhum título mencionado ficou fora do Word.

## O que entrou

- Aba **Peptídeos com 18 protocolos** (antes: estado honesto aguardando),
  busca por título/objetivo/ativo/taxa, filtro rotulado por categoria
  temática (o filtro de via fica só com "Todas as vias", pois a fonte
  não informa via por item), contador e cards com objetivo, ativos +
  "+N ativos", duração e taxa de sucesso como está na ficha. Painel de
  conferência pendente no topo da aba explicando a ausência de
  dose/via/frequência na fonte.
- Página completa de cada protocolo (`peptideo-<slug>`): objetivo, taxa
  de sucesso da ficha, modo de uso honesto (dose/via/frequência não
  constam), duração, composição com cada ativo clicável para a ficha
  dele e dose "Não informada na ficha", benefícios, monitoramento e
  contraindicações. **Prescrever segue desabilitado** com aviso honesto.
- Descrição da Biblioteca de Protocolos atualizada (205 orais, 23
  injetáveis e 18 de peptídeos importados e conferidos).

## Vai-e-volta ativo ↔ protocolo

- Na ficha da apresentação peptídeo, a aba Protocolos agora separa:
  **protocolos de peptídeos completos ligados** (clicáveis, com duração;
  a seta "← Voltar para [ativo]" retorna à mesma ficha, já na aba
  Protocolos), protocolos injetáveis que contêm a apresentação (quando
  houver) e protocolos orais da substância.
- As **38 menções viraram card completo ligado, sem duplicar**: a lista
  de "menções a conferir" das fichas de peptídeos fica vazia (nenhuma
  menção fora da composição oficial, nenhum título sem protocolo).
- Protocolos de peptídeos só casam pela apresentação exata, sem atribuir
  à via errada (mesma regra dos injetáveis). Exemplo conferido:
  BPC-157 ligado em 9 protocolos de peptídeos; NAC oral segue em 9
  protocolos orais.

## Pendências abertas (nada resolvido sem ela)

Visíveis na aba Peptídeos, na página de cada protocolo (bloco
"Conferência pendente — decidir depois") e neste registro:

1. **Dose, via e frequência dos 38 itens** não constam no Word nem no
   resumo — completar aguarda material/decisão dela.
2. **Categorias temáticas:** 2 de 18 em "Outros" (Cicatrização Avançada
   de Feridas e Sinusite Crônica e Biofilme) — manter ou reorganizar é
   decisão dela; a categoria entrou como veio da fonte.
3. Sem casamentos pendentes, sem doses em ampola e sem títulos
   mencionados sem protocolo nesta etapa.

## Testes

- Script rodado 2×: mesmo hash de `data/protocolos.json` (idempotente);
  registros orais e injetáveis idênticos aos de antes da importação.
- Contagens conferidas nos dados: protocolos **205 orais · 23 injetáveis
  · 18 peptídeos · 0 meus**; 38 itens, 38 links resolvendo para
  apresentação peptídeo existente, categorias Recuperação 6 · Outros 2 ·
  Cardiovascular 2 · Emagrecimento 2 · Gut Health 2 · Anti-aging 1 ·
  Nootrópicos 1 · GH / Secretagogos 1 · Imunidade 1; menções 38/38
  ligadas, 0 a conferir.
- `npx tsc --noEmit` limpo; build de produção aprovado; servidor local
  com login 200 e biblioteca de protocolos, página de protocolo de
  peptídeo e ficha de ativo redirecionando para o login sem sessão;
  nenhum segredo no diff.

## Roteiro curto de teste para ela (após publicar)

1. Biblioteca de Protocolos → aba **Peptídeos (18)**; buscar "GH" e
   filtrar pela categoria **Recuperação**.
2. Abrir **Stack Recuperação Total**: taxa de sucesso, composição com
   BPC-157, TB-500 e GHK-Cu clicáveis e dose "Não informada na ficha".
3. Clicar no **BPC-157** e, na ficha dele, aba Protocolos: os 9
   protocolos de peptídeos ligados; abrir um e voltar pela seta
   "← Voltar para ..." já na aba Protocolos.
4. Conferir Oral **205**, Injetáveis **23** e o **Sair**.
