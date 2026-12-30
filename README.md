# NutriExpert — Nutrição Funcional

Sistema web do NutriExpert, construído de forma independente:
o código fica neste repositório (GitHub), o banco de dados e o login
ficam no Supabase e a publicação (link público) fica na Vercel.
Tudo nas contas da proprietária do sistema.

> Seus exames, com o seu olhar funcional

## O que existe hoje — Módulo 1 + Etapas 2 a 10 e Fases A, A2 e B

- **Identidade visual da Versão 1**: verde NutriExpert
  (`#1A7A4C`, `#0E3D28`, menta `#EAF6EF`, fundo `#F2F7F3`), fontes
  Plus Jakarta Sans + Sora, menu lateral verde com ícones (Lucide) e
  menu recolhível no celular. O CSS continua manual, sem Tailwind:
  decisão para manter o build estável sem reescrever todas as telas.
- **Dashboard** com contadores reais de pacientes/análises (Supabase
  da usuária logada), pacientes recentes, histórico de análises e a
  entrada da **Nova Análise / Protocolo** em 3 passos (Serviços,
  Paciente, Exame) com os 4 serviços selecionáveis, levando ao fluxo
  real em `/nova-analise`.
- **Biblioteca de Ativos** (`/bibliotecas`): abas Suplementação Oral
  (233), Injetáveis (56), Peptídeos (65) e Uso Tópico (3); busca por nome, apelidos e componentes; filtros
  rotulados por categoria e evidência; contador de resultados; cards
  com categoria, apresentação, dose típica destacada, evidência,
  meia-vida e selos honestos (ficha magra/incompleta, revisão
  clínica, ampola sem concentração). Modelo substância +
  apresentações por via: 357 apresentações de 324 substâncias em
  `data/ativos.json` (Etapas 1, 6 e 7, scripts reproduzíveis em
  `scripts/importar-injetaveis.py` e `scripts/importar-peptideos.py`,
  registros em `docs/etapa-6-injetaveis.md` e
  `docs/etapa-7-peptideos.md`; edição e migração para tabelas do
  Supabase são etapas posteriores). Complementação de 17/12/2026:
  56 fichas orais com partes ausentes (mecanismo/interações)
  importadas por `scripts/importar-complementacao-fichas-orais.py`,
  registro em `docs/complementacao-fichas-orais.md`. Fichas completas
  de 17/12/2026: 33 orais e 24 injetáveis importadas por
  `scripts/importar-fichas-completas-orais-injetaveis.py` (revisão com
  Ácido ascórbico, Ácido R-Alfa Lipóico e Actrisave), registro em
  `docs/fichas-completas-orais-injetaveis.md` e lista das incompletas
  restantes (29) em `docs/fichas-incompletas-restantes.md`.
- **Ficha completa** (`/bibliotecas/ativos/[id]`): cabeçalho com
  categoria, apresentação, dose destacada e evidência; navegação
  entre apresentações da mesma substância e formas relacionadas;
  abas Visão Geral (com Dose por Indicação em pílula verde e Linha
  do Tempo de Resultados), Protocolos (protocolos orais, injetáveis e
  de peptídeos completos ligados, com dose/via/frequência quando a
  fonte traz, e menções a conferir separadas, sem link falso),
  Pesquisa e Sinergia (só combinações/interações). Campos vazios
  aparecem como "não informado", sem conteúdo inventado.
