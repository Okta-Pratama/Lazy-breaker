/** Tanggal kalender lokal dalam format `YYYY-MM-DD`. */
export type LocalDay = string;

// Formatter mahal dibuat; simpan per zona karena zona yang dipakai sedikit.
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    // Bagian tanggal dirakit dari formatToParts, jadi tidak bergantung pada pola tanggal locale
    // (pola 'en-CA' = YYYY-MM-DD tidak dijamin sama di semua data ICU/WebView). `latn` + kalender
    // Gregorius memastikan angka Latin.
    formatter = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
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
  let year = '';
  let month = '';
  let day = '';
  for (const part of formatterFor(timeZone).formatToParts(date)) {
    if (part.type === 'year') year = part.value;
    else if (part.type === 'month') month = part.value;
    else if (part.type === 'day') day = part.value;
  }
  return `${year.padStart(4, '0')}-${month}-${day}`;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}
