-- Waktu hapus katalog dari jam server, bukan jam perangkat admin (About #146). Klien tetap
-- mengirim deleted_at (tanda "hapus"); nilainya diganti now() saat baris pertama kali dihapus,
-- dan tidak bisa diubah lagi setelahnya kecuali dipulihkan (null).
create function public.book_catalog_server_deleted_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.deleted_at is not null then
    new.deleted_at := case when old.deleted_at is null then now() else old.deleted_at end;
  end if;
  return new;
end;
$$;
create trigger book_catalog_server_deleted_at before update of deleted_at on public.book_catalog
  for each row execute function public.book_catalog_server_deleted_at();