- **Biblioteca de Protocolos** (`/bibliotecas/protocolos`): abas
  Suplementação Oral (205), Injetáveis (23), Peptídeos (18) e Meus
  Protocolos, com busca e filtros por categoria temática e
  forma/via. **Meus Protocolos** (Etapa 10): protocolos personalizados
  criados pela proprietária (formulário com sugestões da biblioteca,
  `ativo_id` quando ela escolhe uma apresentação, texto livre permitido)
  e favoritos da biblioteca oficial (estrela nos cards e na página do
  protocolo), salvos no Supabase dela com RLS
  (`meus_protocolos`/`protocolos_favoritos`, schema em
  `docs/sql/meus-protocolos.sql`, registro em
  `docs/etapa-10-meus-protocolos.md`). Protocolos orais extraídos de `Protocolos.docx` (Etapa 5),
  injetáveis do Word de fichas completas conferido contra o resumo em
  PDF (Etapa 8, script `scripts/importar-protocolos-injetaveis.py`) e
  de peptídeos do Word conferido contra o resumo em PDF (Etapa 9,
  script `scripts/importar-protocolos-peptideos.py`; a ficha lista os
  ativos sem dose/via/frequência por item), em
  `data/protocolos.json`. A página de cada protocolo
  (`/bibliotecas/protocolos/[id]`) mostra a composição completa com
  link para a ficha de cada ativo casado, duração, benefícios,
  monitoramento, contraindicações e pendências abertas. Navegação
  ativo ↔ protocolo: do ativo, clicar num protocolo abre a página dele
  com seta "Voltar para [ativo]", retornando à ficha já na aba
  Protocolos. Registros em `docs/etapa-5-protocolos.md`,
  `docs/protocolos-categorias.md`,
  `docs/etapa-8-protocolos-injetaveis.md` e
  `docs/etapa-9-protocolos-peptideos.md`.

- **Biblioteca de Marcadores** (`/bibliotecas/marcadores`, Fase A da
  análise de exames): 92 marcadores laboratoriais em
  `data/marcadores.json` (script `scripts/gerar-marcadores.py`, fonte
  em `data/fontes-marcadores/`), com busca por nome/sinônimo, filtro
  por grupo, painel de faixas funcionais pendentes (91 de 92) e ficha
  com "Testar um valor" em barrinha por quartis. Faixa funcional só
  onde a proprietária já definiu (Vitamina D 50–70 ng/mL, laboratorial
  30–100); a referência impressa no relatório anexado fica marcada
  "a confirmar" e não vira faixa. Registro em
  `docs/fase-a-banco-marcadores.md`. **Camada de catálogo (Fase A2):**
  831 exames do Manual Hermes Pardini 2015/2016 deduplicados em
  `data/catalogo-marcadores.json` (script
  `scripts/gerar-catalogo-marcadores.py`), cada um com pequeno resumo
  em síntese própria do que avalia, selo rotina/especializado, código
  TUSS quando consta e faixa funcional pendente; 87 dos 92 marcadores
  de análise ligados ao catálogo. Alternância Análise × Catálogo
  completo na mesma biblioteca, com busca, filtros e "carregar mais".
  Registro em `docs/fase-a2-catalogo-marcadores.md`.
  **Banco em camadas (30/12/2026, local, aguardando aprovação para
  publicar):** fusão sem duplicar em
  `data/banco-marcadores-camadas.json` (900 identidades = 92 +
  774 catálogo expandido + 7 painéis + 27 novos aguardando
  decisão; 406 presentes nos livros dela), ficha em camadas
  (identidade, referência normal dos livros candidata, integrativa,
  decisão dela), 37 faixas integrativas provisórias governando com
  o rótulo "integrativa provisória, aguardando sua revisão" e
  Vitamina D 50–70 decidida mandando acima; busca única, Nova
  Análise e leitor de laudos no banco expandido em lote conferido;
  importador de fonte futura versionado sem apagar histórico.
  Registro em `docs/banco-marcadores-camadas.md`; testes em
  `scripts/testar-banco-marcadores.mjs`. **Calixto-Lima obra
  completa (30/12/2026):** livro escaneado do Drive dela encaixado
  como camada técnica (63 marcadores, 13 padrões, divergências
  sinalizadas, complementares candidatos), sem governar faixa
  alguma e fora do PDF; registro em `docs/calixto-lima-banco.md`.
  **Modulação Intestinal Murilo Pereira (30/12/2026):** protocolo do
  Murilo aprovado como Meu Protocolo modelo editável em quatro
  blocos, ativos ligados às fichas, comerciais sem ficha marcados,
  Intest Booster duplicado como divergência visível e doses a
  conferir por ela; relatório sugere o modelo em uma linha, sem
  dose, só com marcador/queixa intestinal. Registro em
  `docs/murilo-modulacao-intestinal.md`; testes em
  `scripts/testar-murilo-intestinal.mjs`.
  **Curso Gabriel de Carvalho, lote 3 — conduta (30/12/2026):**
  pirâmide de prioridades ordenando as sugestões do relatório
  (base alimentação/hidratação/sono/atividade/emoções →
  sensibilidades/intestino/detox → inflamação/mitocôndria/estresse
  oxidativo → metilação/complexo B/vitaminas/minerais), sem dose
  nem prescrição automática; e cinco modelos editáveis de Meu
  Protocolo no molde Murilo — Programa 6R, Suporte à
  Detoxificação, Modulação da Inflamação, Suporte Mitocondrial e
  Equilíbrio Adrenal (visão do curso) — ativos ligados às fichas,
  sem ficha marcados, doses a conferir por ela, sem copiar
  fórmulas/doses do curso. Registro em
  `docs/gabriel-curso-lote3-conduta.md`; testes em
  `scripts/testar-gabriel-lote3.mjs`. **Curso Gabriel de Carvalho,
  lote 4 — plano alimentar (30/12/2026, local, aguardando
  aprovação para publicar):** modo eliminação/reintrodução sobre o
  plano dos usuais — fase e prazos combinados, 14 suspeitos
  genéricos selecionáveis (nenhum pré-marcado) + nome livre, item
  em retirada sinalizado para troca pela substituição (suspeitos
  fora das substituições e da lista de compras; liberado volta),
  reintrodução um a um com registro de sintomas/data/decisão e
  avisos suaves sem bloquear, rotação de proteínas sem
  aversões/alergias/suspeitos com rodízio sugerido de 7 dias, e
  orientações editáveis da base da pirâmide (hidratação com faixa
  candidata por peso rotulada sugestão, sono, janela alimentar,
  comida de verdade), sem regra rígida nem prescrição automática;
  bloco limpo na seção Plano alimentar do relatório/PDF, sem fonte
  do curso. Nutrigenética só registrada como futuro em docs, não
  construída. Registro em
  `docs/gabriel-curso-lote4-plano-alimentar.md`; testes em
  `scripts/testar-gabriel-lote4.mjs`.
