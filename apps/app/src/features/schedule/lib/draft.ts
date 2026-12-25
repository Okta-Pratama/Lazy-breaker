import {
  buildRRule,
  dayOfWeek,
  detectConflicts,
  detectPrayerConflicts,
  parseClock,
  parseRRule,
  WEEKDAYS,
  type Conflict,
  type LocalDay,
  type Occurrence,
  type PrayerConflict,
  type Range,
  type RepeatSpec,
  type RowOf,
} from '@lazy-breaker/core';
import type { EventSound } from '@/app/data/guard-settings';
import { computeAll, type ScheduleContext, type ScheduleRows } from './hooks';
import { shortClock } from './time';

export type DraftKind = 'routine' | 'recurring' | 'once' | 'sleep';
export type GuardModeValue = RowOf<'events'>['guard_mode'];

export const CATEGORIES = [
  'kuliah',
  'kerja',
  'pribadi',
  'olahraga',
  'ibadah',
  'organisasi',
  'tidur',
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EventDraft {
  kind: DraftKind;
  title: string;
  category: string;
  startDate: LocalDay;
  /** Untuk tidur: jam tidur. */
  startTime: string;
  durationMinutes: number;
  allDay: boolean;
  repeat: RepeatSpec | null;
  /** RRULE asli yang tidak bisa ditampilkan pemilih ramah; dipertahankan apa adanya. */
  customRule: string | null;
  untilDate: LocalDay | null;
  priority: 1 | 2 | 3;
  guardMode: GuardModeValue;
  reminderOffsets: number[];
  location: string;
  /** Suara HP selama jadwal ini; disimpan di pengaturan Alarm & Kunci, bukan di baris jadwalnya. */
  sound: EventSound;
}

/** Default dari kategori (03 §3.2): kuliah & kerja = Fokus + Wajib, tidur = Ketat + Wajib. */
export function categoryDefaults(category: string): {
  guardMode: GuardModeValue;
  priority: 1 | 2 | 3;
} {
  if (category === 'kuliah' || category === 'kerja') return { guardMode: 'focus', priority: 3 };
  if (category === 'tidur') return { guardMode: 'strict', priority: 3 };
  return { guardMode: 'none', priority: 2 };
}

function weekdayOf(day: LocalDay): (typeof WEEKDAYS)[number] {
  // dayOfWeek: 0 = Minggu; WEEKDAYS mulai Senin.
  return WEEKDAYS[(dayOfWeek(day) + 6) % 7] ?? 'MO';
}

export function newDraft(kind: DraftKind, today: LocalDay, defaultReminders: number[]): EventDraft {
  const category = kind === 'sleep' ? 'tidur' : kind === 'routine' ? 'kuliah' : 'pribadi';
  const defaults = categoryDefaults(category);
  const repeat: RepeatSpec | null =
    kind === 'sleep'
      ? { freq: 'daily', interval: 1 }
      : kind === 'routine'
        ? { freq: 'weekly', interval: 1, days: [weekdayOf(today)] }
        : kind === 'recurring'
          ? { freq: 'weekly', interval: 2, days: [weekdayOf(today)] }
          : null;
  return {
    kind,
    title: '',
    category,
    startDate: today,
    startTime: kind === 'sleep' ? '22:30' : '08:00',
    durationMinutes: kind === 'sleep' ? 420 : 60,
    allDay: false,
    repeat,
    customRule: null,
    untilDate: null,
    priority: defaults.priority,
    guardMode: defaults.guardMode,
    reminderOffsets: kind === 'sleep' ? [30] : [...defaultReminders],
    location: '',
    sound: 'auto',
  };
}

/** Durasi tidur dari jam tidur & bangun, melewati tengah malam. */
export function sleepDuration(sleepTime: string, wakeTime: string): number {
  const minutes = (parseClock(wakeTime) - parseClock(sleepTime) + 1440) % 1440;
  return minutes === 0 ? 1440 : minutes;
}

export function wakeTimeOf(draft: Pick<EventDraft, 'startTime' | 'durationMinutes'>): string {
  const total = (parseClock(draft.startTime) + draft.durationMinutes) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export type EventFields = Omit<
  RowOf<'events'>,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'
>;

export function draftToFields(draft: EventDraft, timeZone: string): EventFields {
  return {
    kind: draft.kind,
    title: draft.title.trim(),
    description: null,
    category: draft.category,
    color: null,
    icon: null,
    timezone: timeZone,
    start_date: draft.startDate,
    start_time: draft.allDay ? null : draft.startTime,
    duration_minutes: draft.durationMinutes,
    all_day: draft.allDay,
    rrule: draft.repeat ? buildRRule(draft.repeat) : draft.customRule,
    until_date: draft.repeat || draft.customRule ? draft.untilDate : null,
    anchor_event_id: null,
    anchor_offset_minutes: null,
    chain_order: null,
    priority: draft.priority,
    guard_mode: draft.guardMode,
    reminder_offsets: [...new Set(draft.reminderOffsets)].sort((a, b) => b - a),
    location: draft.location.trim() || null,
    is_active: true,
  };
}

/**
 * Jadwal tidur harian dari jam tidur & bangun di onboarding (About #154): dibuat langsung supaya
 * pengguna baru tidak perlu mengulang isian yang sama di Jadwal.
 */
export function sleepEventFields(input: {
  sleepTime: string;
  wakeTime: string;
  today: LocalDay;
  timeZone: string;
  title: string;
}): EventFields {
  const draft = newDraft('sleep', input.today, []);
  draft.title = input.title;
  draft.startTime = input.sleepTime;
  draft.durationMinutes = sleepDuration(input.sleepTime, input.wakeTime);
  return draftToFields(draft, input.timeZone);
}

export function eventToDraft(row: RowOf<'events'>, sound: EventSound = 'auto'): EventDraft {
  const kind: DraftKind = row.kind === 'step' ? 'once' : row.kind;
  const priority = row.priority <= 1 ? 1 : row.priority >= 3 ? 3 : 2;
  return {
    kind,
    title: row.title,
    category: row.category,
    startDate: row.start_date,
    startTime: row.start_time ? shortClock(row.start_time) : '08:00',
    durationMinutes: row.duration_minutes,
    allDay: row.all_day,
    repeat: row.rrule ? parseRRule(row.rrule) : null,
    customRule: row.rrule && !parseRRule(row.rrule) ? row.rrule : null,
    untilDate: row.until_date,
    priority,
    guardMode: row.guard_mode,
    reminderOffsets: [...row.reminder_offsets],
    location: row.location ?? '',
    sound,
  };
}

export type DraftError = 'title' | 'days' | 'duration' | 'until';

export function validateDraft(draft: EventDraft): DraftError[] {
  const errors: DraftError[] = [];
  if (draft.title.trim().length === 0 || draft.title.trim().length > 120) errors.push('title');
  if (draft.repeat?.freq === 'weekly' && draft.repeat.days.length === 0) errors.push('days');
  if (draft.durationMinutes < 1 || draft.durationMinutes > 1440) errors.push('duration');
  if (draft.untilDate && draft.untilDate < draft.startDate) errors.push('until');
  return errors;
}

export const DRAFT_ID = 'draft';

export interface DraftConflicts {
  conflicts: Conflict[];
  prayers: PrayerConflict[];
  hasHard: boolean;
}

/**
 * Bentrok yang melibatkan draf, untuk `lookaheadDays` ke depan (03 §3.2 langkah 6).
 * `replacesId` = event yang sedang diubah (versi lamanya tidak ikut dibandingkan).
 */
export function draftConflicts(
  fields: EventFields,
  rows: ScheduleRows,
  ctx: ScheduleContext,
  range: Range,
  replacesId?: string,
): DraftConflicts {
  const draftRow: RowOf<'events'> = {
    ...fields,
    id: DRAFT_ID,
    user_id: '',
    created_at: '',
    updated_at: '',
    deleted_at: null,
  };
  const others = rows.events.filter((e) => e.id !== replacesId);
  const all = computeAll({ ...rows, events: [...others, draftRow] }, ctx, range);
  const involvesDraft = (o: Occurrence) => o.eventId === DRAFT_ID;
  const conflicts = detectConflicts(all).filter(
    (c) => c.a.eventId === DRAFT_ID || c.b.eventId === DRAFT_ID,
  );
  const prayers = detectPrayerConflicts(
    all.filter((o) => o.kind === 'prayer'),
    all.filter((o) => o.kind !== 'prayer'),
  ).filter((p) => p.blockers.some(involvesDraft));
  return { conflicts, prayers, hasHard: conflicts.some((c) => c.severity === 'hard') };
}

/** Pilihan cepat lamanya kegiatan (menit). */
export const DURATION_PRESETS = [30, 60, 90, 120] as const;
