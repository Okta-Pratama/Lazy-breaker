import { localTimeOf, zonedDateTimeToInstant } from '@lazy-breaker/core';

/** Tanggal + jam tenggat ringkas di zona pengguna, mis. "Kam, 10 Des 14.00". */
export function formatDue(iso: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** Bagian-bagian tenggat di zona pengguna: hari "Kam", tanggal "24 Desember", jam "23.00". */
export function formatDueParts(iso: string, timeZone: string, locale: string) {
  const at = new Date(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(at);
  return {
    day: localTimeOf(at, timeZone).day,
    weekday: part({ weekday: 'short' }),
    date: part({ day: 'numeric', month: 'long' }),
    time: part({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  };
}

export function formatDate(iso: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'medium' }).format(new Date(iso));
}

/** ISO UTC → nilai `<input type="datetime-local">` di zona pengguna. */
export function toDateTimeInput(iso: string | null, timeZone: string): string {
  if (iso === null) return '';
  const { day, minutes } = localTimeOf(new Date(iso), timeZone);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${day}T${hh}:${mm}`;
}

/** Nilai `datetime-local` → ISO UTC; `undefined` bila formatnya tidak valid. */
export function fromDateTimeInput(value: string, timeZone: string): string | null | undefined {
  if (value === '') return null;
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value);
  if (!match) return undefined;
  const [, day = '', clock = ''] = match;
  try {
    return zonedDateTimeToInstant(day, clock, timeZone).toISOString();
  } catch {
    return undefined;
  }
}

/** "kuliah, kerja ,kuliah" → ["kuliah", "kerja"]. */
export function parseLabels(text: string): string[] {
  return [
    ...new Set(
      text
        .split(',')
        .map((l) => l.trim().slice(0, 40))
        .filter(Boolean),
    ),
  ];
}