- **Tela de login** (`/login`) em verde, com e-mail e senha,
  mostrar/ocultar senha e mensagens de erro em português.
  O login é feito pelo Supabase Auth, então cada pessoa autorizada
  entra com o seu próprio e-mail e senha.
- **Pacientes e Nova Análise (Fase B)**: cadastro de pacientes com
  anamnese resumida estruturada e anamnese completa por seções
  (78 perguntas em 11 seções, com progresso; queixas, história clínica,
  medicamentos, suplementos, alergias, hábitos/sono/intestino,
  objetivo), ficha com histórico, Nova Análise em Serviços →
  Paciente → Exame → Conferência item a item, lançamento manual dos
  92 marcadores com barrinha na hora e relatório editável cruzando
  exame e anamnese, com sugestões clicáveis para avaliação clínica
  (sem prescrição automática). Dados só no Supabase da proprietária,
  com RLS (`pacientes`/`analises`/`analise_resultados`, schema em
  `docs/sql/fase-b-nova-analise.sql`, registro em
  `docs/fase-b-nova-analise.md`). PDF/compartilhar do relatório modelo entrou na Fase 3 (abaixo).
- **Ciclo menstrual na análise**: para paciente do sexo feminino,
  informar a data da última menstruação (DUM) ou marcar "já fez
  menopausa" é obrigatório para concluir a Nova Análise (com "não se
  aplica" registrado para casos como histerectomia). O sistema cruza
  DUM × data da coleta, mostra dia e fase do ciclo (menstrual 1–5,
  folicular 6–13, ovulatória ≈14, lútea 15–28, pela ilustração de
  referência dela) numa linha de fases própria e lê os hormônios
  femininos com a fase ao lado, sem faixa funcional por fase
  inventada. Contexto gravado em `pacientes.anamnese.ciclos_analises`
  (jsonb existente, sem SQL novo). Registro em
  `docs/ciclo-menstrual-analise.md`.
