import { RRule } from 'rrule';
import type { MeetingAnswer, PrayerName, RowOf } from '../schemas';
import {
  addDays,
  dayToFloatingDate,
  floatingDateToDay,
  toLocalDay,
  zonedDateTimeToInstant,
  type LocalDay,
} from '../time';

export type EventRow = RowOf<'events'>;
export type ExceptionRow = RowOf<'event_exceptions'>;
export type EventKind = EventRow['kind'];
export type GuardMode = EventRow['guard_mode'];
export type Priority = 1 | 2 | 3;

export interface Range {
  start: Date;
  end: Date;
}

/** Rapat tim yang tampil di jadwal anggotanya (About #180). */
export interface OccurrenceMeeting {
  id: string;
  spaceId: string;
  spaceName: string;
  link: string | null;
  /** Jawabanku; `null` = belum menjawab. */
  answer: MeetingAnswer | null;
}

export interface Occurrence {
  /** `${eventId}:${tanggal}`, `prayer:${nama}:${tanggal}`, atau `meeting:${id}:${tanggal}`; stabil untuk check-in & notifikasi. */
  key: string;
  eventId?: string;
  prayer?: PrayerName;
  kind: EventKind | 'prayer';
  title: string;
  /** Tanggal kejadian lokal (milik tanggal mulai; untuk langkah = tanggal anchor). */
  date: LocalDay;
  start: Date;
  end: Date;
  priority: Priority;
  guardMode: GuardMode;
  category: string;
  reminderOffsets: readonly number[];
  /** Khusus sholat: rentang waktu sah untuk menunaikannya. */
  window?: Range;
  anchorEventId?: string;
  rescheduled?: boolean;
  /** Event sepanjang hari (tanpa jam). */
  allDay?: boolean;
  /** Zona waktu milik event (`events.timezone`); UI memberi label bila beda dari zona pengguna. */
  timeZone?: string;
  /** Terisi hanya untuk rapat tim; `eventId`-nya kosong karena bukan baris `events`. */
  meeting?: OccurrenceMeeting;
}

const MINUTE = 60_000;
// Ekspansi melebar 2 hari ke tiap sisi: event yang melewati tengah malam dan langkah
// Rangkaian Rutinitas (offset negatif) bisa berada di hari lokal yang berbeda dari rentang.
const MARGIN_DAYS = 2;

function isLive(ev: EventRow): boolean {
  return ev.is_active && ev.deleted_at === null;
}

function toPriority(n: number): Priority {
  return n <= 1 ? 1 : n >= 3 ? 3 : 2;
}

/** Tanggal kejadian lokal sebuah event dalam [fromDay, toDay]. */
function occurrenceDates(ev: EventRow, fromDay: LocalDay, toDay: LocalDay): LocalDay[] {
  if (!ev.rrule) {
    return ev.start_date >= fromDay && ev.start_date <= toDay ? [ev.start_date] : [];
  }
  const options = RRule.parseString(ev.rrule.replace(/^RRULE:/i, ''));
  const rule = new RRule({
    ...options,
    dtstart: dayToFloatingDate(ev.start_date),
    until: ev.until_date ? dayToFloatingDate(ev.until_date) : (options.until ?? null),
  });
  return rule
    .between(dayToFloatingDate(fromDay), dayToFloatingDate(toDay), true)
    .map(floatingDateToDay);
}

function exceptionIndex(exceptions: readonly ExceptionRow[]): Map<string, ExceptionRow> {
  const map = new Map<string, ExceptionRow>();
  for (const ex of exceptions) {
    if (ex.deleted_at === null) map.set(`${ex.event_id}:${ex.occurrence_date}`, ex);
  }
  return map;
}

function baseOccurrence(ev: EventRow, date: LocalDay, start: Date, minutes: number): Occurrence {
  return {
    key: `${ev.id}:${date}`,
    eventId: ev.id,
    kind: ev.kind,
    title: ev.title,
    date,
    start,
    end: new Date(start.getTime() + minutes * MINUTE),
    priority: toPriority(ev.priority),
    guardMode: ev.guard_mode,
    category: ev.category,
    reminderOffsets: ev.reminder_offsets,
    timeZone: ev.timezone,
  };
}

function expandEvent(
  ev: EventRow,
  fromDay: LocalDay,
  toDay: LocalDay,
  exceptions: Map<string, ExceptionRow>,
): Occurrence[] {
  const result: Occurrence[] = [];
  for (const date of occurrenceDates(ev, fromDay, toDay)) {
    const ex = exceptions.get(`${ev.id}:${date}`);
    if (ex?.action === 'skip') continue;
    if (ev.all_day) {
      const start = zonedDateTimeToInstant(date, '00:00', ev.timezone);
      const end = zonedDateTimeToInstant(addDays(date, 1), '00:00', ev.timezone);
      result.push({ ...baseOccurrence(ev, date, start, 0), end, allDay: true });
      continue;
    }
    const clock = ex?.new_start_time ?? ev.start_time ?? '00:00';
    const minutes = ex?.new_duration_minutes ?? ev.duration_minutes;
    const occ = baseOccurrence(ev, date, zonedDateTimeToInstant(date, clock, ev.timezone), minutes);
    if (ex) occ.rescheduled = true;
    result.push(occ);
  }
  return result;
}

/**
 * Semua kejadian event aktif yang beririsan dengan `range` (03 §5 langkah 1), urut menurut mulai.
 * Jam lokal dihitung di zona milik event (`events.timezone`), bukan zona perangkat.
 */
export function expandOccurrences(
  events: readonly EventRow[],
  exceptions: readonly ExceptionRow[],
  range: Range,
): Occurrence[] {
  const exIndex = exceptionIndex(exceptions);
  const live = events.filter(isLive);
  const all: Occurrence[] = [];
  const byAnchor = new Map<string, Occurrence[]>();

  for (const ev of live) {
    if (ev.kind === 'step') continue;
    const fromDay = addDays(toLocalDay(range.start, ev.timezone), -MARGIN_DAYS);
    const toDay = addDays(toLocalDay(range.end, ev.timezone), MARGIN_DAYS);
    const occ = expandEvent(ev, fromDay, toDay, exIndex);
    byAnchor.set(ev.id, occ);
    all.push(...occ);
  }

  for (const step of live) {
    if (step.kind !== 'step' || !step.anchor_event_id) continue;
    const anchors = byAnchor.get(step.anchor_event_id);
    if (!anchors) continue;
    const offset = (step.anchor_offset_minutes ?? 0) * MINUTE;
    for (const anchor of anchors) {
      const ex = exIndex.get(`${step.id}:${anchor.date}`);
      if (ex?.action === 'skip') continue;
      const occ = baseOccurrence(
        step,
        anchor.date,
        new Date(anchor.start.getTime() + offset),
        ex?.new_duration_minutes ?? step.duration_minutes,
      );
      occ.anchorEventId = step.anchor_event_id;
      all.push(occ);
    }
  }

  return all
    .filter((o) => o.end > range.start && o.start < range.end)
    .sort((a, b) => a.start.getTime() - b.start.getTime() || a.key.localeCompare(b.key));
}
