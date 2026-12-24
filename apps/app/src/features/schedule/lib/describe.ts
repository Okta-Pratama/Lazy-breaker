import { parseRRule, type RowOf } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatDay, formatWallClock } from './time';

/** "Setiap 3 minggu: Sab", "Setiap bulan: Jum ke-2, Jum ke-4", sampai tanggal …. */
export function describeRepeat(
  row: Pick<RowOf<'events'>, 'rrule' | 'until_date'>,
  t: TFunction,
): string {
  if (!row.rrule) return t('schedule.repeat.none');
  const spec = parseRRule(row.rrule);
  let text: string;
  if (!spec) {
    text = t('schedule.repeat.custom', { rule: row.rrule });
  } else {
    const every =
      spec.interval === 1
        ? t(`schedule.repeat.everyOne.${spec.freq}`)
        : t(`schedule.repeat.every_${spec.freq}`, { count: spec.interval });
    if (spec.freq === 'weekly') {
      text = `${every}: ${spec.days.map((d) => t(`schedule.weekdays.${d}`)).join(', ')}`;
    } else if (spec.freq === 'monthly' && 'monthDay' in spec) {
      text = `${every}: ${t('schedule.repeat.monthDay', { day: spec.monthDay })}`;
    } else if (spec.freq === 'monthly') {
      const parts = spec.weekdays.map((w) =>
        t('schedule.repeat.nthWeekday', {
          nth: t(`schedule.repeat.nth.${String(w.nth)}`),
          weekday: t(`schedule.weekdaysLong.${w.day}`),
        }),
      );
      text = `${every}: ${parts.join(', ')}`;
    } else {
      text = every;
    }
  }
  return row.until_date ? t('schedule.repeat.until', { text, date: row.until_date }) : text;
}

/** "Setiap pekan: Sen, 08.00" atau "Jumat, 25 Desember, 09.30": kapan jadwal ini terjadi. */
export function describeWhen(
  row: Pick<RowOf<'events'>, 'rrule' | 'until_date' | 'start_date' | 'start_time'>,
  locale: string,
  t: TFunction,
): string {
  const day = row.rrule ? describeRepeat(row, t) : formatDay(row.start_date, locale);
  return row.start_time ? `${day}, ${formatWallClock(row.start_time, locale)}` : day;
}
