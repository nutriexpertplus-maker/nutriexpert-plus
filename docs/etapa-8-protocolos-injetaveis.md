# Etapa 8 — Protocolos injetáveis importados

Registro de construção e testes. Commit local, sem push/deploy neste passo
(publicação pelo fluxo aprovado, após aprovação da proprietária — ela
aprovou "importa os 23 protocolos injetáveis e publica" em 15/12/2026;
o push é feito fora deste passo).

## Fontes e conferência

- Word de fichas completas `Protocolos_-_injet_veis.docx`, conferido contra
  o resumo `RESUMO_-_Protocolos_Injetaveis.pdf`: **23/23 protocolos**,
  títulos idênticos, sem faltas, sobras ou duplicados.
- Composição completa fecha com o truncamento do resumo: **100 itens =
  69 visíveis + 31 ocultos**; os visíveis conferem item a item (ativo,
  dose, via, frequência), assim como categoria, objetivo e duração.
- Fontes versionadas em `data/fontes-protocolos-injetaveis/`
  (`protocolos-injetaveis-word-provisorio.json` e
  `protocolos-injetaveis-resumo-provisorio.json`); script reproduzível e
  idempotente `scripts/importar-protocolos-injetaveis.py` (rodado 2× sem
  mudar o arquivo). Os 205 protocolos orais e seus IDs/links ficaram
  byte a byte iguais nos registros; só entrou o bloco de meta da etapa.

## O que entrou

- Aba **Injetáveis com 23 protocolos** (antes: estado honesto aguardando),
  busca por título/objetivo/ativo/taxa/via, filtros rotulados por
  categoria temática e **via** (IM/IV/SC/Pápulas no couro, derivadas dos
  itens), contador e cards com objetivo, primeiros ativos + "+N ativos",
  duração, **taxa de sucesso como está na ficha** e vias.
- Página completa de cada protocolo (`injetavel-<slug>`): objetivo, taxa
  de sucesso da ficha, modo de uso (via/frequência por item), duração,
  composição completa com dose em destaque, via e frequência, benefícios,
  monitoramento e contraindicações. **Prescrever segue desabilitado** com
  aviso honesto.
- **87 dos 100 itens ligados** à ficha da apresentação injetável
  (55 direto, 19 por apelido, 13 por variante da mesma ficha), com o nome
  original do protocolo exibido quando difere do nome da ficha.
- **13 itens sem link, sem fusão silenciosa**, com selo "conferência
  pendente — sem link" e a nota do casamento: Trio Metilador ×2 e Pool de
  Minerais ×2 (blends sem ficha própria), Metilcobalamina (B12) ×2,
  Complexo B com B1 ×2, Metilfolato (B9), Blend de Aminoácidos,
  Vitamina D3 (com K2), Prolina ou Metionina e Inositol (só oral).
- Dose em ampola ganha selo **"ampola sem concentração"** no item
  (38 itens), igual ao padrão das fichas injetáveis.

## Vai-e-volta ativo ↔ protocolo

- Na ficha da apresentação injetável, a aba Protocolos agora separa:
  **protocolos injetáveis completos ligados** (clicáveis, com dose, via,
  frequência e duração; a seta "← Voltar para [ativo]" retorna à mesma
  ficha, já na aba Protocolos), **protocolos orais da substância**
  (como antes) e **menções a conferir**.
- Das 123 menções nas fichas injetáveis, **82 coincidiam com a composição
  oficial** e viraram card completo ligado, sem duplicar na lista de
  menções. Restam **41 menções a conferir**: 38 cujo título já é protocolo
  completo, mas esta apresentação não consta na composição oficial dele
  (menção herdada ou casamento pendente — card com selo e link para abrir
  o protocolo mencionado, sem afirmar que o ativo está nele) e **3 sem
  protocolo correspondente** (Esteatose Hepática, Reposição para
  Gestantes, Prevenção Cabelo Branco), sem link falso.
- Protocolos orais continuam casando pela substância (a ficha injetável
  segue mostrando os orais dela); injetáveis só casam pela apresentação
  exata, sem atribuir à via errada. Exemplo conferido: Glutationa
  reduzida injetável aparece ligada nos protocolos injetáveis da
  composição oficial e o NAC oral segue em 9 protocolos orais.

## Pendências abertas (nada resolvido sem ela)

Visíveis na aba Injetáveis (painel de conferências), na página de cada
protocolo (bloco "Conferência pendente — decidir depois") e neste registro:

1. **Categorias temáticas:** 16 de 23 em "Outros", com desencontro
   selo × título (ex.: Imunidade/Antiviral em Outros, Endometriose em
   Imunidade) — manter ou reorganizar é decisão dela; a categoria entrou
   como veio da fonte.
2. **38 doses em "ampola(s)" sem concentração** informada no Word.
3. **13 casamentos** item → ficha listados acima.
4. **3 títulos mencionados sem protocolo** e as 38 menções cuja
   apresentação não consta na composição oficial.

## Testes

- Script rodado 2×: mesmo hash de `data/protocolos.json` (idempotente);
  registros orais idênticos aos de antes da importação.
- Contagens conferidas nos dados: protocolos **205 orais · 23 injetáveis ·
  18 peptídeos aguardando · 0 meus**; 100 itens, 87 links resolvendo para
  apresentação injetável existente, 13 pendentes sem `ativo_id`, 38 em
  ampola, categorias Outros 16 · Recuperação 3 · Imunidade 2 ·
  Anti-aging 1 · Estética 1.
- `npx tsc --noEmit` limpo; build de produção aprovado; servidor local com
  login 200 e biblioteca de protocolos, página de protocolo injetável e
  ficha de ativo redirecionando para o login sem sessão; nenhum segredo
  no diff.

## Roteiro curto de teste para ela (após publicar)

1. Biblioteca de Protocolos → aba **Injetáveis (23)**; buscar "MIC" e
   filtrar por via **IV**.
2. Abrir **Anemia (Reposição)**: taxa de sucesso, composição com via e
   frequência, selos de ampola e de conferência pendente.
3. Clicar num ativo ligado (ex.: Ferro) e, na ficha dele, aba Protocolos:
   o protocolo aparece como card completo; abrir e voltar pela seta
   "← Voltar para ..." já na aba Protocolos.
4. Na mesma ficha, ver as **menções a conferir** separadas dos ligados.
5. Conferir que a aba Suplementação Oral segue com 205 e o **Sair**.