- **Quartis direcionais e razões calculadas**: cada um dos 92
  marcadores ganhou direção de quartil sugerida (superior/inferior/
  meio/depende da fase do ciclo/não usar), marcada como sugestão
  aguardando revisão da proprietária e editável nos dados sem
  migração. A leitura diz em que quartil o valor está e para que
  lado olhar — sem virar faixa funcional inventada; a faixa dela
  (Vitamina D 50–70) continua mandando. Razões da mesma coleta
  (triglicerídeos/HDL, neutrófilo/linfócito, TGO/TGP) aparecem na
  conferência e no relatório com os valores de origem e meta a
  definir por ela. Registro e lista completa para revisão em
  `docs/quartis-direcionais-razoes.md`.
- **Link público de anamnese**: na ficha do paciente, a profissional
  gera um link único (validade de 7 dias, uso único, só o hash do
  token fica no banco), copia ou compartilha por WhatsApp/e-mail, e
  o paciente preenche as 78 perguntas sem login em `/anamnese/[token]`.
  As respostas voltam pendentes de revisão: nada entra na ficha sem
  ela aplicar. Registro em `docs/anamnese-link-publico.md`, schema em
  `docs/sql/anamnese-links.sql`.
- **Área completa do paciente**: ficha em abas (Visão geral com
  contadores e linha do tempo, Exames, Anamnese, Prontuário com
  evoluções e antropometria calculada, Prescrições manuais,
  Solicitar Exames com 13 painéis prontos editáveis e Comparativo
  entre coletas), cadastro complementar e lista com filtros.
- **Comparativo de verdade entre coletas** (Fase 1 do relatório
  comparativo, aprovada em 23/12/2026): tabela marcador × datas por
  sistema, variação absoluta/percentual traduzida pela direção
  desejável em melhorou/piorou/estável (tolerância declarada de
  5%), quartil em cada data, mini-gráfico evolutivo, razões
  TG/HDL, neutrófilo/linfócito e TGO/TGP evoluindo por data,
  hormônios com fase do ciclo de cada coleta, alertas de
  comparabilidade e alertas prioritários por critério visível.
  Sem IA e sem SQL novo. Registro em
  `docs/comparativo-entre-coletas.md`.
- **Upload de vários laudos em PDF ou foto com conferência** (Fase 2 do
  relatório comparativo, aprovada em 23/12/2026; foto e PDF
  escaneado por OCR local pedidos por ela no mesmo dia, depois de
  testar um escaneado que não era lido): na etapa Exame da Nova
  Análise, ela anexa vários exames de datas diferentes numa fila
  removível e só analisa ao tocar "Terminei de anexar — analisar";
  cada arquivo vira uma coleta com data/laboratório editáveis,
  DUM/menopausa próprios e conferência própria, salvando uma
  análise por data para o comparativo e o relatório modelo. O PDF
  com texto é lido direto (reconstruído por colunas com pdf.js) e
  foto/PDF escaneado por
  OCR no navegador dela (tesseract.js em português + pdf.js,
  Apache-2.0, servidos do próprio domínio em `/ocr`, sem IA
  externa, sem enviar a terceiros, arquivo não guardado, progresso
  e cancelamento, aviso de baixa confiança por item), os marcadores dos
  92 só são reconhecidos em linha de resultado (marcador no início,
  valor logo depois e unidade compatível ou conversão conhecida
  declarada; nota, referência/trimestre, sigla sem contexto e
  unidade incompatível são descartados com motivo visível) e cada
  item só entra se ela aceitar um a um, ao lado da linha do laudo,
  com avisos de conversão, valor absurdo, referência diferente e
  duplicidade; não reconhecidos e descartados ficam listados para
  lançamento manual e a
  auditoria extraído × confirmado é gravada junto da análise.
  Bloqueio para conferir/gerar nunca é silencioso: a tela lista o
  que falta em cada coleta (ciclo, item pendente, conflito) com
  rolagem até o ponto exato, e item já aceito continua editável
  ("Salvar correção"/"Reabrir item", Editar/Remover na coleta e na
  revisão final), com a correção registrada na auditoria.
  Guardar o arquivo no Storage privado está proposto em
  `docs/sql/laudo-pdf-storage.sql`, sem executar. Registro em
  `docs/laudo-pdf-conferencia.md`.
