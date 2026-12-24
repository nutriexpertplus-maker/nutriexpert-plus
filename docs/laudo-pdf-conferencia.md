# Upload do laudo em PDF ou foto com conferência — Fase 2 + OCR local

Aprovada pela Lucimar em 23/12/2026 ("pode ir para a próxima fase"),
seguindo a proposta em
`proactivity/nutriexpert-relatorio-comparativo/proposta-relatorio-comparativo.md`.
Construído localmente, sem push/deploy neste passo.

## Fluxo passo a passo

1. Na Nova Análise, etapa **Exame**, seção "Anexar laudo em PDF ou
   foto — conferência item a item", ela escolhe o arquivo: PDF,
   PDF escaneado ou foto (JPG/PNG/WebP) do laudo — pedido dela em
   23/12/2026, depois de testar um PDF escaneado que não era lido,
   porque nem sempre o paciente tem o PDF.
2. A extração roda **no navegador dela**, sem IA externa e sem
   enviar o arquivo a terceiros. PDF com texto selecionável é lido
   direto (`lib/laudo-pdf.ts`). Foto e PDF escaneado passam por
   **OCR local** (`lib/laudo-ocr.ts`): tesseract.js (Apache-2.0,
   português) em Web Worker no aparelho dela; PDF escaneado é
   desenhado página a página com pdf.js (Apache-2.0, até 20
   páginas), com progresso e botão de cancelar. Motor, worker e
   modelo de português (~1 MB) são servidos do próprio domínio
   (`/ocr`, copiados de `node_modules` no predev/prebuild por
   `scripts/copiar-ocr.mjs`; só o modelo de idioma vai ao Git) —
   sem CDN. As bibliotecas só baixam quando ela anexa foto ou
   escaneado (o motor tem ~3,9 MB, baixado uma vez e guardado em
   cache pelo navegador), para não pesar nas outras telas.
   Correções conservadoras de erros comuns de OCR só em unidades
   inequívocas (g/d1 → g/dL, ng/rnL → ng/mL, mUl/L → mUI/L);
   número de resultado nunca é "corrigido" sozinho. A imagem passa
   por pré-processamento local (escala maior, tons de cinza,
   contraste pelos percentis da página e binarização leve; PDF
   escaneado renderizado em escala 3,2) e o OCR roda em modo de
   bloco uniforme preservando espaços entre colunas.
3. O parser só aceita **linha de resultado**: marcador no início da
   linha/estrutura, valor logo depois e unidade compatível colada
   ao valor — ou conversão conhecida, declarada na conferência
   (ex.: ferritina em µg/dL convertida para ng/mL). Menção em nota
   interpretativa, texto corrido, linha de referência/intervalo/
   trimestre/metodologia, faixa sem resultado, sigla curta sem
   contexto (Ht/Hb sem hemograma por perto) e unidade
   incompatível (ex.: hematócrito em ng/dL) são **descartadas com
   motivo visível**, nunca viram item aceitável. Havendo várias
   menções do mesmo marcador, fica a linha de resultado mais
   completa e as outras aparecem como descartadas. Valor fora da
   sanidade ampla entra só com alerta forte de conferência.
   Estrutura em duas linhas (nome numa linha, valor/unidade na
   seguinte) e colunas espaçadas são aceitas. Data da coleta e
   laboratório são sugeridos nos campos (sem sobrescrever o que ela
   já preencheu; divergência de data é avisada).
4. Cada item aparece **ao lado da linha do laudo**, com valor e
   unidade editáveis e botões **Aceitar e lançar / Recusar**.
   Nada entra na análise sem ela aceitar, um a um.
5. Avisos por item: conversão de unidade declarada com o valor
   original, valor absurdo, referência do laudo diferente da
   cadastrada (vale a do laudo na coleta; a cadastrada não muda
   sozinha), duplicidade com marcador já lançado (aceitar bloqueado
   até remover o anterior — nunca grava por cima) e, no OCR,
   **baixa confiança de leitura** (abaixo de 70% nas palavras do
   trecho) pedindo conferência dígito a dígito na foto. A tela
   orienta foto boa: boa luz, página inteira enquadrada, sem
   sombra e sem inclinar.
