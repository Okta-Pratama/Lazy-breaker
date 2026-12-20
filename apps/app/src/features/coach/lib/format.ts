/** Rentang tanggal laporan, mis. "7–13 Des 2026" (tanggal lokal, tanpa geser zona waktu). */
export function formatPeriod(start: string, end: string, locale: string): string {
  const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
  const format = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return format.formatRange(toDate(start), toDate(end));
}
