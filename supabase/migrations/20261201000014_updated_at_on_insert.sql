-- Lazy Breaker · updated_at selalu diisi server, juga saat INSERT.
--
-- Sebelumnya trigger set_updated_at hanya `before update`. Baris yang dibuat offline lalu di-push
-- (upsert = INSERT) menyimpan updated_at dari jam perangkat. Perangkat lain menarik dengan cursor
-- `updated_at > terakhir`, sehingga baris "lama" itu tidak pernah terlihat. 01-arsitektur §4.4:
-- LWW berdasarkan updated_at SERVER.

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before insert or update on public.profiles
  for each row execute function public.set_updated_at();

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
    execute format('drop trigger if exists %I on public.%I', t || '_set_updated_at', t);
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t);
  end loop;
end;
$$;
