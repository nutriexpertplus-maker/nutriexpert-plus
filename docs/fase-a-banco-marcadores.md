# Fase A — Banco de marcadores laboratoriais

Pedido de Lucimar (15/12/2026): usar o livro "Exames Laboratoriais —
Volume 1" como referência para a análise de exames, com duas vias
(anexar PDF com conferência e lançar marcador a marcador) e faixa
funcional/integrativa diferente dos parâmetros laboratoriais. Ela
aprovou começar pela **Fase A: banco de marcadores**, a fundação das
duas vias. Proposta completa de arquitetura fora do repositório
(`NutriExpert-arquitetura-analise-exames.md`).

## O que entrou

- **`data/marcadores.json`**: 92 marcadores da estrutura do relatório
  que ela anexou (sem valores pessoais), gerado por
  `scripts/gerar-marcadores.py` a partir da fonte versionada
  `data/fontes-marcadores/marcadores-estrutura-relatorio.json`.
  Cada marcador: id estável, nome oficial, sinônimos de laboratório,
  grupo, unidade padrão, tipo de resultado, referência impressa no
  relatório, faixa laboratorial, faixa funcional, capítulo do livro
  vol. 1 quando houver, ativos e categorias de protocolos
  relacionados (sugestão) e pendências.
- **Grupos (92)**: Hemograma — série vermelha 7 · série branca 10 ·
  Plaquetas e coagulação 6 · Cardiovascular / lipídios 7 · Perfil
  metabólico / glicêmico 6 · Hepático 7 · Proteínas 4 · Renal 2 ·
  Eletrólitos e minerais 6 · Ferro / anemia 2 · Vitaminas 4 ·
  Tireoide 6 · Hormônios 12 · Intestino / fungos / imunidade 13.
- **Biblioteca de Marcadores** (`/bibliotecas/marcadores`), acessível
  pelo subitem **Marcadores** do menu Bibliotecas e pela aba
  Marcadores ao lado de Ativos e Protocolos: busca por nome/sinônimo,
  filtro por grupo rotulado, contador, cards com grupo, unidade,
  referência do relatório e selo de faixa funcional definida ou
  pendente. Painel de pendências no topo: **91 de 92** aguardam faixa
  funcional, agrupados por grupo (clicar filtra o grupo), para ela
  definir grupo a grupo com fonte.
- **Ficha do marcador** (`/bibliotecas/marcadores/[id]`): nome,
  sinônimos, grupo, unidade, referência impressa, faixa laboratorial,
  faixa funcional ou pendência honesta, fontes, capítulo do livro,
  campo **"Testar um valor"** com barrinha por quartis igual à
  demonstração da Vitamina D, ativos relacionados clicáveis para a
  ficha e categorias de protocolos clicáveis para a biblioteca já
  filtrada pelo tema (`?tema=`). Leitura sem diagnóstico; nada é
  salvo. Marcador qualitativo mostra o resultado esperado, sem
  barrinha numérica.

## Honestidade das faixas (nada inventado)

- A referência impressa no relatório anexado é a faixa "ideal"
  daquele relatório, **sem fonte**. Ela fica guardada como
  `referencia_relatorio`, marcada "a confirmar contra o laudo do
  laboratório", e **não** vira faixa laboratorial nem funcional.
- **Faixa funcional só onde ela já definiu: Vitamina D 50–70 ng/mL**
  (demonstração do NutriExpert), com faixa laboratorial 30–100
  ng/mL da mesma demonstração. As outras 91 ficam
  `faixa_funcional: null` + pendência "aguardando definição clínica
  com fonte". Nenhuma faixa funcional foi inventada.
- Divergência registrada sem escolha nossa: o relatório traz
  Vitamina D "ideal" 60–80, diferente dos 50–70 definidos por ela.
- Sem faixa funcional, a barrinha do "Testar um valor" usa só a
  referência impressa no relatório, rotulada como tal, com aviso.
- Divergências de unidade da fonte viram pendência visível
  (plaquetas mil/mm³ × referência absoluta; sódio mEq/L × referência
  em mmol/L). "Padrão do dia (TAP)" entrou como marcador próprio,
  como está na estrutura, sem fusão silenciosa com o TAP.
- Ativos relacionados são sugestões curadas do mapeamento da
  proposta (23 marcadores, 55 links, todos resolvendo para fichas
  existentes); candidatos automáticos sem sustentação (ex.: creatina
  para creatinina) ficaram de fora. Relações são sugestão para
  avaliação dela, nunca prescrição automática.
- O livro é referência de estudo dela: capítulo relacionado é só um
  ponteiro; nenhum conteúdo do livro foi copiado para o sistema.

## Testes

- `python3 scripts/gerar-marcadores.py --check`: 92 marcadores, ids
  únicos, faixa funcional e laboratorial só na Vitamina D, links de
  ativos e categorias de protocolos válidos, arquivo idêntico ao
  gerado (idempotente).
- `tsc --noEmit` limpo e build de produção aprovado.
- Rotas protegidas: sem sessão, biblioteca e ficha de marcador
  redirecionam para o login.
- Preservado: ativos 233/56/65/3, protocolos 205/23/18, Meus
  Protocolos, login e vai-e-volta ativo ↔ protocolo. A única mudança
  fora dos marcadores é o parâmetro `?tema=` opcional na Biblioteca
  de Protocolos (filtro temático inicial vindo da ficha do marcador).

## Próximas fases (aguardando ela)

- **Fase B**: pacientes + lançamento manual marcador a marcador +
  relatório. Ela define as faixas funcionais grupo a grupo, com
  fonte, começando por hemograma e perfil metabólico.
- **Fase C**: anexar PDF do laudo com tela de conferência item a
  item; nada analisado sem ela confirmar.
