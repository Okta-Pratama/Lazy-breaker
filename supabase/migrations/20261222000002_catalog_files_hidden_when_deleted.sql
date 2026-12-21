-- File & sampul katalog yang bukunya sudah dihapus admin (soft delete) tidak bisa lagi dibaca
-- pengguna biasa (About #148). Nama objek = `catalog/<id katalog>.<ekstensi>`, jadi baris
-- katalognya dicari dari nama file. Admin tetap bisa membaca semuanya (unggah ulang, bersih-bersih).
create function public.catalog_object_active(object_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.book_catalog c
    where c.deleted_at is null
      and c.id::text = split_part(storage.filename(object_name), '.', 1)
  );
$$;
revoke all on function public.catalog_object_active(text) from public, anon;
grant execute on function public.catalog_object_active(text) to authenticated;

drop policy "lb_catalog_objects_select" on storage.objects;
create policy "lb_catalog_objects_select" on storage.objects for select to authenticated
  using (bucket_id in ('book-files','book-covers')
         and (storage.foldername(name))[1] = 'catalog'
         and ((select public.is_app_admin()) or public.catalog_object_active(name)));
