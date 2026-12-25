import {
  addDays,
  expandOccurrences,
  type LocalDay,
  type Occurrence,
  type RowOf,
} from '@lazy-breaker/core';
import type { ScheduleContext, ScheduleRows } from './hooks';
import { currentLocalDay, daysRange } from './time';

type Rows = Pick<ScheduleRows, 'events' | 'exceptions'>;
type Clock = Pick<ScheduleContext, 'timeZone' | 'dayStart'>;

function between(
  event: RowOf<'events'>,
  rows: Rows,
  ctx: Clock,
  first: LocalDay,
  days: number,
): Occurrence[] {
  // Langkah persiapan jamnya dihitung dari jadwal utamanya.
  const needed = rows.events.filter((e) => e.id === event.id || e.id === event.anchor_event_id);
  const range = daysRange(first, days, ctx.timeZone, ctx.dayStart);
  return expandOccurrences(needed, rows.exceptions, range).filter((o) => o.eventId === event.id);
}

/**
 * Kejadian yang dibuka (`date`). Tanpa tanggal, atau bila tanggal itu tidak ada lagi: yang berikutnya,
 * lalu yang terakhir bila semuanya sudah lewat (T41).
 */
export function findOccurrence(
  event: RowOf<'events'>,
  rows: Rows,
  ctx: Clock,
  now: Date,
  date?: string | null,
): Occurrence | null {
  const opened = date
    ? between(event, rows, ctx, addDays(date, -1), 3).find((o) => o.date === date)
    : undefined;
  if (opened) return opened;
  const today = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
  const next = between(event, rows, ctx, today, 400).find((o) => o.end > now);
  if (next) return next;
  const last = event.until_date ?? event.start_date;
  return between(event, rows, ctx, addDays(last, -400), 402).at(-1) ?? null;
}

/** Hari pertama sebuah jadwal di kalender, sejak tanggal mulainya. */
export function firstDay(event: RowOf<'events'>, ctx: Clock): LocalDay {
  const rows = { events: [event], exceptions: [] };
  const first = between(event, rows, ctx, addDays(event.start_date, -1), 402)[0];
  return first ? currentLocalDay(first.start, ctx.timeZone, ctx.dayStart) : event.start_date;
}
