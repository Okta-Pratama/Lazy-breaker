-- Lazy Breaker · Fase 2 Buku: katalog bersama, admin aplikasi, perangkat pada progres baca.
-- Sumber: docs/blueprint/02-database.md §8, AllInThis/Condition.md §8.7, rencana Fase 2 Task 1.
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- Admin aplikasi ----------
-- Pengganti email admin yang di-hardcode di Insbook (audit §8.6 #3). Sengaja TANPA policy
-- INSERT/UPDATE/DELETE: baris hanya bisa dibuat lewat SQL editor / service role. Kolom
-- `profiles.is_admin` tidak dipakai karena pengguna boleh mengubah profilnya sendiri.
create table public.app_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
create policy app_admins_select_own on public.app_admins for select to authenticated
  using (user_id = (select auth.uid()));

create function public.is_app_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

-- ---------- Katalog buku bersama (pengganti tabel `books` Insbook) ----------
-- Dibaca semua pengguna yang login, ditulis hanya admin. Tidak punya user_id karena bukan
-- data pribadi. Saat pengguna menambah buku dari katalog, dibuat baris `books` miliknya
-- (source = 'insbook', external_url) sehingga progres & anotasi tetap pribadi.
create table public.book_catalog (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(btrim(title)) > 0),
  author        text,
  language      text not null default 'id',
  format        text not null default 'pdf' check (format in ('epub','pdf')),
  external_url  text not null check (external_url ~* '^https?://'),
  cover_url     text check (cover_url is null or cover_url ~* '^https?://'),
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);
alter table public.book_catalog enable row level security;
create policy book_catalog_select on public.book_catalog for select to authenticated
  using (deleted_at is null or (select public.is_app_admin()));
create policy book_catalog_insert_admin on public.book_catalog for insert to authenticated
  with check ((select public.is_app_admin()));
create policy book_catalog_update_admin on public.book_catalog for update to authenticated
  using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
create policy book_catalog_delete_admin on public.book_catalog for delete to authenticated
  using ((select public.is_app_admin()));
create trigger book_catalog_set_updated_at before insert or update on public.book_catalog
  for each row execute function public.set_updated_at();
create index book_catalog_title_idx on public.book_catalog (lower(title)) where deleted_at is null;

-- ---------- Perangkat terakhir yang membaca ----------
-- Untuk tawaran "Lanjutkan dari halaman 120 (dibaca di Windows)" (07 §3.3): perangkat lain
-- perlu tahu siapa yang terakhir menulis progres. Null untuk data lama.
alter table public.reading_progress add column device_id uuid;
alter table public.reading_progress
  add constraint reading_progress_device_fk foreign key (device_id, user_id)
  references public.devices(id, user_id) on delete set null (device_id);

-- ---------- Batas bucket buku ----------
-- 07 §3.1: maks 100 MB, EPUB/PDF. Klien selalu mengirim content-type yang benar.
-- Catatan: batas global project (Supabase Free = 50 MB) tetap berlaku di atas batas bucket.
update storage.buckets
  set file_size_limit = 104857600,
      allowed_mime_types = array['application/pdf', 'application/epub+zip']
  where id = 'book-files';
update storage.buckets
  set file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'book-covers';
