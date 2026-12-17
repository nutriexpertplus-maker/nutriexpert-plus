-- NutriExpert — Link público de anamnese
-- Schema da tabela de links que o paciente preenche sem login.
-- Já aplicado e confirmado no Supabase da proprietária; este arquivo
-- versiona o schema no repositório dela. É idempotente: rodar de novo
-- não apaga dados nem duplica policies.
--
-- Segurança:
-- - o token do link é aleatório forte (32 bytes) e só o hash SHA-256
--   fica salvo (token_hash); o token em si só aparece na URL que a
--   profissional copia/compartilha;
-- - validade de 7 dias (expires_at) e uso único (used_at/status);
-- - RLS ligada: cada usuária autenticada só lê e altera os próprios
--   links; o paciente sem login não acessa a tabela — quem lê/grava
--   por ele é a API no servidor, com a chave de serviço, depois de
--   validar o token pelo hash;
-- - respostas recebidas ficam pendentes de revisão (status
--   'respondido'); só entram na ficha quando a profissional aplica
--   (status 'aplicado') ou são descartadas (status 'descartado');
--   link cancelado antes da resposta vira 'revogado'.

create table if not exists public.anamnese_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  respostas jsonb,
  status text not null default 'aguardando',
  created_at timestamptz not null default now()
);

alter table public.anamnese_links enable row level security;

drop policy if exists "anamnese_links_select_proprio" on public.anamnese_links;
create policy "anamnese_links_select_proprio"
  on public.anamnese_links for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "anamnese_links_insert_proprio" on public.anamnese_links;
create policy "anamnese_links_insert_proprio"
  on public.anamnese_links for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "anamnese_links_update_proprio" on public.anamnese_links;
create policy "anamnese_links_update_proprio"
  on public.anamnese_links for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "anamnese_links_delete_proprio" on public.anamnese_links;
create policy "anamnese_links_delete_proprio"
  on public.anamnese_links for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.anamnese_links to authenticated;
