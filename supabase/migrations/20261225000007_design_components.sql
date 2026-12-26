-- Komponen saya (06 §4.7, About #192): potongan rancangan yang dipakai lagi di papan lain.
-- Pribadi, seperti anggaran: salinannya di papan tim menjadi milik papan itu, bukan tautan ke sini.
create table public.design_components (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  -- {width, height, elements, files}; gambar ikut di `files`, jadi tidak bergantung papan asalnya.
  content     jsonb not null
                check (jsonb_typeof(content -> 'elements') = 'array' and octet_length(content::text) <= 500000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  unique (id, user_id)
);
create index design_components_sync_idx on public.design_components (user_id, updated_at);
create trigger design_components_set_updated_at before insert or update on public.design_components
  for each row execute function public.set_updated_at();

alter table public.design_components enable row level security;
create policy design_components_select_own on public.design_components
  for select to authenticated using (user_id = (select auth.uid()));
create policy design_components_insert_own on public.design_components
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy design_components_update_own on public.design_components
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy design_components_delete_own on public.design_components
  for delete to authenticated using (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.design_components;
