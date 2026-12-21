-- Realtime Ruang Pribadi (01 §4.5, About #153). Sama seperti ruang tim (About #101): klien memakai
-- event ini hanya sebagai "bel pintu" untuk menjalankan sync; datanya tetap lewat jalur sync.
-- Realtime menyaring event dengan RLS tabel masing-masing, dan klien memfilter `user_id`.
--
-- Sengaja TIDAK ditambahkan:
-- - devices: diperbarui setiap sync → bel di perangkat lain → sync → bel lagi (loop).
-- - app_usage_daily, guard_events, wake_logs: log yang sering ditulis dan tidak perlu instan.
-- Tabel ruang tim (boards, board_columns, cards, card_comments, activity_sessions, space_activity,
-- space_members) sudah ada di publication sejak Fase 5C.
alter publication supabase_realtime add table
  public.events,
  public.event_exceptions,
  public.checkins,
  public.activity_types,
  public.goals,
  public.books,
  public.reading_progress,
  public.book_annotations,
  public.whiteboards,
  public.finance_goals,
  public.finance_pockets,
  public.finance_incomes,
  public.finance_expenses,
  public.finance_transfers,
  public.user_settings,
  public.wake_alarms,
  public.quota_ledger,
  public.coach_reports,
  public.profiles;
