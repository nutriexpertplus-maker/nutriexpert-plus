# Link público de anamnese

Data: 17/12/2026. Commit local, sem push/deploy neste passo.

## O que a proprietária pediu

Link simples e funcional, como o que ela testou: a profissional gera,
o paciente preenche sem login e as respostas voltam para revisão.
Era a pendência registrada na anamnese completa; a decisão dela
liberou a construção.

## Como funciona

**Para a profissional** (ficha do paciente, seção "Enviar anamnese ao
paciente"):

1. **Gerar link de anamnese** cria um link único com validade de
   7 dias e uso único. O link aparece uma única vez, com botões
   Copiar, WhatsApp e E-mail — o sistema não envia nada sozinho, só
   abre a conversa/mensagem pronta para ela conferir e enviar.
2. A lista de links mostra status (aguardando, respondido aguardando
   revisão, aplicado, descartado, revogado, expirado), data de
   geração, validade e data da resposta. Link aguardando pode ser
   **revogado**.
3. Resposta recebida aparece como pendente, com as respostas
   agrupadas por seção para **revisar**. **Aplicar à anamnese**
   mescla em `pacientes.anamnese.completa` sem apagar respostas
   anteriores não respondidas no link e atualiza o resumo que
   alimenta Nova Análise e relatório. **Descartar** pede confirmação.
   Nada entra na ficha sem ela aplicar.

**Para o paciente** (`/anamnese/[token]`, sem login, mobile):

- Saudação só com o primeiro nome, as mesmas 66 perguntas em
  10 seções da ficha, progresso, navegação Anterior/Próxima e abas.
- Rascunho salvo no navegador do aparelho até o envio.
- Enviar grava as respostas, encerra o link (uso único) e mostra
  agradecimento. Link expirado, usado, revogado ou inválido mostra
  mensagem honesta, sem vazar nome nem dado algum.

## Segurança

- Token aleatório de 32 bytes (base64url, 43 caracteres); no banco
  fica só o hash SHA-256 (`anamnese_links.token_hash`, único). Link
  perdido se resolve gerando outro e revogando o anterior — o sistema
  não tem como mostrar o token de novo.
- API pública `app/api/anamnese/[token]` valida formato, hash,
  validade e uso único no servidor. Gravação em atualização
  condicionada (só se continua aguardando, sem uso e dentro da
  validade), então envio duplicado simultâneo não grava duas vezes.
- `SUPABASE_SERVICE_ROLE_KEY` usada somente no servidor
  (`lib/anamnese-link-server.ts`), nunca exposta ao navegador; token
  nunca registrado em log.
- Respostas validadas contra as perguntas conhecidas: campo extra,
  tipo errado, opção fora da lista, escala fora de 0–10 e texto
  gigante rejeitam o envio; corpo limitado a 128 KB.
- Middleware libera somente `/anamnese/*` e `/api/anamnese/*` sem
  login; demais rotas internas seguem protegidas (Nova Análise e
  análises entraram explicitamente na lista de protegidas).
- RLS na tabela: cada usuária só vê e altera os próprios links.
  Schema versionado em `docs/sql/anamnese-links.sql` (tabela já
  criada e confirmada no Supabase da proprietária).

## Arquivos

- `lib/anamnese-link.ts` — lógica pura: token, hash, validade,
  situação do link, validação das respostas, mescla e resumo derivado.
- `lib/anamnese-link-server.ts` — cliente de serviço, só servidor.
- `lib/anamnese-link-dados.ts` — lado da profissional autenticada:
  listar, gerar, revogar, aplicar, descartar.
- `app/api/anamnese/[token]/route.ts` — API pública GET/POST.
- `app/anamnese/[token]/page.tsx` + `components/AnamnesePublica.tsx`
  — página pública verde, mobile, `noindex`.
- `components/AnamneseLinkPaciente.tsx` — gerar/compartilhar/revogar/
  revisar na ficha. `components/PerguntasAnamnese.tsx` — perguntas
  compartilhadas entre ficha e página pública (mesmo questionário).

## Testes

- Lógica pura fora da tela: formato/entropia do token, hash
  determinístico e distinto por token, expiração em 7 dias, situação
  (aguardando/expirado/respondido/revogado/aplicado), validação
  (campo extra, opção inválida, escala, texto longo, vazio), mescla
  preservando não respondidas e resumo derivado.
- `tsc --noEmit` limpo; build de produção aprovado com as rotas
  novas; servidor local com `/login` 200, rotas internas
  redirecionando sem sessão e página/API públicas respondendo com
  token inválido sem vazar dados.
- Fluxo real (gerar → paciente responder → revisar/aplicar no
  Supabase dela) só o teste da proprietária logada confirma,
  declarado. Nenhuma etapa concluída sem o teste dela.
