# Etapa 10 — Meus Protocolos (personalizados e favoritos)

Pedido da Lucimar em 15/12/2026, com prints de referência funcional:
"Agora precisamos criar o MEUS PROTOCOLOS. Onde podemos montar nosso
próprio protocolo." Construído no padrão visual verde do NutriExpert,
sem copiar conteúdo de outro sistema.

## O que entrou

- **Aba Meus Protocolos funcional** na Biblioteca de Protocolos, com as
  seções **Personalizados (contador)** e **Favoritos (contador)**,
  estados vazios honestos e botão **"+ Novo protocolo"**. O contador da
  aba mostra quantos protocolos personalizados ela tem.
- **Formulário "Novo protocolo personalizado"** (modal, verde): Nome*
  obrigatório, Tipo (Suplementação Oral / Injetáveis / Peptídeos),
  Objetivo, Duração, Forma, **Ativos/Doses** com linhas
  Nome/Dose/Via/Frequência, botão **Adicionar** e remover linha, Modo de
  uso, Descrição/observações, Contraindicações (separe por vírgula),
  Cancelar/Salvar. Validação em pt-BR; erro do Supabase aparece na tela
  sem travar nem perder o que foi digitado.
- **Sugestões da biblioteca**: ao digitar o nome do ativo, o formulário
  sugere apresentações da biblioteca (nome + apresentação + dose típica
  da ficha, só como referência — nada é preenchido sozinho). Escolher
  uma sugestão guarda o `ativo_id` e liga o item à ficha do ativo;
  texto livre continua permitido. Editar o nome depois de escolher solta
  o vínculo, para o link nunca apontar para ativo diferente do escrito.
- **Salvar / editar / excluir** personalizados no Supabase dela, pelo
  cliente autenticado com RLS (cada usuária só vê os próprios). Lista em
  cards com tipo, objetivo, ativos e duração; **página completa** em
  `/bibliotecas/protocolos/meus/[id]` com composição ligada às fichas
  quando há `ativo_id`; editar reabre o formulário preenchido; excluir
  pede confirmação.
- **Favoritos**: estrela nos cards das abas Suplementação Oral,
  Injetáveis e Peptídeos e na página do protocolo oficial; grava/remove
  em `protocolos_favoritos`. A seção Favoritos lista os protocolos
  favoritados com link para a página oficial e estrela para remover.
  Favorito apontando para protocolo que saiu da biblioteca aparece como
  "não encontrado", sem link falso.
- **Prescrever segue desabilitado** com aviso honesto, também nos
  personalizados (prescrição para pacientes é etapa futura).

## Dados (Supabase da proprietária)

Tabelas criadas e confirmadas antes desta etapa; schema versionado em
`docs/sql/meus-protocolos.sql` (idempotente):

- `public.meus_protocolos`: `id` uuid, `user_id` (default `auth.uid()`),
  `nome`, `tipo` (`oral`/`injetavel`/`peptideo`), `objetivo`, `duracao`,
  `forma`, `ativos` jsonb (`[{nome, dose, via, frequencia, ativo_id}]`),
  `modo_uso`, `descricao`, `contraindicacoes`, `created_at`,
  `updated_at`. RLS com 4 policies próprias (select/insert/update/delete).
- `public.protocolos_favoritos`: `user_id`, `protocolo_id` (ID do
  protocolo oficial na base versionada), `categoria`, `created_at`,
  PK (`user_id`, `protocolo_id`). RLS com 3 policies próprias.

Nenhum segredo no código: o navegador usa só as variáveis públicas
`NEXT_PUBLIC_*` já existentes, com a sessão dela. Os protocolos oficiais
(205 orais, 23 injetáveis, 18 peptídeos) e os ativos não mudaram;
personalizados e favoritos vivem só no banco dela, fora da base
versionada.

## Arquivos

- `lib/meus-protocolos.ts` — tipos, validação do formulário, sugestões
  da biblioteca e lista de contraindicações (lógica pura, testável).
- `lib/meus-protocolos-dados.ts` — leitura/gravação nas duas tabelas
  pelo cliente autenticado; erros sobem com a mensagem do Supabase.
- `components/MeusProtocolos.tsx` — aba com Personalizados e Favoritos.
- `components/FormularioMeuProtocolo.tsx` — modal de criar/editar.
- `components/DetalheMeuProtocolo.tsx` +
  `app/bibliotecas/protocolos/meus/[id]/page.tsx` — página completa.
- `components/BotaoFavorito.tsx` — estrela (cards e página oficial).
- `components/BibliotecaProtocolos.tsx` — aba Meus ligada, estrela nos
  cards, contador da aba; `app/bibliotecas/protocolos/[id]/page.tsx`
  ganhou a estrela com rótulo.

## Testes

- `tsc --noEmit` limpo e **build de produção aprovado**.
- Lógica pura testada fora da tela: validação (nome obrigatório, tipo
  válido, linha com dose sem nome), preparação para salvar (linhas
  vazias fora, textos aparados), sugestões (nome/apelido, sem acento) e
  contraindicações em lista.
- Contagens oficiais conferidas: **205 / 23 / 18** intactas.
- Servidor local sem sessão: `/login` responde e as rotas da biblioteca
  e do detalhe personalizado redirecionam para o login.
- **Não testado sem a sessão dela** (declarado, sem inventar): gravar,
  editar, excluir e favoritar de verdade no Supabase, e a RLS com a
  conta dela. Isso só o teste dela logada confirma — roteiro abaixo.

## Roteiro curto de teste (logada)

1. Biblioteca de Protocolos → aba **Meus Protocolos**: seções
   Personalizados e Favoritos vazias, com os contadores.
2. **+ Novo protocolo**: tentar salvar sem nome (deve avisar); preencher
   nome e tipo, digitar "mag" num ativo e escolher a sugestão; adicionar
   outra linha em texto livre; salvar e ver o card em Personalizados.
3. Abrir o protocolo criado: ativo escolhido clicável para a ficha,
   texto livre sem link, Prescrever desativado. Editar, salvar de novo.
4. Numa aba oficial (ex.: Suplementação Oral), tocar na **estrela** de
   um card e conferir o protocolo na seção Favoritos; desfavoritar.
5. Excluir o protocolo de teste (pede confirmação) e conferir Oral
   **205**, Injetáveis **23**, Peptídeos **18** e o **Sair**.
