-- Fase 9: AI Coach (04 §7).
-- 1) Kolom `wins` & `patterns` dari keluaran AI (sebelumnya hanya summary + suggestions).
-- 2) pg_cron per jam memanggil Edge Function `coach-weekly`; fungsi itu sendiri yang memilih
--    pengguna yang hari & jam laporannya (zona waktu masing-masing) sudah tiba.
--
-- URL fungsi dan rahasia cron disimpan di Supabase Vault (terenkripsi), bukan di migration:
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1/coach-weekly', 'coach_function_url');
--   select vault.create_secret('<rahasia acak>', 'coach_cron_secret');
-- Rahasia yang sama dipasang sebagai secret Edge Function `COACH_CRON_SECRET`.
-- Selama Vault belum diisi, putaran cron tidak melakukan apa-apa (tombol manual tetap jalan).

alter table public.coach_reports
  add column wins jsonb not null default '[]'::jsonb,
  add column patterns jsonb not null default '[]'::jsonb,
  add constraint coach_reports_wins_array check (jsonb_typeof(wins) = 'array'),
  add constraint coach_reports_patterns_array check (jsonb_typeof(patterns) = 'array');

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.coach_weekly_tick()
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
    from vault.decrypted_secrets where name = 'coach_function_url';
  select decrypted_secret into cron_secret
    from vault.decrypted_secrets where name = 'coach_cron_secret';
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

comment on function public.coach_weekly_tick() is
  'Dipanggil pg_cron tiap jam: POST ke Edge Function coach-weekly dengan rahasia dari Vault.';

-- Hanya pg_cron (postgres) yang boleh memicu; pengguna tidak bisa membanjiri fungsi lewat RPC.
revoke all on function public.coach_weekly_tick() from public, anon, authenticated;

-- Menit ke-5 tiap jam; nama yang sama menimpa jadwal lama (idempoten).
select cron.schedule('coach-weekly', '5 * * * *', $$select public.coach_weekly_tick()$$);
