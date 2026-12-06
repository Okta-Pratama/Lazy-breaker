import type { RowOf } from '@lazy-breaker/core';

type ActivityType = RowOf<'activity_types'>;

/** Label hari pendek ("Sen") dari tanggal lokal, tanpa geser zona waktu. */
export function weekdayLabel(day: string, locale: string, style: 'short' | 'long' = 'short') {
  return new Intl.DateTimeFormat(locale, { weekday: style, timeZone: 'UTC' }).format(
    new Date(`${day}T12:00:00Z`),
  );
}

export function dateLabel(day: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`));
}

/**
 * Urutan tumpukan tetap per jenis: posisi genap dulu, lalu ganjil. Warna bawaan yang
 * bersebelahan di daftar (biru Membaca & ungu Ngoding) nyaris sama bagi buta warna merah-hijau;
 * dengan selang-seling, tiap pasangan yang bersentuhan lolos validator palet (About #77).
 */
export function stackOrder(types: readonly ActivityType[]): ActivityType[] {
  const sorted = [...types].sort((a, b) => a.position - b.position);
  return [...sorted.filter((_, i) => i % 2 === 0), ...sorted.filter((_, i) => i % 2 === 1)];
}

/** Unduh teks sebagai file (web & WebView desktop). */
export function downloadText(filename: string, text: string, mime: string) {
  // BOM supaya Excel membaca UTF-8 (nama jenis/catatan berhuruf non-ASCII).
  const blob = new Blob(['\uFEFF', text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
