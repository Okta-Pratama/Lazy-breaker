/** Tanggal kalender lokal dalam format `YYYY-MM-DD`. */
export type LocalDay = string;

// Formatter mahal dibuat; simpan per zona karena zona yang dipakai sedikit.
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    // 'en-CA' menghasilkan YYYY-MM-DD, jadi tidak perlu merakit bagian tanggal sendiri.
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** Hari lokal (di zona `timeZone`) tempat sebuah instan UTC jatuh. */
export function toLocalDay(instant: Date | string, timeZone: string): LocalDay {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid instant');
  }
  return formatterFor(timeZone).format(date);
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}
