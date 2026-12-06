-- Lazy Breaker · Fase 2: buku hanya dari katalog yang diunggah admin (About #62–#64).
-- Katalog berisi file di Storage (bukan tautan luar), perubahan katalog butuh admin yang baru
-- memasukkan password, dan baris `books` pengguna wajib menunjuk ke katalog.
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- Admin yang baru memasukkan password (15 menit) ----------
-- Seperti middleware `password.confirm` Laravel, tetapi dijaga database: klaim `amr` di JWT
-- Supabase mencatat kapan sesi ini dibuat dengan password. Aplikasi meminta password lagi
-- (masuk ulang) sebelum mengubah katalog, sehingga HP admin yang dipinjam orang lain tetap aman.
create function public.is_confirmed_app_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_app_admin() and exists (
    select 1
    from jsonb_array_elements(
      case when jsonb_typeof((select auth.jwt()) -> 'amr') = 'array'
        then (select auth.jwt()) -> 'amr' else '[]'::jsonb end
    ) as claim
    where claim ->> 'method' = 'password'
      -- CASE menjamin cast hanya untuk angka (urutan evaluasi AND tidak dijamin Postgres).
      and case when jsonb_typeof(claim -> 'timestamp') = 'number'
        then (claim ->> 'timestamp')::numeric >= extract(epoch from now()) - 15 * 60
        else false end
  );
$$;
revoke all on function public.is_confirmed_app_admin() from public, anon;
grant execute on function public.is_confirmed_app_admin() to authenticated;

-- ---------- Katalog: file di Storage, bukan tautan luar ----------
-- File: bucket `book-files`, sampul: bucket `book-covers`, keduanya di folder `catalog/`.
-- Bucket lama dipakai ulang supaya batas sampul (5 MB, hanya gambar) tetap terpisah.
alter table public.book_catalog
  drop column external_url,
  drop column cover_url,
  add column file_path       text not null,
  add column cover_path      text,
  add column file_size_bytes bigint not null check (file_size_bytes > 0),
  add column total_pages     integer check (total_pages > 0);

-- Siapa yang mengunggah: selalu diisi server dan tidak bisa diganti dari aplikasi.
alter table public.book_catalog alter column created_by set default auth.uid();
create function public.book_catalog_keep_creator()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce((select auth.uid()), new.created_by);
  else
    new.created_by := old.created_by;
  end if;
  return new;
end;
$$;
create trigger book_catalog_keep_creator before insert or update on public.book_catalog
  for each row execute function public.book_catalog_keep_creator();

-- Batas yang sama dengan skema Zod (`packages/core/src/schemas/online.ts`), supaya baris dari
-- SQL Editor tidak diam-diam hilang dari katalog karena gagal divalidasi aplikasi.
alter table public.book_catalog
  add constraint book_catalog_title_length check (length(title) <= 300),
  add constraint book_catalog_author_length check (author is null or length(author) <= 200);
alter table public.book_catalog
  add constraint book_catalog_file_path_check
    check (file_path = 'catalog/' || id::text || '.' || format),
  add constraint book_catalog_cover_path_check
    check (cover_path is null or cover_path = 'catalog/' || id::text || '.jpg');

drop policy book_catalog_insert_admin on public.book_catalog;
drop policy book_catalog_update_admin on public.book_catalog;
drop policy book_catalog_delete_admin on public.book_catalog;
create policy book_catalog_insert_admin on public.book_catalog for insert to authenticated
  with check ((select public.is_confirmed_app_admin()));
create policy book_catalog_update_admin on public.book_catalog for update to authenticated
  using ((select public.is_confirmed_app_admin()))
  with check ((select public.is_confirmed_app_admin()));
create policy book_catalog_delete_admin on public.book_catalog for delete to authenticated
  using ((select public.is_confirmed_app_admin()));

-- ---------- Buku pengguna: selalu dari katalog ----------
-- Data file disalin dari katalog supaya buku tetap bisa dibuka offline (katalog tidak ikut
-- sync engine). Katalog dihapus admin secara soft delete, jadi `restrict` tidak menghalangi.
alter table public.books drop constraint books_has_content;
alter table public.books drop constraint books_source_check;
alter table public.books drop column external_url;
alter table public.books alter column source set default 'catalog';
alter table public.books add constraint books_source_check check (source = 'catalog');
alter table public.books alter column file_path set not null;
alter table public.books
  add column catalog_id uuid not null references public.book_catalog(id) on delete restrict;
alter table public.books
  add constraint books_catalog_file_check
    check (file_path like 'catalog/%' and (cover_path is null or cover_path like 'catalog/%'));
create index books_catalog_idx on public.books (catalog_id);

-- ---------- Storage ----------
-- Pengguna tidak lagi mengunggah buku/sampul sendiri. Folder pribadi di bucket buku tetap bisa
-- dibaca & dihapus (policy select/delete lama) untuk membersihkan file lama.
drop policy "lb_own_objects_insert" on storage.objects;
drop policy "lb_own_objects_update" on storage.objects;
create policy "lb_own_objects_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('whiteboard-files','avatars')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lb_own_objects_update" on storage.objects for update to authenticated
  using (bucket_id in ('whiteboard-files','avatars')
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "lb_catalog_objects_select" on storage.objects for select to authenticated
  using (bucket_id in ('book-files','book-covers')
         and (storage.foldername(name))[1] = 'catalog');
create policy "lb_catalog_objects_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('book-files','book-covers')
              and (storage.foldername(name))[1] = 'catalog'
              and (select public.is_confirmed_app_admin()));
create policy "lb_catalog_objects_update" on storage.objects for update to authenticated
  using (bucket_id in ('book-files','book-covers')
         and (storage.foldername(name))[1] = 'catalog'
         and (select public.is_confirmed_app_admin()));
create policy "lb_catalog_objects_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('book-files','book-covers')
         and (storage.foldername(name))[1] = 'catalog'
         and (select public.is_confirmed_app_admin()));

-- Batas unggah Supabase Free = 50 MB per file (About #63).
update storage.buckets set file_size_limit = 52428800 where id = 'book-files';
