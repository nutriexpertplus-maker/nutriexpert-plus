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
   número de resultado nunca é "corrigido" sozinho.
3. O parser genérico reconhece marcadores dos 92 por nome/sinônimos,
   com valor (vírgula decimal e ponto de milhar), unidade e
   referência impressa quando estão na mesma linha; data da coleta e
   laboratório são sugeridos nos campos (sem sobrescrever o que ela
   já preencheu; divergência de data é avisada).
4. Cada item aparece **ao lado da linha do laudo**, com valor e
   unidade editáveis e botões **Aceitar e lançar / Recusar**.
   Nada entra na análise sem ela aceitar, um a um.
5. Avisos por item: unidade divergente da padrão (sem conversão
   automática), valor absurdo, referência do laudo diferente da
   cadastrada (vale a do laudo na coleta; a cadastrada não muda
   sozinha), duplicidade com marcador já lançado (aceitar bloqueado
   até remover o anterior — nunca grava por cima) e, no OCR,
   **baixa confiança de leitura** (abaixo de 70% nas palavras do
   trecho) pedindo conferência dígito a dígito na foto. A tela
   orienta foto boa: boa luz, página inteira enquadrada, sem
   sombra e sem inclinar.
6. Linhas com cara de resultado que não casam com os 92 vão para
   **Não reconhecidos**, listadas para lançamento manual. Nada é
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

- Parser genérico por linha: laudo com valor e referência em linhas
  separadas, colunas muito quebradas ou fonte com codificação
  exótica pode reconhecer menos itens — o que não casa aparece em
  Não reconhecidos ou simplesmente não aparece; a conferência e o
  lançamento manual continuam sendo a rede de segurança. Ajuste por
  laboratório entra quando ela testar com laudos reais dela.
- OCR lê foto boa; foto torta, borrada, com sombra ou reflexo
  reconhece menos e pode trocar dígitos — por isso confiança por
  item, conferência obrigatória e lançamento manual continuam.
  PDF escaneado acima de 20 páginas lê as 20 primeiras.
- Unidade divergente não é convertida automaticamente.

## Testes

`node scripts/testar-laudo-pdf.mjs` — laudos fictícios em texto e
texto simulado de OCR de foto (erros comuns de unidade, confiança
alta/baixa por trecho, tipo de arquivo): hemograma, lipídios,
hormônio, vírgula decimal, ponto de milhar, unidade divergente,
referência diferente, duplicado, valor absurdo, item desconhecido
e data ausente. OCR real conferido localmente com imagem fictícia
gerada (confiança 92%, texto exato). `tsc --noEmit` limpo, build de
produção aprovado, rotas protegidas redirecionando sem sessão,
nenhum dado real de paciente em teste, nenhum segredo no diff.
Teste logado dela com um laudo real é o que confirma a leitura no
laboratório dela.
