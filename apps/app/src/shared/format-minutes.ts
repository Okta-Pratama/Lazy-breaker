import type { TFunction } from 'i18next';

const NBSP = '\u00a0';

/**
 * Satu cara menulis lama waktu di seluruh aplikasi: "45 mnt", "1 jam", "1 jam 30 mnt".
 * Hanya timer yang sedang berjalan yang memakai format jam (1:30:00).
 * Spasinya tidak bisa jadi ganti baris: "1" dan "mnt" di dua baris susah dibaca.
 */
export function formatMinutes(totalMinutes: number, t: TFunction): string {
  const minutes = Math.floor(Math.abs(totalMinutes));
  const sign = totalMinutes < 0 ? '-' : '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const text =
    h === 0
      ? t('duration.m', { m })
      : m === 0
        ? t('duration.h', { h })
        : t('duration.hm', { h, m });
  return (sign + text).replaceAll(' ', NBSP);
}

/** Ditulis utuh ("1 jam 30 menit") untuk Pengaturan, yang dibaca sebagai kalimat. */
export function formatMinutesLong(minutes: number, t: TFunction): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const parts = [
    h > 0 ? t('duration.longH', { count: h }) : null,
    m > 0 || h === 0 ? t('duration.longM', { count: m }) : null,
  ];
  return parts.filter(Boolean).join(' ').replaceAll(' ', NBSP);
}
