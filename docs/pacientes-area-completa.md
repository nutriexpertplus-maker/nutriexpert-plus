# Área completa do paciente (prints de 17/12/2026)

A Lucimar enviou prints da ficha do paciente e pediu construir
"esta parte aqui também". Os prints são referência funcional; a
construção é original, no verde NutriExpert, sem reproduzir dados
pessoais dos prints.

## O que os prints mostraram

Ficha do paciente com cabeçalho (nome, sexo, idade, nascimento,
cadastrado em), botão "Enviar anamnese" e seis abas:

1. **Exames** — histórico em tabela (tipo, data, status, ver
   resultado, editar, excluir).
2. **Anamnese** — questionário em sub-abas (Histórico, Mulher,
   Hábitos, Sintomas, Segurança, Medicamentos, Estilo de Vida).
3. **Prontuário** — Histórico/Evolução; nova evolução com dados da
   consulta (data, vincular a exame), antropometria (peso, altura,
   IMC calculado, % gordura, circunferências, relação
   cintura/quadril, massa magra, pressão, frequência cardíaca),
   avaliação (sintomas/queixas, exame físico, diagnóstico
   nutricional), conduta e prescrição (plano de tratamento, plano
   alimentar, suplementação prescrita, orientações), retorno
   (data e observações) e salvar evolução.
4. **Prescrições** — tabela (título, origem "do exame", data,
   status pronta, ver/baixar/excluir) e "Nova prescrição manual".
5. **Solicitar Exames** — solicitações, "Nova solicitação", painéis
   prontos (check-up metabólico, perfis hormonais, tireoide,
   resistência insulínica, risco cardiovascular, micronutrientes,
   anemia/ferro, inflamação/intestinal, eixo adrenal, pré-GLP-1,
   monitoramento de protocolo, queda capilar) ou começar do zero,
   com promessa de PDF com cabeçalho e assinatura.
6. **Comparativo** — evolução dos marcadores entre 2 ou mais
   exames, com "Novo Comparativo".

## O que já tínhamos

Lista/cadastro/edição/exclusão de pacientes, anamnese resumida,
anamnese completa (66 perguntas/10 seções com progresso), link
público de anamnese com revisão, histórico de análises na ficha e
Nova Análise (Fase B). Faltavam: organização em abas, prontuário
com evoluções, prescrições, solicitação de exames, comparativo,
cadastro complementar e linha do tempo.

## O que foi construído (local, sem push/deploy neste passo)

- **Ficha em abas**: Visão geral, Exames, Anamnese, Prontuário,
  Prescrições, Solicitar Exames e Comparativo, com cabeçalho de
  informações (iniciais, sexo, idade, nascimento, contato, cidade,
  cadastrado em) e ações rápidas Editar cadastro, Enviar anamnese
  (abre a aba Anamnese) e Nova Análise.
- **Visão geral**: contadores clicáveis (análises, evoluções,
  prescrições manuais, solicitações), aviso de respostas de
  anamnese aguardando revisão, próximo retorno registrado e
  **linha do tempo** (cadastro, análises, evoluções, prescrições,
  solicitações e anamnese aplicada).
- **Exames**: histórico em tabela (tipo/serviços, laboratório,
  data, status, ver resultado, excluir com confirmação).
- **Prontuário**: histórico de evoluções e formulário completo
  como nos prints, com IMC e relação cintura/quadril calculados,
  vínculo opcional a uma análise, editar/excluir com confirmação.
- **Prescrições**: nova prescrição manual (título, data, status
  rascunho/pronta, texto), ver, baixar em texto, editar, excluir;
  análises aparecem na mesma tabela com origem "Do exame" e link
  para o relatório. O sistema não prescreve sozinho.
- **Solicitar Exames**: 13 painéis prontos em palavras nossas
  (sugestões editáveis exame a exame) ou começar do zero,
  adicionar exame livre, observações, salvar rascunho/pronta,
  histórico com copiar, baixar em texto, imprimir, editar e
  excluir. PDF com cabeçalho/assinatura fica para a etapa de
  configurações do documento — declarado na tela, sem fingir.
- **Comparativo**: marcadores lançados em 2 ou mais coletas, valor
  por data e variação percentual entre primeira e última coleta,
  sem interpretação automática.
- **Cadastro complementar**: CPF, altura, peso, CEP, endereço,
  cidade, estado e profissão no formulário do paciente.
- **Lista de pacientes**: filtros por sexo e anamnese, contadores
  e ação rápida Nova Análise em cada card.

## Onde os dados ficam

Sem tabela nova por conta própria: cadastro complementar,
evoluções, prescrições manuais e solicitações vivem em
`pacientes.anamnese` (jsonb, mesma RLS do paciente), com tipos
estáveis em `lib/paciente-area.ts` e preservação garantida ao
editar cadastro/anamnese (`prepararPaciente` mantém as extensões;
`salvarExtensoesPaciente` relê o registro antes de mesclar).

SQL proposto para tabelas próprias futuras, **não executado**,
aguardando aprovação dela: `docs/sql/pacientes-area-completa.sql`
(`prontuario_evolucoes`, `prescricoes`, `solicitacoes_exames`, com
RLS e grants no padrão das outras tabelas). A migração depois é
mover os arrays do jsonb para as tabelas, sem perder registros.

## Testes

Lógica pura (IMC, relação cintura/quadril, validação de evolução,
painéis, comparativo com variação, linha do tempo), `tsc --noEmit`
e build de produção aprovados; rotas protegidas sem sessão.
Gravar evolução/prescrição/solicitação de verdade no Supabase dela
só o teste dela logada confirma. Nenhuma etapa concluída sem o
teste dela.
