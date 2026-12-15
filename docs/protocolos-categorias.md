# Categorias de protocolos — Oral, Injetáveis, Peptídeos, Meus Protocolos

Registro de construção e testes. Sem push/deploy até aprovação da proprietária
(publicação pelo fluxo aprovado).

## Esclarecimento da proprietária (15/12/2026)

Os 205 protocolos já publicados são de **suplementação oral**. A Biblioteca de
Protocolos passa a ter as categorias/abas:

1. **Suplementação Oral** — os 205 protocolos oficiais já importados.
2. **Injetáveis** — resumo em PDF recebido (`RESUMO_-_Protocolos_Injetaveis.pdf`,
   23 protocolos); fichas completas virão em Word para conferência com o resumo.
   **Nada importado ainda.**
3. **Peptídeos** — 18 títulos mencionados nas fichas dos peptídeos, sem documento
   de protocolos completos ainda.
4. **Meus Protocolos** — onde ficarão os protocolos criados pela proprietária;
   criação é etapa futura, nenhuma funcionalidade de criar foi inventada agora.

Inventário do resumo injetável:
`~/workspace/nutriexpert-versoes/inventario-protocolos-injetaveis-resumo.md`
e JSON provisório ao lado. Resumo: 23 protocolos, categorias Outros 16 ·
Recuperação 3 · Imunidade 2 · Anti-aging 1 · Estética 1; composição truncada
em 19 cards (69 itens visíveis + 31 ocultos = 100 implícitos); duração em
semanas nos 23. Os 23 títulos estão entre os 26 mencionados nas fichas
injetáveis; 3 títulos mencionados não têm card no resumo (Esteatose Hepática,
Reposição para Gestantes, Prevenção Cabelo Branco — 1 menção cada, títulos que
também existem como protocolos orais; conferir no Word).

## Modelo de dados

- `lib/protocolos.ts`: novo tipo `CategoriaProtocolo`
  (`"oral" | "injetavel" | "peptideo" | "meus"`) e campo
  `categoria_protocolo` em `Protocolo`, separado da `categoria` temática
  (ex.: "Queda Capilar") que já existia.
- Os 205 registros de `data/protocolos.json` **não foram alterados**: registro
  sem `categoria_protocolo` é oral por padrão na leitura. IDs, links e o
  vai-e-volta ativo ↔ protocolo ficam intactos.
- `ItemComposicao` ganhou `via?` e `frequencia?` opcionais, para os itens dos
  protocolos injetáveis/peptídeos (dose • via • frequência do resumo).
- `PROTOCOLOS_AGUARDANDO_FICHAS` guarda só as contagens conhecidas fora da
  base (injetáveis 23 do resumo, peptídeos 18 títulos mencionados) para o
  estado honesto das abas; nenhum protocolo é criado a partir disso.
- `protocolosDaCategoria(categoria)` e `categoriaProtocoloDoParam(param)`
  para a aba inicial via URL (`?categoria=injetaveis|peptideos|meus-protocolos`;
  oral é o padrão sem parâmetro).

## Interface

- `components/BibliotecaProtocolos.tsx`: abas Suplementação Oral (205) ·
  Injetáveis (23) · Peptídeos (18) · Meus Protocolos (0), com contador e
  ícones no verde do sistema. A aba ativa fica na URL (replaceState), então
  recarregar/compartilhar mantém a categoria.
- Aba Oral: busca, filtros rotulados por categoria temática e forma, contador
  e cards como antes, agora também com selo "Suplementação Oral" no card.
- Abas Injetáveis/Peptídeos: estado honesto "Aguardando as fichas completas",
  mostrando a contagem conhecida (23 do resumo / 18 títulos mencionados) e
  deixando claro que nada foi importado nem inventado, sem links falsos.
- Aba Meus Protocolos: estado vazio honesto explicando que é onde ficarão os
  protocolos criados por ela e que a criação entra em etapa futura.
- Página do protocolo: selo da categoria da biblioteca
  ("Suplementação Oral") junto da categoria temática e da forma; a seta de
  voltar sem origem retorna à aba da categoria do protocolo
  (`?categoria=oral`). Com origem em ficha de ativo, o vai-e-volta continua
  igual: "Voltar para [ativo]" já na aba Protocolos da ficha.
- Descrição da Biblioteca de Protocolos e texto do Dashboard rotulam os 205
  como protocolos orais.

## Quando o Word dos protocolos injetáveis chegar

1. Conferir cobertura contra os 23 do resumo (faltas, sobras, duplicados,
   ficha fundida/truncada — padrão dos Words anteriores).
2. Composição completa × truncamento do resumo (31 itens ocultos) e ×
   menções nas fichas (123 menções, 26 títulos).
3. Casar cada item com a ficha do ativo (variantes/blends: Trio Metilador,
   Pool de Minerais, Complexo B com B1, Blend de Aminoácidos, formas de
   B12/B9 etc.), sem fusão silenciosa; divergências como pendência aberta.
4. Importar com `categoria_protocolo: "injetavel"`, ligando as menções das
   fichas injetáveis às páginas dos protocolos (vai-e-volta também neles).
5. Decisão dela: categorização temática (16 de 23 em "Outros" no resumo).

O mesmo caminho vale para os protocolos de peptídeos quando o documento
chegar (18 títulos mencionados).

## Atualização — Etapa 8 (15/12/2026 noite)

O Word com as fichas completas dos protocolos injetáveis chegou, foi
conferido contra o resumo (**23/23**, composição de **100 itens** =
69 visíveis + 31 ocultos) e, com aprovação dela ("importa os 23
protocolos injetáveis e publica"), os 23 foram importados localmente
para a aba Injetáveis: busca, filtros por categoria temática e via,
cards com duração e taxa de sucesso da ficha, página completa com
composição ligada às fichas (87 itens ligados; 13 casamentos pendentes
sem link) e vai-e-volta a partir da ficha do ativo injetável, com as
menções que viraram protocolo completo sem duplicar e as restantes como
"menções a conferir". Pendências abertas registradas em
`docs/etapa-8-protocolos-injetaveis.md` (categorias temáticas com 16 em
"Outros", 38 doses em ampola sem concentração, 13 casamentos, 3 títulos
mencionados sem protocolo). Peptídeos seguem aguardando o documento
completo (18 títulos mencionados); Meus Protocolos segue vazio honesto.

## Atualização — Etapa 9 (15/12/2026 noite)

O Word com as fichas dos protocolos de peptídeos chegou junto do resumo
em PDF; conferência: **18/18 protocolos**, sem faltas, sobras ou
duplicados (categoria, objetivo e duração conferem card a card). Ela
pediu conferir e publicar. Os 18 foram importados localmente para a aba
Peptídeos: busca, filtro por categoria temática, cards com duração e
taxa de sucesso da ficha, página completa com composição clicável
(**38 itens, 38 ligados** à apresentação peptídeo — exatamente as 38
menções já registradas nas fichas, que viraram card completo sem
duplicar) e vai-e-volta a partir da ficha do peptídeo. Limitação da
fonte: a ficha lista os ativos **sem dose, via nem frequência** por
item (o resumo também não traz composição); nada foi inventado e a
pendência fica visível na aba e em cada protocolo, junto das categorias
temáticas com 2 em "Outros". Registro em
`docs/etapa-9-protocolos-peptideos.md`. Meus Protocolos segue vazio
honesto (criação em etapa futura).
