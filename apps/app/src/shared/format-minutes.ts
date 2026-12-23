import type { TFunction } from 'i18next';

/**
 * Satu cara menulis lama waktu di seluruh aplikasi: "45 mnt", "1 jam", "1 jam 30 mnt".
 * Hanya timer yang sedang berjalan yang memakai format jam (1:30:00).
 */
export function formatMinutes(totalMinutes: number, t: TFunction): string {
  const minutes = Math.floor(Math.abs(totalMinutes));
  const sign = totalMinutes < 0 ? '-' : '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return sign + t('duration.m', { m });
  return sign + (m === 0 ? t('duration.h', { h }) : t('duration.hm', { h, m }));
}
