# Upload do PDF do laudo com conferência — Fase 2 do relatório comparativo

Aprovada pela Lucimar em 23/12/2026 ("pode ir para a próxima fase"),
seguindo a proposta em
`proactivity/nutriexpert-relatorio-comparativo/proposta-relatorio-comparativo.md`.
Construído localmente, sem push/deploy neste passo.

## Fluxo passo a passo

1. Na Nova Análise, etapa **Exame**, seção "Anexar PDF do laudo —
   conferência item a item", ela escolhe o PDF.
2. A extração roda **no navegador dela** (`lib/laudo-pdf.ts`, sem
   biblioteca externa, sem IA, sem enviar o arquivo a terceiros).
   PDF com texto selecionável é lido; PDF escaneado/foto declara a
   limitação e pede lançamento manual.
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
   sozinha) e duplicidade com marcador já lançado (aceitar bloqueado
   até remover o anterior — nunca grava por cima).
6. Linhas com cara de resultado que não casam com os 92 vão para
   **Não reconhecidos**, listadas para lançamento manual. Nada é
   chutado.
7. DUM/menopausa continua obrigatório para mulher, como já era; a
   conferência final item a item e o relatório seguem iguais.

## Auditoria e o PDF original

- Ao gerar o relatório, a auditoria **extraído × confirmado** (valor
  lido, valor aceito/corrigido/recusado, trecho da linha, referência
  do laudo, não reconhecidos, nome/tamanho do arquivo e data da
  confirmação) é gravada em `pacientes.anamnese.auditorias_laudo`,
  ligada pelo `analise_id` — mesmo padrão do contexto do ciclo, sem
  SQL novo. Se a gravação falhar, a análise recém-criada é apagada e
  o erro aparece, como já acontecia com a DUM.
- O **PDF original não é guardado** nesta fase: fica só na sessão de
  conferência, declarado na tela. Guardar no Supabase Storage
  privado dela está proposto em `docs/sql/laudo-pdf-storage.sql`,
  **sem executar**, aguardando aprovação dela (decisão 4 da proposta).

## Limites honestos

- Parser genérico por linha: laudo com valor e referência em linhas
  separadas, colunas muito quebradas ou fonte com codificação
  exótica pode reconhecer menos itens — o que não casa aparece em
  Não reconhecidos ou simplesmente não aparece; a conferência e o
  lançamento manual continuam sendo a rede de segurança. Ajuste por
  laboratório entra quando ela testar com laudos reais dela.
- Sem OCR nesta fase (escaneado/foto = manual).
- Unidade divergente não é convertida automaticamente.

## Testes

`node scripts/testar-laudo-pdf.mjs` — laudos fictícios em texto:
hemograma, lipídios, hormônio, vírgula decimal, ponto de milhar,
unidade divergente, referência diferente, duplicado, valor absurdo,
item desconhecido e data ausente. `tsc --noEmit` limpo, build de
produção aprovado, rotas protegidas redirecionando sem sessão,
nenhum dado real de paciente em teste, nenhum segredo no diff.
Teste logado dela com um laudo real é o que confirma a leitura no
laboratório dela.
