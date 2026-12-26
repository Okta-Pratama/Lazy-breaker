import type { TFunction } from 'i18next';
import { formatMinutes } from '@/shared/format-minutes';

/** Detik kerja → "1 jam 5 mnt" (catatan waktu, kartu, dan statistik). */
export function formatSpent(totalSeconds: number, t: TFunction): string {
  if (totalSeconds > 0 && totalSeconds < 60) return t('duration.underMinute');
  return formatMinutes(Math.max(0, totalSeconds) / 60, t);
}