- **Rascunho persistente da Nova Análise** (correção de 23/12/2026,
  depois de ela aceitar 5 coletas, recarregar e nada estar salvo):
  o estado completo (serviços, paciente, coletas, itens
  aceitos/recusados/editados, DUM/menopausa, lançamento manual)
  salva sozinho no navegador dela e, com paciente selecionado,
  também no Supabase dela em
  `pacientes.anamnese.rascunho_nova_analise`, sem SQL novo, com
  indicador "Rascunho salvo às HH:MM". Ao voltar, oferece continuar
  exatamente de onde parou ou começar nova, sem apagar sem
  confirmação; gerar com sucesso limpa o rascunho, falhar preserva.
  Arquivo original continua não guardado. Registro em
  `docs/rascunho-nova-analise.md`.
- **Relatório modelo editável com PDF** (Fase 3 do relatório
  comparativo, aprovada em 23/12/2026): na tela da análise, modelo
  no formato dos relatórios de exemplo dela gerado por regras sobre
  números confirmados — cabeçalho configurável, resumo clínico e principais alertas
  com critério visível, evolução laboratorial comparativa
  marcador × datas por sistema com números travados, análise
  integrada cruzando anamnese, pontos prioritários para conduta e
  encaminhamento, sugestões de suplementação sem dose
  automática, plano alimentar e reavaliação editáveis e assinatura.
  Texto editável por seção, regeneração preservando edições dela
  (do zero só com confirmação), salvamento versionado em
  `pacientes.anamnese.relatorios_modelo` sem SQL novo, PDF pela
  impressão do navegador com layout verde próprio e
  compartilhamento WhatsApp/e-mail que só abre a mensagem pronta
  (sem valores no link, nada enviado sozinho), com emissão
  registrada. Cabeçalho/assinatura editáveis no relatório e em
  Configurações, guardados por usuária na própria conta Supabase.
  Sem diagnóstico, sem meta sem fonte, sem prescrição automática.
  Registro em `docs/relatorio-modelo-editavel.md`.
- **Relatório simples e fácil de encontrar** (30/12/2026): guia
  clique a clique, botão **Abrir relatório** no cartão em Pacientes,
  no topo da ficha, na aba **Exames e Relatórios** (Abrir/Editar/
  Baixar PDF) e em **Relatórios recentes** no Dashboard. Primeira
  tela é o relatório direto; edição em abas Marcadores | Resumo |
  Plano Alimentar | Suplementação | Injetáveis | Peptídeos, marcador
  editável (valor/unidade/referência/classificação) e detalhes
  técnicos em segundo plano. Registro em
  `docs/relatorio-simples-facil.md`; testes em
  `scripts/testar-relatorio-simples.mjs`.
- **Relatório limpo e PDF sem poluição** (30/12/2026): desenho
  refeito no padrão do relatório de exemplo dela, em verde —
  cabeçalho discreto, caixa de alertas, tabela única marcador ×
  datas × faixa × tendência com cor discreta, seções numeradas.
  No PDF não saem fontes, provisória, pendente, conferência nem
  avisos de sistema; fontes ficam só na aba Detalhes técnicos.
  Relatório antigo não editado ganha o texto limpo sozinho.
  Registro em `docs/relatorio-limpo-pdf.md`.
