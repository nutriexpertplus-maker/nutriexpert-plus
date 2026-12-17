# Anamnese completa por seções

Data: 17/12/2026. Commit local, sem push/deploy neste passo.

## O que já existia

A Fase B publicada já tinha **anamnese resumida estruturada** no cadastro
do paciente: queixas principais, história clínica, medicamentos,
suplementos, alergias, hábitos/sono/intestino e objetivo, salva em
`pacientes.anamnese` (jsonb) e cruzada no relatório. Faltava o
questionário completo.

## O que os prints mostraram

Nos prints enviados pela proprietária (referência funcional, sem
reproduzir dados pessoais):

- **Cadastro do paciente** em detalhe: nome, CPF, e-mail, telefone,
  nascimento, sexo, altura, peso, CEP, endereço, cidade e estado.
- **Anamnese com abas**: Histórico, Mulher, Hábitos, Sintomas,
  Segurança, Medicamentos e Estilo de Vida.
- **Aba Histórico em detalhe**: queixa principal e objetivos (tempo,
  motivo da busca, áreas impactadas, prioridade/expectativa), queixa
  capilar, histórico do peso e composição corporal, tentativas
  anteriores de emagrecimento, restrição energética, antecedentes
  pessoais (cirurgias/internações, saúde mental) e história familiar
  de primeiro grau.
- **Botão de enviar anamnese ao paciente** com link de preenchimento
  (modal), além de baixar CSV/PDF e salvar.

As abas Mulher, Hábitos, Sintomas, Segurança, Medicamentos e Estilo
de Vida aparecem nos prints, mas não abertas; as perguntas dessas
seções foram redigidas em palavras próprias a partir do tema da aba e
da anamnese resumida existente, marcadas com origem `prints_aba` na
definição. Perguntas vistas em detalhe têm origem `prints_detalhe`.

## O que foi criado

Questionário próprio em `lib/anamnese.ts` (definição versionada e
extensível: para acrescentar perguntas, incluir item com id novo e
estável; respostas antigas continuam válidas porque são guardadas por
id):

| Seção | Perguntas | Origem |
|---|---:|---|
| Dados complementares | 7 | prints em detalhe |
| Histórico e objetivos | 7 | prints em detalhe |
| Peso e composição corporal | 10 | prints em detalhe |
| Antecedentes e família | 6 | prints em detalhe |
| Saúde da mulher | 6 | aba nos prints |
| Hábitos e alimentação | 8 | aba nos prints |
| Sintomas atuais | 5 | aba nos prints |
| Segurança | 5 | aba nos prints |
| Medicamentos e suplementos | 5 | aba nos prints |
| Estilo de vida | 7 | aba nos prints |
| **Total** | **66** | |

Tipos de resposta: texto curto, texto longo, escolha única, múltipla
escolha (chips), sim/não e escala 0–10 (energia e estresse).

Tela na ficha do paciente (`components/AnamneseCompletaPaciente.tsx`):
abas por seção com contador respondidas/total, barra de progresso
geral, edição e salvamento no mesmo jsonb, em
`pacientes.anamnese.completa` (`versao`, `respostas` por id,
`atualizado_em`), **sem apagar os campos resumidos existentes**.
Respostas-chave (queixa, objetivo, diagnósticos/cirurgias/saúde
mental, medicamentos, suplementos, alergias, intestino/sono/atividade)
atualizam também o resumo que alimenta a Nova Análise e o relatório;
resposta vazia nunca apaga resumo já registrado.

No passo Paciente da Nova Análise, o resumo passa a mostrar também as
seções da anamnese completa com respostas e seus contadores.

## Pendências registradas

- **Link público de anamnese** para o paciente preencher (visto nos
  prints): não construído nesta etapa. Depende de decisão da
  proprietária sobre acesso, expiração do link, identificação do
  paciente e o que acontece com respostas enviadas (revisão antes de
  gravar no cadastro).
- Baixar CSV/PDF da anamnese: não construído; entra com a etapa de
  PDF/compartilhamento, se ela quiser.
- Perguntas adicionais que ela enviar depois entram na definição em
  `lib/anamnese.ts`, sem migração de banco.

## Testes

- Lógica pura fora da tela: 10 seções, 66 perguntas, ids únicos;
  limpeza de respostas (apara espaços, remove duplicadas e ids
  desconhecidos); progresso por seção; compatibilidade — preparar
  paciente preserva `anamnese.completa` e o resumo legado continua
  alimentando `resumoAnamnese` e as seções preenchidas.
- `tsc --noEmit` limpo; build de produção aprovado; rotas protegidas
  sem sessão redirecionando para o login.
- Gravação real no Supabase só o teste dela logada confirma.
