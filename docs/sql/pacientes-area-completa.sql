-- PROPOSTO, AINDA NÃO EXECUTADO — aguardando aprovação da Lucimar.
-- Tabelas próprias para prontuário, prescrições e solicitações.
-- Hoje esses registros vivem em pacientes.anamnese (jsonb); quando
-- ela aprovar, executar no SQL Editor do Supabase dela e migrar os
-- arrays do jsonb para estas tabelas, sem perder registros.

create table if not exists public.prontuario_evolucoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  analise_id uuid references public.analises(id) on delete set null,
  data_consulta date not null,
  antropometria jsonb not null default '{}'::jsonb,
  sintomas_queixas text,
  exame_fisico text,
  diagnostico_nutricional text,
  plano_tratamento text,
  plano_alimentar text,
  suplementacao_prescrita text,
  orientacoes_gerais text,
  data_retorno date,
  observacoes_retorno text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.prescricoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  analise_id uuid references public.analises(id) on delete set null,
  titulo text not null,
  data date not null default current_date,
  origem text not null default 'manual',
  status text not null default 'rascunho',
  texto text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.solicitacoes_exames (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  titulo text not null,
  data date not null default current_date,
  painel text,
  exames jsonb not null default '[]'::jsonb,
  observacoes text,
  status text not null default 'rascunho',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.prontuario_evolucoes enable row level security;
alter table public.prescricoes enable row level security;
alter table public.solicitacoes_exames enable row level security;
drop policy if exists "evolucoes_own" on public.prontuario_evolucoes;
create policy "evolucoes_own" on public.prontuario_evolucoes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "prescricoes_own" on public.prescricoes;
create policy "prescricoes_own" on public.prescricoes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "solicitacoes_own" on public.solicitacoes_exames;
create policy "solicitacoes_own" on public.solicitacoes_exames
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.prontuario_evolucoes to authenticated;
grant select, insert, update, delete on public.prescricoes to authenticated;
grant select, insert, update, delete on public.solicitacoes_exames to authenticated;
