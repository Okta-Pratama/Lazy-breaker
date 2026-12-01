-- Lazy Breaker · RLS, trigger updated_at, index sync
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 10. RLS, trigger updated_at, index sync ----------
alter table public.profiles enable row level security;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create index profiles_sync_idx on public.profiles (id, updated_at);

do $$
declare
  t text;
begin
  foreach t in array array[
    'user_settings','devices','events','event_exceptions','checkins',
    'activity_types','goals','books','reading_progress','book_annotations',
    'whiteboards','whiteboard_files','boards','board_columns','cards','activity_sessions',
    'guard_apps','app_usage_daily','quota_ledger','guard_events',
    'wake_alarms','wake_logs','coach_reports'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t || '_delete_own', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
    execute format('create index %I on public.%I (user_id, updated_at)', t || '_sync_idx', t);
  end loop;
end;
$$;

-- coach_reports hanya boleh DIBUAT oleh Edge Function (service role); pengguna cukup baca & ubah status
drop policy coach_reports_insert_own on public.coach_reports;