6. Linhas com cara de resultado que não casam com os 92 vão para
   **Não reconhecidos**, e as menções descartadas aparecem em
   **Menções descartadas** com o motivo de cada uma — tudo listado
   para lançamento manual se ela julgar que era resultado. Nada é
   chutado.
7. DUM/menopausa continua obrigatório para mulher, como já era; a
   conferência final item a item e o relatório seguem iguais.

## Auditoria e o PDF original

- Ao gerar o relatório, a auditoria **extraído × confirmado** (valor
  lido, valor aceito/corrigido/recusado, trecho da linha, referência
  do laudo, não reconhecidos, nome/tamanho do arquivo, **origem**
  — PDF com texto, PDF escaneado ou foto —, páginas lidas,
  confiança média do OCR quando houver, e data da confirmação) é
  gravada em `pacientes.anamnese.auditorias_laudo`,
  ligada pelo `analise_id` — mesmo padrão do contexto do ciclo, sem
  SQL novo. Se a gravação falhar, a análise recém-criada é apagada e
  o erro aparece, como já acontecia com a DUM.
- O **arquivo original não é guardado** nesta fase (nem PDF, nem
  foto): fica só na sessão de conferência, declarado na tela.
  Guardar no Supabase Storage
  privado dela está proposto em `docs/sql/laudo-pdf-storage.sql`,
  **sem executar**, aguardando aprovação dela (decisão 4 da proposta).

## Limites honestos

- Parser estrutural por linha: laudo com colunas muito quebradas,
  ordem referência-antes-do-resultado ou fonte com codificação
  exótica pode reconhecer menos itens — o que não casa aparece em
  Não reconhecidos/Menções descartadas ou simplesmente não
  aparece; a conferência e o lançamento manual continuam sendo a
  rede de segurança. A rigidez é proposital depois do teste real
  dela em 23/12/2026, em que nota interpretativa e linha de
  referência viraram falsos itens: preferimos perder um item para
  o lançamento manual a apresentar número errado como resultado.
  Ajuste por laboratório entra com os laudos reais dela.
- OCR lê foto boa; foto torta, borrada, com sombra ou reflexo
  reconhece menos e pode trocar dígitos — por isso confiança por
  item, conferência obrigatória e lançamento manual continuam.
  PDF escaneado acima de 20 páginas lê as 20 primeiras.
- Unidade incompatível não entra; conversão só a conhecida e
  declarada, com valor original visível.

## Testes

`node scripts/testar-laudo-pdf.mjs` — laudos fictícios em texto e
texto simulado de OCR de foto (erros comuns de unidade, confiança
alta/baixa por trecho, tipo de arquivo): hemograma, lipídios,
hormônio, vírgula decimal, ponto de milhar, conversão declarada,
referência diferente, duplicado, valor absurdo, item desconhecido,
data ausente, falsos positivos simulados do teste real dela (nota
interpretativa e linha de trimestre/referência não viram item),
laudo fictício completo estilo laboratório brasileiro com notas e
referências por fase, sigla sem contexto, unidade incompatível,
duplicidade preferindo a linha de resultado e colunas espaçadas. OCR real conferido localmente com imagem fictícia
gerada (confiança 92%, texto exato). `tsc --noEmit` limpo, build de
produção aprovado, rotas protegidas redirecionando sem sessão,
nenhum dado real de paciente em teste, nenhum segredo no diff.
Teste logado dela com um laudo real é o que confirma a leitura no
laboratório dela.

## Atualização 23/12/2026 — vários exames de uma vez e padrões dos laudos dela

Pedido dela depois de enviar cinco exames da mesma paciente em datas
diferentes e o relatório gerado pelo Gemini: ler como o Gemini leu,
anexar vários exames de uma vez e só analisar depois de terminar de
anexar. Construído localmente, **sem push/deploy neste passo**; nenhum
valor nem dado pessoal dos exames foi gravado no repositório ou nos
testes (só contagens de cobertura e linhas fictícias equivalentes).

### Diagnóstico de cobertura (contagens, sem valores)

