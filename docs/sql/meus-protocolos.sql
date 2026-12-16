-- NutriExpert — Meus Protocolos (Etapa 10)
-- Schema das tabelas de protocolos personalizados e favoritos.
-- Já aplicado e confirmado no Supabase da proprietária em 15/12/2026;
-- este arquivo versiona o schema no repositório dela. É idempotente:
-- rodar de novo não apaga dados nem duplica policies.
--
-- Segurança: RLS ligada nas duas tabelas. Cada usuária autenticada só
-- lê, cria, edita e exclui os próprios registros (user_id = auth.uid()).

create table if not exists public.meus_protocolos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('oral', 'injetavel', 'peptideo')),
  objetivo text,
  duracao text,
  forma text,
  -- Composição: [{ "nome": "...", "dose": "...", "via": "...",
  --                "frequencia": "...", "ativo_id": "..." | null }]
  -- ativo_id liga à apresentação da biblioteca quando ela escolhe a
  -- sugestão; null = ativo escrito em texto livre.
  ativos jsonb not null default '[]'::jsonb,
  modo_uso text,
  descricao text,
  contraindicacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.meus_protocolos enable row level security;

drop policy if exists "meus_protocolos_select_proprio" on public.meus_protocolos;
create policy "meus_protocolos_select_proprio"
  on public.meus_protocolos for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "meus_protocolos_insert_proprio" on public.meus_protocolos;
create policy "meus_protocolos_insert_proprio"
  on public.meus_protocolos for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "meus_protocolos_update_proprio" on public.meus_protocolos;
create policy "meus_protocolos_update_proprio"
  on public.meus_protocolos for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "meus_protocolos_delete_proprio" on public.meus_protocolos;
create policy "meus_protocolos_delete_proprio"
  on public.meus_protocolos for delete
  to authenticated
  using (user_id = auth.uid());

create table if not exists public.protocolos_favoritos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- ID do protocolo oficial na base versionada (data/protocolos.json).
  protocolo_id text not null,
  -- Categoria do protocolo oficial: oral | injetavel | peptideo.
  categoria text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, protocolo_id)
);

alter table public.protocolos_favoritos enable row level security;

drop policy if exists "protocolos_favoritos_select_proprio" on public.protocolos_favoritos;
create policy "protocolos_favoritos_select_proprio"
  on public.protocolos_favoritos for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "protocolos_favoritos_insert_proprio" on public.protocolos_favoritos;
create policy "protocolos_favoritos_insert_proprio"
  on public.protocolos_favoritos for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "protocolos_favoritos_delete_proprio" on public.protocolos_favoritos;
create policy "protocolos_favoritos_delete_proprio"
  on public.protocolos_favoritos for delete
  to authenticated
  using (user_id = auth.uid());

-- Privilégios de tabela (necessários além das policies RLS; sem isto a página
-- mostra "permission denied for table"). Aplicado em 15/12/2026.
grant select, insert, update, delete on public.meus_protocolos to authenticated;
grant select, insert, delete on public.protocolos_favoritos to authenticated;
