-- Pembersih file yatim di Storage (About #49, #151).
-- `storage_orphans()` menentukan file mana yang tidak lagi dipakai; Edge Function `storage-cleanup`
-- (service role) yang menghapusnya lewat Storage API, karena Supabase menolak DELETE langsung ke
-- storage.objects. pg_cron memicu fungsi itu seminggu sekali.
--
-- Yatim = umur file > masa tenggang DAN tidak ditunjuk baris hidup (atau barisnya sudah dihapus
-- lebih lama dari masa tenggang). Masa tenggang melindungi unggahan yang barisnya belum tersinkron
-- dan memberi waktu memulihkan data yang terhapus.
--
-- URL fungsi & rahasia cron di Vault (bukan di migration):
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1/storage-cleanup', 'storage_cleanup_function_url');
--   select vault.create_secret('<rahasia acak>', 'storage_cleanup_cron_secret');
-- Rahasia yang sama dipasang sebagai secret Edge Function `STORAGE_CLEANUP_CRON_SECRET`.

create function public.storage_orphans(
  p_grace interval default interval '30 days',
  p_limit integer default 500)
returns table (bucket_id text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name
  from storage.objects o
  where o.bucket_id in ('book-files', 'book-covers', 'whiteboard-files', 'avatars')
    -- Masa tenggang minimal 1 hari, apa pun yang dikirim pemanggil.
    and coalesce(o.updated_at, o.created_at) < now() - greatest(p_grace, interval '1 day')
    and not case
      when o.bucket_id in ('book-files', 'book-covers')
           and (storage.foldername(o.name))[1] = 'catalog' then exists (
        select 1 from public.book_catalog c
        where c.id::text = split_part(storage.filename(o.name), '.', 1)
          and (c.deleted_at is null or c.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'book-files' then exists (
        select 1 from public.books b
        where b.file_path = o.name
          and (b.deleted_at is null or b.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'book-covers' then exists (
        select 1 from public.books b
        where b.cover_path = o.name
          and (b.deleted_at is null or b.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'whiteboard-files' then exists (
        select 1 from public.whiteboards w
        where (w.scene_path = o.name or w.thumbnail_path = o.name)
          and (w.deleted_at is null or w.deleted_at > now() - greatest(p_grace, interval '1 day')))
        or exists (
        select 1 from public.whiteboard_files f
        where f.storage_path = o.name
          and (f.deleted_at is null or f.deleted_at > now() - greatest(p_grace, interval '1 day')))
      when o.bucket_id = 'avatars' then exists (
        select 1 from public.profiles p where p.avatar_path = o.name)
      else true
    end
  order by o.created_at
  limit greatest(1, least(coalesce(p_limit, 500), 1000));
$$;

comment on function public.storage_orphans(interval, integer) is
  'Daftar file Storage yang tidak lagi dipakai (hanya service role; dihapus oleh Edge Function storage-cleanup).';

revoke all on function public.storage_orphans(interval, integer) from public, anon, authenticated;
grant execute on function public.storage_orphans(interval, integer) to service_role;

create function public.storage_cleanup_tick()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  function_url text;
  cron_secret text;
  request_id bigint;
begin
  select decrypted_secret into function_url
    from vault.decrypted_secrets where name = 'storage_cleanup_function_url';
  select decrypted_secret into cron_secret
    from vault.decrypted_secrets where name = 'storage_cleanup_cron_secret';
  if function_url is null or cron_secret is null then
    return null;
  end if;

  select net.http_post(
    url := function_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', cron_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) into request_id;
  return request_id;
end;
$$;

comment on function public.storage_cleanup_tick() is
  'Dipanggil pg_cron tiap Minggu 03:15 UTC: POST ke Edge Function storage-cleanup dengan rahasia dari Vault.';

revoke all on function public.storage_cleanup_tick() from public, anon, authenticated;

select cron.schedule('storage-cleanup', '15 3 * * 0', $$select public.storage_cleanup_tick()$$);