Quatro dos cinco exames são PDF escaneado (imagem, sem texto
selecionável) e um é PDF com texto. Com o parser anterior, sobre o
texto/OCR bruto: 0, 1, 0 e 4 itens reconhecidos nos escaneados e 7 no
PDF com texto. Depois das correções abaixo, com as duas passadas de OCR
mescladas: 6, 14, 0 e 16 nos escaneados e 32 no PDF com texto. O exame
com 0 é majoritariamente exame de urina/microalbuminúria, fora dos 92
marcadores ou com título ambíguo no OCR — mapear para marcador sérico
seria chute, então 0 ali é o comportamento honesto. O relatório do
Gemini citou 28 marcadores únicos do banco ao longo do período; a
leitura nova reconhece mais itens no total, mas título apagado no
escaneado e dígito trocado pelo OCR ainda exigem a conferência item a
item e o lançamento manual como rede de segurança. Não é promessa de
igualar um leitor dedicado em todo laudo.

### Padrões que o parser perdia e agora lê

- **Bloco de exame**: título em caixa alta, linhas de
  Material/Método/Setor/Coleta e referências no meio, e
  `Resultado: valor unidade` várias linhas depois (inclusive lixo de
  OCR antes do rótulo). Laboratório de apoio com marcador repetido ou
  só `RESULTADO:` também entra.
- **Perfil lipídico em colunas**: subtítulo com "Valores de
  Referência" e o valor sozinho na coluna da esquerda, com a
  referência à direita na mesma linha.
- **Hemograma pontilhado**: líderes de pontos viram letras/lixo no OCR
  entre nome e valor; unidade perdida ou deformada (`%` como `$`,
  `g/dL` cortado, `milh/mm³`, `/mn³`) só é assumida com estrutura de
  hemograma, valor plausível e referência em seguida — e a inferência
  é **declarada no item** para ela conferir.
- **Nomes e unidades**: hemoglobina glicosilada, glicose jejum,
  HDL/LDL/VLDL - Colesterol, colesterol não-HDL, ferro sérico colado,
  tiroxina livre, hormônio tireoestimulante ultrassensível, vitamina D
  25-hidroxi, siglas pontilhadas (H.C.M/C.H.C.M/V.C.M/R.D.W) e variantes
  de OCR; `microUI/mL` e deformações para µIU/mL.
- **Data de coleta** com ano de dois dígitos; cadastro/emissão não
  viram data de coleta. Sem data no laudo, a data do nome do arquivo é
  só sugestão editável.
- **PDF com texto** agora é reconstruído por coordenadas com pdf.js
  (linhas e colunas), com o extrator antigo como reserva.
- **OCR em duas passadas**: leitura suave e, se a confiança ficar
  abaixo de 75%, segunda leitura binarizada da mesma página; os textos
  se mesclam e o parser deduplica por marcador. Isso dobra o tempo de
  leitura de escaneado fraco — progresso e cancelar continuam na tela.

A regra anti-falso-positivo continua: nota interpretativa, referência,
trimestre, metodologia e faixa sem resultado são descartados com
motivo; unidade incompatível não entra; conversão só conhecida e
declarada.

### Fluxo vários de uma vez

1. Na etapa Exame, ela anexa **vários arquivos** (PDF/foto), em uma ou
   mais levas. Eles entram numa **fila** com nome, tamanho e data do
   nome quando houver; cada um pode ser removido. Arquivo de tipo
   inválido fica na fila com o erro, removível.
2. Nada é lido até ela tocar **"Terminei de anexar — analisar"**. A
   leitura roda no navegador, arquivo a arquivo, com progresso e
   cancelar; arquivo que falhar fica na fila com o erro.
3. Cada arquivo lido vira uma **coleta** com data detectada ou sugerida
   pelo nome (editável), laboratório editável, DUM/menopausa próprios
   quando aplicável (anexar não é bloqueado; concluir sem marcação,
   sim) e conferência item a item própria. Coleta pode ser removida;
   lançamento manual vai para a coleta selecionada, e dá para criar
   coleta manual nova.
