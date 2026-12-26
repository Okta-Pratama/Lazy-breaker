import { addDays } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';

/** Rupiah selalu bilangan bulat; tampil "Rp8.000.000" (12 §3.1). */
const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  // Intl menyisipkan spasi tak-putus setelah "Rp"; dihapus agar ringkas seperti di demo. Tanda
  // minusnya memakai karakter minus, bukan tanda hubung: tidak bisa terpisah baris dari angkanya,
  // dan dibacakan sebagai "minus" oleh pembaca layar.
  return rupiah.format(amount).replace(/\s/g, '').replace('-', '\u2212');
}

/** "Rp1.500.000" → 1500000; teks tanpa angka → null. Tanda minus tidak diterima. */
export function parseRupiah(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  if (digits === '') return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}

/** Basis poin → "50%" / "12,5%". */
export function formatPercent(basisPoints: number): string {
  return `${(basisPoints / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`;
}

/** "50" / "12,5" → basis poin. */
export function parsePercent(text: string): number | null {
  const value = Number(text.replace(',', '.').replace(/[^\d.]/g, ''));
  if (text.trim() === '' || !Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

const tag = (locale: string) => (locale === 'en' ? 'en-GB' : 'id-ID');

const formatDate = (day: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(tag(locale), { ...options, timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  );

/** Tahun hanya ditulis bila bukan tahun ini, supaya tanggal di tahun lain tidak salah dibaca. */
const yearOf = (day: string, today: string) =>
  day.slice(0, 4) === today.slice(0, 4) ? {} : ({ year: 'numeric' } as const);

/** Hari lokal `YYYY-MM-DD` → "25 Nov", atau "16 Jul 2027" bila bukan tahun ini. */
export function formatDay(day: string, locale: string, today = day): string {
  return formatDate(day, locale, { day: 'numeric', month: 'short', ...yearOf(day, today) });
}

/** Keterangan waktu di samping hal lain: "Makan, kemarin", "Makan, 22 Des". */
export function formatWhen(day: string, today: string, locale: string, t: TFunction): string {
  if (day === today) return t('finance.history.todayShort');
  if (day === addDays(today, -1)) return t('finance.history.yesterdayShort');
  return formatDay(day, locale, today);
}

/** Judul satu hari di Riwayat: "Hari ini", "Kemarin", atau "Selasa, 22 Desember". */
export function formatHistoryDay(day: string, today: string, locale: string, t: TFunction): string {
  if (day === today) return t('finance.history.today');
  if (day === addDays(today, -1)) return t('finance.history.yesterday');
  return formatDate(day, locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...yearOf(day, today),
  });
}

/** "25 Nov – 24 Des", atau "Desember 2026" bila periodenya tepat satu bulan kalender. */
export function formatPeriod(
  period: { start: string; end: string; next: string },
  locale: string,
): string {
  if (period.start.endsWith('-01') && period.next.endsWith('-01')) {
    return formatDate(period.start, locale, { month: 'long', year: 'numeric' });
  }
  return `${formatDay(period.start, locale)} – ${formatDay(period.end, locale)}`;
}
