import type { FocusDay } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatMinutes } from '@/shared/format-minutes';

const format = (day: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(
    new Date(`${day}T12:00:00Z`),
  );

/** Nama hari ("Sen") dari tanggal lokal, tanpa geser zona waktu. */
export function weekdayLabel(day: string, locale: string, style: 'short' | 'long' = 'short') {
  return format(day, locale, { weekday: style });
}

export function dateLabel(day: string, locale: string) {
  return format(day, locale, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "Senin 28 Desember": tanpa koma, karena angkanya menyusul sesudah koma. */
export function longDateLabel(day: string, locale: string) {
  return `${weekdayLabel(day, locale, 'long')} ${format(day, locale, { day: 'numeric', month: 'long' })}`;
}

export function monthLabel(day: string, locale: string) {
  return format(day, locale, { month: 'short' });
}

/** Satu hari dibaca lengkap: "Kemarin, 3 jam 5 mnt, target tercapai". */
export function dayText(
  { minutes, counted, met }: FocusDay,
  day: string,
  targetMinutes: number,
  t: TFunction,
): string {
  if (minutes === 0) return t('focus.stats.dayNone', { day });
  const time = formatMinutes(minutes, t);
  if (met) return t('focus.stats.dayMet', { day, time });
  if (targetMinutes === 0) return t('focus.stats.dayTime', { day, time });
  const target = formatMinutes(targetMinutes, t);
  return counted === minutes
    ? t('focus.stats.dayOf', { day, time, target })
    : t('focus.stats.dayCounted', { day, time, target, counted: formatMinutes(counted, t) });
}

/** CSV siap ekspor. BOM supaya Excel membaca UTF-8 (nama jenis/catatan berhuruf non-ASCII). */
export function csvBlob(text: string): Blob {
  return new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' });
}
