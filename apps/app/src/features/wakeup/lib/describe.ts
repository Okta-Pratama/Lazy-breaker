import type { RowOf } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';

function sameDays(days: readonly number[], expected: readonly number[]): boolean {
  return days.length === expected.length && expected.every((d) => days.includes(d));
}

/** "Sen–Jum", "Setiap hari", "Sen, Rab", atau "Sekali" untuk alarm jam tetap. */
export function describeRepeat(days: readonly number[], t: TFunction): string {
  if (days.length === 0) return t('wakeup.repeat.once');
  if (days.length === 7) return t('wakeup.repeat.everyday');
  if (sameDays(days, [1, 2, 3, 4, 5])) return t('wakeup.repeat.weekdays');
  if (sameDays(days, [6, 7])) return t('wakeup.repeat.weekend');
  return [...days]
    .sort((a, b) => a - b)
    .map((d) => t(`wakeup.days.${String(d)}`))
    .join(', ');
}

/**
 * Ringkasan waktu satu alarm: "05:00 · Sen–Jum", "10 menit sebelum Subuh",
 * "5 menit sebelum Akhir Tidur". `eventTitle` = judul event tertaut (null bila hilang).
 */
export function describeAlarmTime(
  alarm: RowOf<'wake_alarms'>,
  eventTitle: string | null,
  t: TFunction,
): string {
  if (alarm.time_mode === 'fixed') {
    return `${alarm.alarm_time?.slice(0, 5) ?? '--:--'} · ${describeRepeat(alarm.repeat_days, t)}`;
  }
  const what =
    alarm.time_mode === 'linked_prayer'
      ? t(`schedule.prayers.${alarm.linked_prayer ?? 'subuh'}`)
      : t(alarm.linked_anchor === 'end' ? 'wakeup.linked.end' : 'wakeup.linked.start', {
          title: eventTitle ?? '?',
        });
  const offset = alarm.offset_minutes;
  if (offset === 0) return t('wakeup.linked.exact', { what });
  return t(offset < 0 ? 'wakeup.linked.before' : 'wakeup.linked.after', {
    count: Math.abs(offset),
    what,
  });
}
