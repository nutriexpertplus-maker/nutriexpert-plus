-- NutriExpert — Fase B da Nova Análise (pacientes, anamnese, análises)
-- Schema das tabelas de pacientes, análises e resultados lançados.
-- Já aplicado e confirmado no Supabase da proprietária; este arquivo
-- versiona o schema no repositório dela. É idempotente: rodar de novo
-- não apaga dados nem duplica policies.
--
-- Segurança: RLS ligada nas três tabelas. Cada usuária autenticada só
-- lê, cria, edita e exclui os próprios registros (user_id = auth.uid()).
-- Dado de paciente não sai do Supabase da proprietária.

create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null,
  data_nascimento date,
  sexo text,
  telefone text,
  email text,
  observacoes text,
  -- Anamnese resumida estruturada:
  -- { "queixas_principais": "...", "historia_clinica": "...",
  --   "medicamentos_em_uso": "...", "suplementos_em_uso": "...",
  --   "alergias": "...", "habitos_sono_intestino": "...",
  --   "objetivo": "..." }
  anamnese jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pacientes enable row level security;

drop policy if exists "pacientes_select_proprio" on public.pacientes;
create policy "pacientes_select_proprio"
  on public.pacientes for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "pacientes_insert_proprio" on public.pacientes;
create policy "pacientes_insert_proprio"
  on public.pacientes for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "pacientes_update_proprio" on public.pacientes;
create policy "pacientes_update_proprio"
  on public.pacientes for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "pacientes_delete_proprio" on public.pacientes;
create policy "pacientes_delete_proprio"
  on public.pacientes for delete
  to authenticated
  using (user_id = auth.uid());

create table if not exists public.analises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  data_coleta date,
  laboratorio text,
  -- Serviços escolhidos no passo 1: exame | plano | injetavel | peptideos
  servicos text[] not null default '{}',
  -- rascunho | concluido
  status text not null default 'rascunho',
  relatorio_texto text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.analises enable row level security;

drop policy if exists "analises_select_proprio" on public.analises;
create policy "analises_select_proprio"
  on public.analises for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "analises_insert_proprio" on public.analises;
create policy "analises_insert_proprio"
  on public.analises for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "analises_update_proprio" on public.analises;
create policy "analises_update_proprio"
  on public.analises for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "analises_delete_proprio" on public.analises;
create policy "analises_delete_proprio"
  on public.analises for delete
  to authenticated
  using (user_id = auth.uid());

create table if not exists public.analise_resultados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  analise_id uuid not null references public.analises (id) on delete cascade,
  -- ID do marcador na base versionada (data/marcadores.json, 92 marcadores).
  marcador_id text not null,
  valor numeric,
  valor_texto text,
  unidade text,
  created_at timestamptz not null default now()
);

alter table public.analise_resultados enable row level security;

drop policy if exists "analise_resultados_select_proprio" on public.analise_resultados;
create policy "analise_resultados_select_proprio"
  on public.analise_resultados for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "analise_resultados_insert_proprio" on public.analise_resultados;
create policy "analise_resultados_insert_proprio"
  on public.analise_resultados for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "analise_resultados_update_proprio" on public.analise_resultados;
create policy "analise_resultados_update_proprio"
  on public.analise_resultados for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "analise_resultados_delete_proprio" on public.analise_resultados;
create policy "analise_resultados_delete_proprio"
  on public.analise_resultados for delete
  to authenticated
  using (user_id = auth.uid());

-- Privilégios de tabela (necessários além das policies RLS; sem isto a
-- página mostra "permission denied for table", como na Etapa 10).
grant select, insert, update, delete on public.pacientes to authenticated;
grant select, insert, update, delete on public.analises to authenticated;
grant select, insert, update, delete on public.analise_resultados to authenticated;
