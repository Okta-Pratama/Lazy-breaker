import { daysBetween, localTimeOf } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { formatClock, formatDay } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';

const MINUTE = 60_000;

export interface RingContext {
  now: Date;
  timeZone: string;
  locale: string;
  t: TFunction;
}

function dayOf(at: Date, { now, timeZone }: RingContext) {
  const { day } = localTimeOf(at, timeZone);
  return { day, away: daysBetween(localTimeOf(now, timeZone).day, day) };
}

/** "hari ini", "besok", "Selasa", atau "Selasa, 5 Januari" mulai minggu depan. */
export function ringDay(at: Date, ctx: RingContext): string {
  const { day, away } = dayOf(at, ctx);
  if (away <= 0) return ctx.t('wakeup.when.today');
  if (away === 1) return ctx.t('wakeup.when.tomorrow');
  return away < 7
    ? new Intl.DateTimeFormat(ctx.locale, { weekday: 'long', timeZone: ctx.timeZone }).format(at)
    : formatDay(day, ctx.locale);
}

/** "20 jam 14 mnt lagi", "3 hari lagi"; `null` untuk besok yang masih lebih dari sehari lagi. */
export function untilRing(at: Date, ctx: RingContext): string | null {
  const { away } = dayOf(at, ctx);
  if (away > 1) return ctx.t('wakeup.when.inDays', { count: away });
  const minutes = Math.round((at.getTime() - ctx.now.getTime()) / MINUTE);
  if (minutes >= 1440) return null;
  return minutes < 1
    ? ctx.t('wakeup.when.soon')
    : ctx.t('wakeup.when.in', { time: formatMinutes(minutes, ctx.t) });
}

/** "besok 04.30, 20 jam 14 mnt lagi": kapan alarm berbunyi, untuk dibaca dalam kalimat. */
export function ringText(at: Date, ctx: RingContext): string {
  const day = ringDay(at, ctx);
  const text = ctx.t('wakeup.when.at', { day, time: formatClock(at, ctx.timeZone, ctx.locale) });
  const until = untilRing(at, ctx);
  return until ? `${text}, ${until}` : text;
}

/** Bentuk pendeknya: "05.00" untuk hari ini, selain itu "besok 05.00" atau "Selasa 05.00". */
export function formatRing(at: Date, ctx: RingContext): string {
  const time = formatClock(at, ctx.timeZone, ctx.locale);
  if (dayOf(at, ctx).away <= 0) return time;
  return ctx.t('wakeup.when.at', { day: ringDay(at, ctx), time });
}

/** Detik → "2 mnt 5 dtk" atau "45 dtk". */
export function formatDuration(seconds: number, t: TFunction): string {
  const rounded = Math.round(seconds);
  const minutes = Math.floor(rounded / 60);
  return t(minutes > 0 ? 'wakeup.history.minutes' : 'wakeup.history.seconds', {
    minutes,
    seconds: rounded % 60,
  }).replaceAll(' ', '\u00a0');
}
