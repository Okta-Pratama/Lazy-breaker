/** Rupiah selalu bilangan bulat; tampil "Rp8.000.000" (12 §3.1). */
const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  // Intl menyisipkan spasi tak-putus setelah "Rp"; dihapus agar ringkas seperti di demo.
  return rupiah.format(amount).replace(/\s/g, '');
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

/** Hari lokal `YYYY-MM-DD` → "25 Nov". */
export function formatDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

/** Hari lokal → "Selasa, 22 Desember". */
export function formatFullDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

/** "25 Nov – 24 Des", atau "Desember 2026" bila periodenya tepat satu bulan kalender. */
export function formatPeriod(
  period: { start: string; end: string; next: string },
  locale: string,
): string {
  if (period.start.endsWith('-01') && period.next.endsWith('-01')) {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${period.start}T00:00:00Z`));
  }
  return `${formatDay(period.start, locale)} – ${formatDay(period.end, locale)}`;
}
