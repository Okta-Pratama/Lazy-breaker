-- Lazy Breaker · Alarm dibungkam atau dihentikan darurat (About #167)
-- Dibedakan dari 'cancelled' (alarm bertabrakan) supaya pemakaiannya tampil di riwayat.
alter table public.wake_logs drop constraint wake_logs_dismissed_by_check;
alter table public.wake_logs add constraint wake_logs_dismissed_by_check
  check (dismissed_by in ('challenge','fallback','timeout','cancelled','emergency'));
