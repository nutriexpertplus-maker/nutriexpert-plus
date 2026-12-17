# Fase B — Nova Análise (pacientes, anamnese, lançamento manual e relatório)

Construído localmente em 17/12/2026, após aprovação da proprietária
("pode construir a Fase B do jeito que você propôs"), com o acréscimo
dela: a análise cruza o exame com a anamnese/história clínica e traz
sugestão de suplementação para avaliação — como no relatório que ela
compartilhou, sem copiar conteúdo de outro sistema.

## O que entrou

- **Pacientes** (`/pacientes`): lista com busca, cadastro/edição/
  exclusão com confirmação. Campos: nome, nascimento, sexo, telefone,
  e-mail, observações e **anamnese resumida estruturada** (queixas
  principais, história clínica, medicamentos em uso, suplementos em
  uso, alergias, hábitos/sono/intestino, objetivo) salva no `jsonb`
  `anamnese`. Estado vazio honesto, sem paciente de demonstração.
- **Ficha do paciente** (`/pacientes/[id]`): dados, anamnese e
  histórico de análises, com atalho para Nova Análise já com a pessoa
  escolhida e exclusão de análise com confirmação.
- **Nova Análise em 3 passos + conferência** (`/nova-analise`, também
  item no menu e entrada no Dashboard):
  1. **Serviços** — Análise de Exame Laboratorial, Plano Alimentar +
     Suplementação Oral, Suplementação Injetável, Peptídeos; seleção
     múltipla e aviso Saúde Integrativa/quartis.
  2. **Paciente** — escolher cadastrado ou cadastrar na hora, com o
     resumo da anamnese visível.
  3. **Exame** — data da coleta, laboratório e lançamento manual:
     buscar o marcador nos 92 (nome ou sinônimo), lançar só o valor,
     barrinha laboratorial × funcional na hora quando definida,
     "faixa funcional pendente" honesto quando não, aviso de valor
     absurdo/unidade trocada (alerta, nunca bloqueio). Marcador
     qualitativo lança o resultado como está no laudo.
  4. **Conferência item a item** — lista do que foi lançado, voltar
     para editar/remover; nada é analisado nem salvo sem confirmar.
- **Relatório** (`/analises/[id]`): resumo no topo cruzando resultados
  com a anamnese (queixas × marcadores fora da faixa funcional, fora
  do laboratorial ou pendentes), marcador a marcador por grupo com
  valor, faixa laboratorial/referência impressa, faixa funcional com
  fonte ou pendente, barrinha e leitura por quartis rotulada como
  posicional, ativos/protocolos relacionados clicáveis como sugestão
  para avaliação clínica (sem prescrição automática, sem dose),
  texto do relatório editável e salvo, status rascunho/concluído.
  PDF/compartilhar: botão desabilitado honesto de etapa futura.
- **Dashboard**: contadores reais de pacientes/análises/pendentes/
  concluídos no mês (Supabase da usuária logada), pacientes recentes,
  histórico de análises e entrada da Nova Análise no fluxo real — a
  demonstração bloqueada saiu do caminho principal. A barrinha da
  Vitamina D continua na ficha do marcador ("Testar um valor").

## Honestidade das faixas (nada inventado)

- Faixa funcional só onde a proprietária definiu com fonte: hoje,
  Vitamina D 50–70 ng/mL (laboratorial 30–100). Os outros 91
  marcadores leem "faixa funcional pendente" e a referência impressa
  no relatório anexado continua "a confirmar contra o laudo".
- Quartil é leitura posicional dentro da faixa-base, rotulada como
  tal na tela e no relatório — não substitui a faixa funcional.
- Sugestões de ativos/protocolos vêm dos relacionados já registrados
  no banco de marcadores (Fase A), como sugestão para avaliação.
- As faixas que ela decidir na planilha (hemograma livro × tabela e
  demais grupos) entram depois sem refazer a Fase B: os relatórios
  passam a lê-las do banco de marcadores.

## Dados e segurança

- Tabelas `pacientes`, `analises` e `analise_resultados` no Supabase
  da proprietária, já criadas e confirmadas antes desta construção;
  schema versionado e idempotente em `docs/sql/fase-b-nova-analise.sql`
  (RLS própria + grants para `authenticated`).
- Acesso pelo cliente autenticado do navegador (`lib/fase-b-dados.ts`),
  só variáveis públicas existentes; nenhum segredo no código e nenhum
  dado real de paciente no repositório.
- Se a gravação dos resultados falhar após criar a análise, o código
  tenta apagar a análise recém-criada para não deixar registro pela
  metade, e mostra o erro na tela.

## Arquivos

- `lib/fase-b.ts` — tipos, anamnese, validação, leitura/quartis,
  aviso de valor absurdo e geração do texto inicial do relatório.
- `lib/fase-b-dados.ts` — CRUD no Supabase (pacientes, análises,
  resultados, resumo do Dashboard).
- `components/FormularioPaciente.tsx`, `Pacientes.tsx`,
  `DetalhePaciente.tsx`, `FluxoNovaAnalise.tsx`,
  `RelatorioAnalise.tsx`, `DashboardResumo.tsx`, `BarraLeitura.tsx`;
  `NovaAnalise.tsx` virou a entrada real no Dashboard.
- Rotas: `/pacientes`, `/pacientes/[id]`, `/nova-analise`,
  `/analises/[id]`; item "Nova Análise" no menu lateral.

## Testes locais

- Lógica pura testada fora da tela (transpilada e executada em Node):
  Vitamina D 38 = dentro do laboratorial, fora da funcional, quartil 1;
  62 = dentro da funcional; 20 = fora do laboratorial; ferritina =
  faixa funcional pendente; número com vírgula/milhar; aviso de valor
  absurdo; validação de paciente; texto do relatório cruzando queixas.
- `tsc --noEmit` limpo e build de produção aprovado com as rotas novas.
- Servidor local sem sessão: `/login` responde e as rotas novas
  redirecionam para o login.
- **Não testado sem a sessão dela, declarado sem inventar:** gravar
  paciente/análise/resultados de verdade no Supabase e a RLS com a
  conta dela. Só o teste dela logada confirma.

## Roteiro curto de teste (logada, com paciente de teste criado por ela)

1. Pacientes → Novo paciente de teste, preencher queixas e objetivo
   na anamnese e salvar; ver o card com "Anamnese registrada".
2. Nova Análise → manter Análise de Exame Laboratorial → escolher a
   pessoa de teste e ver a anamnese resumida.
3. Exame: lançar Vitamina D = 38 e ver a barrinha "dentro do
   laboratório, abaixo da faixa funcional 50–70"; lançar Ferritina e
   ver "faixa funcional pendente".
4. Conferência item a item → Confirmar e gerar relatório; ver o
   resumo cruzando queixas, as sugestões clicáveis e editar o texto.
5. Salvar e concluir; conferir Dashboard (contadores e histórico),
   ficha do paciente e o Sair. Depois excluir a pessoa de teste.

## Fica para depois (como combinado)

- Fase C: anexar PDF do laudo com extração e a mesma conferência.
- Fase D: evolução entre coletas, PDF e compartilhamento.
- Fase E: sugestões refinadas a partir do conjunto.
- Faixas funcionais grupo a grupo, quando ela marcar a planilha.
