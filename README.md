# NutriExpert — Nutrição Funcional

Sistema web do NutriExpert, construído de forma independente:
o código fica neste repositório (GitHub), o banco de dados e o login
ficam no Supabase e a publicação (link público) fica na Vercel.
Tudo nas contas da proprietária do sistema.

> Seus exames, com o seu olhar funcional

## O que existe hoje — Módulo 1

- **Tela de login** (`/login`) em verde, com e-mail e senha,
  mostrar/ocultar senha e mensagens de erro em português.
  O login é feito pelo Supabase Auth, então cada pessoa autorizada
  entra com o seu próprio e-mail e senha.
- **Dashboard** (`/dashboard`) protegido: sem login, a pessoa é
  devolvida para a tela de login. Com login, vê o menu lateral
  (Dashboard, Pacientes, Bibliotecas, Estoque, Configurações,
  Tutorial e Sair), a busca e os cartões de resumo começando em zero.
- **Páginas dos próximos módulos** (Pacientes, Bibliotecas, Estoque,
  Configurações e Tutorial) mostram um aviso honesto de
  "módulo em construção" — ainda sem funcionalidades nem dados falsos.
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
  pacientes/          página "em construção" (próxima etapa)
  bibliotecas/        página "em construção" (próxima etapa)
  estoque/            página "em construção" (próxima etapa)
  configuracoes/      página "em construção" (próxima etapa)
  tutorial/           página "em construção" (próxima etapa)
components/
  MenuLateral.tsx     menu verde + botão Sair
  PaginaInterna.tsx   moldura das páginas internas (confere a sessão)
  ModuloEmConstrucao.tsx  aviso dos módulos futuros
  Icones.tsx          ícones desenhados em código (folha, cápsula, frasco)
lib/supabase/
  client.ts           conexão com o Supabase no navegador
  server.ts           conexão com o Supabase no servidor
  middleware.ts       proteção das rotas internas
middleware.ts         liga a proteção de rotas ao Next.js
```

Tecnologia: Next.js (App Router) + TypeScript + Supabase Auth.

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
