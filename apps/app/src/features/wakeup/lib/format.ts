import { addDays, localTimeOf } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';

/** "05:00" (hari ini), "besok 05:00", atau "Sel 05:00" untuk minggu ini. */
export function formatRing(
  at: Date,
  now: Date,
  timeZone: string,
  locale: string,
  t: TFunction,
): string {
  const target = localTimeOf(at, timeZone);
  const today = localTimeOf(now, timeZone).day;
  const clock = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(at);
  if (target.day === today) return clock;
  if (target.day === addDays(today, 1)) return t('wakeup.tomorrowAt', { time: clock });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone }).format(at);
  return `${weekday} ${clock}`;
}

/** Detik → "2 mnt 5 dtk". */
export function formatDuration(seconds: number, t: TFunction): string {
  const rounded = Math.round(seconds);
  return t('wakeup.stats.duration', {
    minutes: Math.floor(rounded / 60),
    seconds: rounded % 60,
  });
}
