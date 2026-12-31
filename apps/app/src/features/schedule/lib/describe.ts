import {
  parseRRule,
  toLocalDay,
  type Occurrence,
  type QuietMode,
  type RowOf,
} from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatMinutes, formatMinutesLong } from '@/shared/format-minutes';
import { formatClock, formatDay, formatWallClock, otherZoneClock } from './time';

/** "Setiap 3 minggu: Sab", "Setiap bulan: Jum ke-2, Jum ke-4", sampai tanggal …. */
export function describeRepeat(
  row: Pick<RowOf<'events'>, 'rrule' | 'until_date'>,
  locale: string,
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
  return row.until_date
    ? t('schedule.repeat.until', { text, date: formatDay(row.until_date, locale, 'date') })
    : text;
}

/** "Setiap pekan: Sen, 08.00" atau "Jumat, 25 Desember, 09.30": kapan jadwal ini terjadi. */
export function describeWhen(
  row: Pick<RowOf<'events'>, 'rrule' | 'until_date' | 'start_date' | 'start_time'>,
  locale: string,
  t: TFunction,
): string {
  const day = row.rrule ? describeRepeat(row, locale, t) : formatDay(row.start_date, locale);
  return row.start_time ? `${day}, ${formatWallClock(row.start_time, locale)}` : day;
}

/** Jam di kepala rincian: yang paling dicari, jadi biru dan sedikit lebih besar. */
export const HOURS_CLASS = 'block text-base font-medium text-sky tabular-nums';

/** "Senin, 28 Desember, 22.30 sampai besok 05.30". */
export function occurrenceWhen(
  occurrence: Occurrence,
  timeZone: string,
  locale: string,
  t: TFunction,
): { day: string; hours: string } {
  const { allDay, date, start, end } = occurrence;
  if (allDay) {
    return { day: formatDay(date, locale), hours: t('schedule.allDay') };
  }
  const day = toLocalDay(start, timeZone);
  const until = formatClock(end, timeZone, locale);
  const hours = t('schedule.detail.hours', {
    start: formatClock(start, timeZone, locale),
    end: toLocalDay(end, timeZone) > day ? t('schedule.detail.tomorrow', { time: until }) : until,
  });
  const zone = otherZoneClock(occurrence, timeZone, locale);
  return { day: formatDay(day, locale), hours: `${hours}${zone ? ` (${zone})` : ''}` };
}

/** "10 menit sebelumnya", "1 jam sebelumnya", "saat mulai". */
export function describeReminder(minutes: number, t: TFunction): string {
  if (minutes === 0) return t('schedule.form.reminderAtStart').toLocaleLowerCase();
  return t('schedule.form.reminderBefore', { time: reminderLength(minutes, t) });
}

/** Tulisan tombol pilihan pengingat: "10 mnt", "1 jam", "1 hari". */
export function reminderLength(minutes: number, t: TFunction): string {
  return minutes > 0 && minutes % 1440 === 0
    ? t('schedule.form.reminderDays', { count: minutes / 1440 })
    : formatMinutes(minutes, t);
}

export function describeReminders(
  offsets: readonly number[],
  locale: string,
  t: TFunction,
): string {
  if (offsets.length === 0) return t('schedule.form.noReminder');
  const list = [...offsets].sort((a, b) => b - a).map((m) => describeReminder(m, t));
  return t('schedule.form.remindedAt', {
    when: new Intl.ListFormat(locale, { type: 'conjunction' }).format(list),
  });
}

/** Dipakai Pengaturan, yang menulis waktunya utuh: "10 menit sebelumnya". */
const longReminder = (minutes: number, t: TFunction) =>
  minutes === 0 || minutes % 1440 === 0
    ? describeReminder(minutes, t)
    : t('schedule.form.reminderBefore', { time: formatMinutesLong(minutes, t) });

/** Seperti di atas untuk sholat: "10 menit sebelumnya dan saat masuk waktu". */
export function describePrayerReminders(
  offsets: readonly number[],
  locale: string,
  t: TFunction,
): string {
  if (offsets.length === 0) return t('schedule.form.noReminder');
  const list = [...offsets]
    .sort((a, b) => b - a)
    .map((m) => (m === 0 ? t('schedule.settings.prayer.reminderNow') : longReminder(m, t)));
  return sentence(new Intl.ListFormat(locale, { type: 'conjunction' }).format(list));
}

/** Satu pilihan pengingat jadwal: "10 menit sebelumnya", "Saat mulai", atau "Tidak diingatkan". */
export function describeReminderChoice(
  offsets: readonly number[],
  locale: string,
  t: TFunction,
): string {
  if (offsets.length === 0) return t('schedule.form.noReminder');
  const list = [...offsets].sort((a, b) => b - a).map((m) => longReminder(m, t));
  return sentence(new Intl.ListFormat(locale, { type: 'conjunction' }).format(list));
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export interface Effect {
  kind: 'must' | 'flexible' | 'locks' | 'silent' | 'vibrate';
  text: string;
}

/** Yang berbeda dari jadwal biasa: wajib, mengunci aplikasi, menyenyapkan HP. */
export function describeEffects(
  row: { priority: number; guard: RowOf<'events'>['guard_mode']; sound: QuietMode | null },
  t: TFunction,
): Effect[] {
  const { priority, guard, sound } = row;
  const effects: Effect[] = [];
  if (priority !== 2) {
    const kind = priority === 3 ? 'must' : 'flexible';
    effects.push({ kind, text: t(`schedule.effects.${kind}`) });
  }
  if (guard !== 'none') effects.push({ kind: 'locks', text: t(`schedule.effects.${guard}`) });
  if (sound) effects.push({ kind: sound, text: t(`schedule.effects.${sound}`) });
  return effects;
}
