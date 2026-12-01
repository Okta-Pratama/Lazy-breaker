-- Lazy Breaker · Storage (bucket privat)
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 13. Storage (bucket privat, folder pertama = user id) ----------
insert into storage.buckets (id, name, public) values
  ('book-files',       'book-files',       false),
  ('book-covers',      'book-covers',      false),
  ('whiteboard-files', 'whiteboard-files', false),
  ('avatars',          'avatars',          false)
on conflict (id) do nothing;

create policy "lb_own_objects_select" on storage.objects for select to authenticated
  using (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lb_own_objects_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lb_own_objects_update" on storage.objects for update to authenticated
  using (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lb_own_objects_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('book-files','book-covers','whiteboard-files','avatars')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
