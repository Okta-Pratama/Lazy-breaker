import type { TFunction } from 'i18next';

/** Detik → "1 j 05 m" / "25 m" (waktu kerja di catatan waktu & kartu). */
export function formatSpent(totalSeconds: number, t: TFunction): string {
  const minutes = Math.floor(Math.max(0, totalSeconds) / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return t('focus.log.m', { m });
  return t('focus.log.hm', { h, m: String(m).padStart(2, '0') });
}