4. Ao confirmar, salva **uma análise por data** (arquivos da mesma data
   se juntam; mesmo marcador com valores diferentes na mesma data, ou
   situação de ciclo divergente, vira conflito visível que bloqueia até
   ela resolver — nunca grava por cima). Abre a análise mais recente,
   alimentando comparativo e relatório modelo. Se uma data falhar no
   meio do lote, as análises já criadas do lote são apagadas.
5. Auditoria extraído × confirmado é gravada por arquivo, ligada à
   análise da sua data. Arquivo original continua não guardado.

## Correção 23/12/2026 — botão que não liberava e item aceito editável

Ela testou o lote: aceitou todos os itens (5 coletas, 59
resultados) e o botão "Conferir antes de gerar" não liberou, sem
dizer por quê; e um item aceito errado não podia ser corrigido.

- **Causa:** o botão desabilitava em silêncio quando faltava
  DUM/menopausa em alguma coleta com resultado (obrigatório por
  coleta), item pendente ou conflito de mesma data. A explicação
  do ciclo ficava só dentro de cada coleta, longe do botão, e o
  motivo do botão ia num `title` invisível no celular.
- **Correção — bloqueio nunca silencioso:** `bloqueiosParaConferir`
  (lib/laudo-lote.ts) lista o que falta, em qual coleta; o painel
  aparece junto do botão com "Ir para a coleta" (rola até a seção
  e foca o ciclo), e tocar no botão com bloqueio explica e rola
  até o primeiro problema. Sem bloqueio, avança. O mesmo vale
  para "Confirmar e gerar" na revisão final.
- **Item aceito editável:** no cartão da conferência, valor/unidade
  continuam editáveis depois de aceitar, com "Salvar correção" e
  "Reabrir item" (aceito ou recusado volta a pendente). Na lista de
  resultados da coleta e na revisão final antes de gerar, cada
  item tem Editar/Remover no lugar, sem perder os demais.
  Remover um aceito devolve o item à conferência como pendente.
- **Auditoria:** correção depois de aceitar atualiza o confirmado,
  vira "aceito_corrigido" quando difere do extraído e ganha a nota
  "Corrigido por você depois de aceitar"; remoção registra
  "Removido por você depois de aceitar" até nova decisão.
- **Testes:** aceitar todos + ciclo libera; falta de ciclo,
  pendente e sem resultado geram bloqueio com motivo e coleta;
  editar/remover/reabrir aceito preservando os demais.

## Correção 23/12/2026 (2ª vez) — DUM marcada e botão sem liberar; editar lançado invisível

Ela testou de novo: não via opção de alterar item aceito e lançado
e o botão continuava sem liberar mesmo com todas as DUM marcadas.

- **Causas reproduzidas com dados fictícios:** (1) DUM marcada, mas
  posterior à data da coleta antiga — a validação recusava dizendo
  só "falta o ciclo menstrual", sem nomear as datas; (2) item
  pendente duplicado escondido no meio da conferência; (3) conflito
  de mesmo marcador na mesma data sem nomear o marcador. A lista de
  motivos ficava **abaixo** do botão, e o erro, no topo da página —
  longe de onde ela estava olhando. A lista de lançados ficava no
  fim de cada coleta, depois da conferência, descartados e não
  reconhecidos, com remover só em ícone e sem Reabrir.
- **Correção:** uma só validação (`bloqueiosParaConferir`) alimenta
  o painel de motivos no **topo da etapa**, imediatamente **acima
  do botão** (etapas Exame e Conferência) e o próprio botão, cujo
  rótulo diz "falta N item(ns) acima". Cada motivo nomeia coleta,
  marcador/datas e a ação; "Ir direto ao ponto" rola até ciclo,
  conferência ou lançados da coleta certa e foca o controle.
  DUM depois da coleta explica: informar a DUM da época, anterior
  à coleta, ou menopausa/não se aplica se for o caso.
- **Editar lançado visível:** "Resultados aceitos e lançados" sobe
  para antes da conferência de cada coleta, com instrução e, por
  linha, **Editar aceito** (valor/unidade, salvar correção),
  **Reabrir** (volta à conferência) e **Remover** com texto — o
  mesmo na revisão final. No cartão aceito, o botão virou "Editar
  aceito — salvar correção".
