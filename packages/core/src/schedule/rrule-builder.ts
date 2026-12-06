/** Pemilih pengulangan ramah ("Setiap [3] [minggu] pada [Sabtu]") ↔ RRULE (03 §3.2). */

export const WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface NthWeekday {
  /** 1–4, atau -1 = terakhir dalam bulan. */
  nth: 1 | 2 | 3 | 4 | -1;
  day: Weekday;
}

export type RepeatSpec =
  | { freq: 'daily'; interval: number }
  | { freq: 'weekly'; interval: number; days: Weekday[] }
  | { freq: 'monthly'; interval: number; monthDay: number }
  | { freq: 'monthly'; interval: number; weekdays: NthWeekday[] }
  | { freq: 'yearly'; interval: number };

const byWeekOrder = (a: Weekday, b: Weekday) => WEEKDAYS.indexOf(a) - WEEKDAYS.indexOf(b);

/**
 * Batas akhir disimpan di `events.until_date`, bukan COUNT/UNTIL di RRULE, agar "ubah ini & berikutnya"
 * cukup mengganti satu kolom.
 */
export function buildRRule(spec: RepeatSpec): string {
  if (!Number.isInteger(spec.interval) || spec.interval < 1 || spec.interval > 99) {
    throw new RangeError('interval 1–99');
  }
  const parts = [`FREQ=${spec.freq.toUpperCase()}`];
  if (spec.interval > 1) parts.push(`INTERVAL=${spec.interval}`);
  if (spec.freq === 'weekly') {
    if (spec.days.length === 0) throw new RangeError('minimal satu hari');
    parts.push(`BYDAY=${[...new Set(spec.days)].sort(byWeekOrder).join(',')}`);
  } else if (spec.freq === 'monthly' && 'monthDay' in spec) {
    if (!Number.isInteger(spec.monthDay) || spec.monthDay < 1 || spec.monthDay > 31)
      throw new RangeError('tanggal 1–31');
    parts.push(`BYMONTHDAY=${spec.monthDay}`);
  } else if (spec.freq === 'monthly') {
    if (spec.weekdays.length === 0) throw new RangeError('minimal satu hari');
    const sorted = [...spec.weekdays].sort(
      (a, b) =>
        (a.nth === -1 ? 5 : a.nth) - (b.nth === -1 ? 5 : b.nth) || byWeekOrder(a.day, b.day),
    );
    parts.push(`BYDAY=${sorted.map((w) => `${w.nth}${w.day}`).join(',')}`);
  }
  return parts.join(';');
}

function isWeekday(s: string): s is Weekday {
  return (WEEKDAYS as readonly string[]).includes(s);
}

/** Kebalikan `buildRRule`; `null` jika aturan di luar yang bisa ditampilkan pemilih ramah. */
export function parseRRule(rrule: string): RepeatSpec | null {
  const fields = new Map<string, string>();
  for (const part of rrule.replace(/^RRULE:/i, '').split(';')) {
    const [k, v] = part.split('=');
    if (!k || v === undefined) return null;
    fields.set(k.toUpperCase(), v.toUpperCase());
  }
  const freq = fields.get('FREQ');
  const interval = Number(fields.get('INTERVAL') ?? '1');
  const known = new Set(['FREQ', 'INTERVAL', 'BYDAY', 'BYMONTHDAY']);
  if ([...fields.keys()].some((k) => !known.has(k)) || !Number.isInteger(interval) || interval < 1)
    return null;
  const byDay = fields.get('BYDAY');
  const byMonthDay = fields.get('BYMONTHDAY');

  switch (freq) {
    case 'DAILY':
      return byDay || byMonthDay ? null : { freq: 'daily', interval };
    case 'YEARLY':
      return byDay || byMonthDay ? null : { freq: 'yearly', interval };
    case 'WEEKLY': {
      const days = (byDay ?? '').split(',');
      return byDay && !byMonthDay && days.every(isWeekday)
        ? { freq: 'weekly', interval, days }
        : null;
    }
    case 'MONTHLY': {
      if (byMonthDay && !byDay) {
        const monthDay = Number(byMonthDay);
        return Number.isInteger(monthDay) && monthDay >= 1 && monthDay <= 31
          ? { freq: 'monthly', interval, monthDay }
          : null;
      }
      if (!byDay || byMonthDay) return null;
      const weekdays: NthWeekday[] = [];
      for (const token of byDay.split(',')) {
        const match = /^(-1|[1-4])([A-Z]{2})$/.exec(token);
        const day = match?.[2];
        if (!match || !day || !isWeekday(day)) return null;
        weekdays.push({ nth: Number(match[1]) as NthWeekday['nth'], day });
      }
      return { freq: 'monthly', interval, weekdays };
    }
    default:
      return null;
  }
}