- **Análise um exame por vez + juntar depois** (aprovado em
  30/12/2026): conferência de um exame por vez com **cobertura
  visível** (reconhecidos/aceitos/pendentes/não reconhecidos/
  descartados com motivo/**esperado e não encontrado** por painel,
  com lançamento manual em um toque); vários anexos viram fila
  conferindo um a um; OCR focado com duas passadas sempre no
  escaneado e terceira se fraco, perfil de leitura por
  laboratório sem valores; **Gerar análise deste exame** salva o
  individual datado sem travar pela pendência do outro e sem
  perder a fila; na ficha, seleção de individuais gera o
  **relatório completo e temporal** à parte, com desfazer sem
  apagar individuais e regenerar após correção. Tabela evolutiva
  sem corte: máx. 4 datas por tabela com Faixa repetida, Faixa
  fixa na rolagem, cartões no celular e PDF dimensionado.
  Registro em `docs/analise-um-a-um.md`; testes em
  `scripts/testar-analise-um-a-um.mjs`.
- **Plano alimentar a partir dos usuais** (aprovado em 23/12/2026):
  anamnese alimentar (refeições usuais, alimentos frequentes, gostos,
  aversões, alergias/intolerâncias, orçamento, quem cozinha, onde
  compra, rotina, marmita, adições possíveis, objetivo) na ficha e
  no link público; aba Plano alimentar montando refeições dos
  usuais com adições viáveis graduais marcadas, busca na base IBGE
  POF 2008-2009 (1.971 itens, 37 nutrientes/100 g, 59 medidas
  caseiras agregadas; API autenticada `/api/alimentos`), soma do dia
  com cobertura declarada, substituições sempre do mesmo subgrupo
  com porção equivalente e critério visível, refeições na ordem do
  dia e subgrupos na ordem usual de montagem (carboidratos/
  leguminosas mesmo carboidrato, proteínas mesma proteína, folhosos
  mesma porção em gramas, frutas/laticínios/gorduras mesma energia),
  aversões/alergias fora das sugestões, lista de compras dia/semana
  e seção Plano alimentar do relatório modelo preenchida do plano
  salvo em `pacientes.anamnese.plano_alimentar` (sem SQL novo).
  Subgrupos e porções iniciais de folhosos/frutas são sugestão para
  revisão dela; sem meta calórica automática (TMB só candidata
  rotulada). Registro em `docs/plano-alimentar-usuais.md`.
  Evoluções/prescrições/solicitações vivem em `pacientes.anamnese`
  (jsonb) até ela aprovar as tabelas próprias propostas em
  `docs/sql/pacientes-area-completa.sql`. Registro em
  `docs/pacientes-area-completa.md`.
- **Dashboard** (`/dashboard`) protegido: sem login, a pessoa é
  devolvida para a tela de login. Com login, vê o menu lateral
  (Dashboard, Pacientes, Nova Análise, Bibliotecas, Estoque,
  Configurações, Tutorial e Sair) e os contadores reais.
- **Páginas dos próximos módulos** (Estoque e Tutorial) mostram um
  aviso honesto de "módulo em construção" — ainda sem
  funcionalidades nem dados falsos. Configurações já guarda o
  cabeçalho/assinatura do relatório (Fase 3).
- **Botão Sair** funcionando: encerra a sessão e volta ao login.

Os próximos módulos serão adicionados um de cada vez, com testes,
sem apagar o que já funciona.

## Como as peças se encaixam

| Peça | Para que serve |
| --- | --- |
| **GitHub** | Guarda o código, com histórico de todas as versões. |
| **Supabase** | Banco de dados, login dos usuários e arquivos. |
| **Vercel** | Publica o sistema no link público e republica a cada atualização do código. |

## Estrutura do projeto

```
app/
  layout.tsx          moldura geral das páginas
  globals.css         visual (verde NutriExpert)
  page.tsx            raiz: leva ao Dashboard (ou ao login)
  login/page.tsx      tela de login
  dashboard/page.tsx  Dashboard protegido
  pacientes/          Pacientes + ficha com anamnese e histórico (Fase B)
  nova-analise/       Nova Análise em 3 passos + conferência (Fase B)
  analises/[id]/      relatório editável da análise (Fase B)
  anamnese/[token]/   página pública do link de anamnese (sem login)
  api/anamnese/       API pública do link, validada no servidor
  bibliotecas/        Biblioteca de Ativos + ficha completa
  bibliotecas/ativos/[id]/  ficha de cada ativo
  bibliotecas/protocolos/    Biblioteca de Protocolos
  bibliotecas/protocolos/[id]/  página de cada protocolo
  estoque/            página "em construção" (próxima etapa)
  configuracoes/      cabeçalho/assinatura do relatório (Fase 3)
  tutorial/           página "em construção" (próxima etapa)
components/
  MenuLateral.tsx     menu verde com ícones + botão Sair
  NovaAnalise.tsx     entrada da Nova Análise no Dashboard (Fase B)
  FluxoNovaAnalise.tsx fluxo Serviços/Paciente/Exame/Conferência
  Pacientes.tsx       lista e cadastro de pacientes com anamnese
  RelatorioAnalise.tsx relatório cruzando exame e anamnese
  BibliotecaAtivos.tsx  abas, busca, filtros e cards dos ativos
  BibliotecaProtocolos.tsx  busca, filtros e cards dos protocolos
  AbasBibliotecas.tsx  alternância Ativos/Protocolos
  FichaAtivo.tsx      abas da ficha completa
data/
  ativos.json         262 substâncias, 292 apresentações (oral/injetável/tópico)
  fontes-injetaveis/  fontes versionadas da Etapa 6
  protocolos.json     246 protocolos oficiais ligados aos ativos (205 orais, 23 injetáveis, 18 peptídeos)
scripts/
  extrair-protocolos.py  extrai Protocolos.docx para data/protocolos.json
  importar-injetaveis.py importa os 56 injetáveis para data/ativos.json
docs/
  etapa-5-protocolos.md  registro da Etapa 5 e do casamento de dados
  etapa-6-injetaveis.md  registro da Etapa 6 e das decisões de ligação
lib/
  ativos.ts           tipos e busca/normalização dos ativos
  protocolos.ts       tipos, busca e protocolos de cada ativo
  PaginaInterna.tsx   moldura das páginas internas (confere a sessão)
  ModuloEmConstrucao.tsx  aviso dos módulos futuros
  Icones.tsx          ícones desenhados em código (folha, cápsula, frasco)
lib/supabase/
  client.ts           conexão com o Supabase no navegador
  server.ts           conexão com o Supabase no servidor
  middleware.ts       proteção das rotas internas
middleware.ts         liga a proteção de rotas ao Next.js
```

Tecnologia: Next.js (App Router) + TypeScript + Supabase Auth + Lucide (ícones).

## Variáveis de ambiente

O sistema lê as configurações de variáveis de ambiente.
Os nomes estão no arquivo `.env.example` (sem valores, de propósito):

- `NEXT_PUBLIC_SUPABASE_URL` — endereço do projeto Supabase (público)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — chave publicável do Supabase (pública)
- `SUPABASE_SERVICE_ROLE_KEY` — chave secreta do servidor (**nunca** vai ao navegador nem ao código)
- `DATABASE_URL` — conexão direta com o banco (**secreta**)

Na Vercel, essas variáveis já estão cadastradas nas configurações do
projeto, para Production e Preview. Nenhum valor secreto fica neste
repositório.

## Como rodar no computador (desenvolvimento)

Pré-requisitos: Node.js instalado.

```bash
npm install
cp .env.example .env.local   # depois preencha .env.local com os valores do Supabase
npm run dev
```

Abra http://localhost:3000 — você será levado à tela de login.

Para testar a versão de produção localmente:

```bash
npm run build
npm run start
```

## Como a publicação funciona (Vercel)

1. O código novo é enviado para a branch `main` deste repositório.
2. A Vercel percebe a atualização automaticamente.
3. Ela constrói o sistema (`npm run build`) usando as variáveis de
   ambiente cadastradas no projeto.
4. Se a construção passar, o link público passa a mostrar a versão nova.
   Se falhar, a versão anterior continua no ar e o erro fica registrado
   no painel da Vercel.

## Primeiro acesso

Para conseguir entrar, é preciso existir pelo menos um usuário no
Supabase Auth (painel do Supabase → Authentication → Users → Add user),
com e-mail e senha. É esse e-mail e senha que a tela de login aceita.
Novos usuários (outras pessoas que vão logar) são criados da mesma forma.