- **Testes:** fluxo completo de 5 coletas aceitas com DUM da época
  libera; DUM recente em coleta antiga, pendente duplicado e
  conflito geram motivo nomeado e acionável; presença/ordem dos
  painéis e botões na tela conferidas em
  `scripts/testar-laudo-pdf.mjs`.

## Correção 23/12/2026 (3ª vez) — coleta manual por engano sem como deletar

Ela clicou em inserir exame manualmente por engano e não conseguia
deletar essa coleta para analisar. Havia só um ícone de lixeira sem
texto, e só quando existia mais de uma coleta.

- **Excluir coleta visível:** botão com texto **Excluir coleta** no
  topo de cada coleta da etapa Exame — manual ou de anexo, mesmo
  sendo a única. Coleta **vazia** (sem resultado lançado e sem item
  de anexo) sai **direto, sem confirmação**. Com resultados
  lançados ou itens do anexo, só com confirmação nomeando o que se
  perde ("N resultado(s) lançado(s)… não tem volta"); sem
  confirmar, nada é excluído. Excluir a única coleta deixa uma
  manual vazia nova no lugar, que não bloqueia nada.
- **Vazia não bloqueia nem conta:** `coletaEstaVazia` /
  `avaliarExclusaoColeta` / `excluirColeta` (lib/laudo-lote.ts);
  `bloqueiosParaConferir` ignora coleta vazia, as contagens da tela
  e o resumo do rascunho não a contam como coleta/pendência, e a
  própria coleta avisa isso com o caminho de exclusão.
- **Cancelar lançamento manual:** com busca/marcador/valor em
  andamento, aparece **Cancelar lançamento manual** — limpa só o
  lançamento começado, sem tocar nas coletas nem no já lançado.
  Excluir a coleta ativa também limpa esse lançamento.
- **Rascunho atualizado:** excluir muda o estado e o salvamento
  automático grava na hora (navegador e Supabase); a coleta
  excluída não volta ao recarregar.
- **Testes:** regressão em `scripts/testar-laudo-pdf.mjs` (vazia sai
  direto, não bloqueia as 5 coletas, com resultados confirma ou
  fica, anexo pendente confirma, única coleta substituída, botões
  na tela) e em `scripts/testar-rascunho-analise.mjs` (resumo sem a
  vazia; excluída não volta após recarregar).

### Botão Excluir coleta não excluía (23/12/2026, 4ª correção)

Ela relatou: "há o botão, mas não exclui". Reproduzido clicando de
verdade no componente (jsdom, rascunho restaurado com 5 coletas de
anexo + manual por engano): coleta vazia excluía, mas coleta com
conteúdo dependia de `window.confirm` — quando o navegador/webview
bloqueia a confirmação nativa, ela retorna "não" sem mostrar nada,
o clique não fazia nada e nenhum aviso aparecia.

- **Confirmação na própria tela, em dois toques:** primeiro toque em
  **Excluir coleta** abre, dentro da coleta, o painel nomeando o que
  se perde, com **Sim, excluir esta coleta** e **Cancelar, manter a
  coleta**. Nenhum `window.confirm` resta no fluxo (descartar
  rascunho e começar nova análise também viraram dois toques).
- **Retorno visual imediato:** aviso verde no topo — "Coleta X
  excluída. Restam N coleta(s) com conteúdo".
- **Rascunho gravado na hora da exclusão** (`persistirRascunhoAgora`:
  navegador síncrono + Supabase em seguida), sem esperar os timers
  do salvamento automático: recarregar logo depois não ressuscita a
  coleta excluída. Id de coleta repetido no rascunho restaurado ganha
  sufixo em `interpretarRascunho`, para excluir uma não mexer na outra.
- **Testes:** regressão em `scripts/testar-laudo-pdf.mjs` (sem
  confirmação nativa, painel em dois toques, retorno visual e
  persistência imediata na tela) e `scripts/testar-rascunho-analise.mjs`
  (id repetido com sufixo); verificação clicando de verdade em jsdom
  com estado equivalente ao dela, incluindo recarregar e continuar —
  excluiu, avisou e não ressuscitou.
