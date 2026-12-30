import {
  buildRRule,
  dayOfWeek,
  detectConflicts,
  detectPrayerConflicts,
  parseClock,
  parseRRule,
  WEEKDAYS,
  type Conflict,
  type EventPatch,
  type LocalDay,
  type Occurrence,
  type PrayerConflict,
  type Range,
  type RepeatSpec,
  type RowOf,
  type Weekday,
} from '@lazy-breaker/core';
import type { EventSound } from '@/app/data/guard-settings';
import { computeAll, type ScheduleContext, type ScheduleRows } from './hooks';
import { clockPlus, shortClock } from './time';

export type GuardModeValue = RowOf<'events'>['guard_mode'];

export const CATEGORIES = [
  'kuliah',
  'belajar',
  'kerja',
  'pribadi',
  'olahraga',
  'ibadah',
  'organisasi',
  'tidur',
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EventDraft {
  /** Jam tidur punya formulir sendiri. Jenis lainnya ditentukan pengulangannya saat disimpan. */
  sleep: boolean;
  title: string;
  category: string;
  startDate: LocalDay;
  /** Untuk tidur: jam tidur. */
  startTime: string;
  durationMinutes: number;
  allDay: boolean;
  repeat: RepeatSpec | null;
  /** Memilih "Atur sendiri": polanya tetap terbuka walau isinya kebetulan sama dengan pilihan jadi. */
  ownPattern: boolean;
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

/** Default dari kategori (03 §3.2): kuliah & kerja = Fokus + Wajib, belajar = Fokus, tidur = Ketat + Wajib. */
export function categoryDefaults(category: string): {
  guardMode: GuardModeValue;
  priority: 1 | 2 | 3;
} {
  if (category === 'kuliah' || category === 'kerja') return { guardMode: 'focus', priority: 3 };
  if (category === 'belajar') return { guardMode: 'focus', priority: 2 };
  if (category === 'tidur') return { guardMode: 'strict', priority: 3 };
  return { guardMode: 'none', priority: 2 };
}

export function weekdayOf(day: LocalDay): Weekday {
  // dayOfWeek: 0 = Minggu; WEEKDAYS mulai Senin.
  return WEEKDAYS[(dayOfWeek(day) + 6) % 7] ?? 'MO';
}

/** Isian awal jadwal biasa; mulainya dari `suggestedStart`. */
export function newDraft(
  start: { day: LocalDay; time: string },
  reminders: readonly number[],
): EventDraft {
  return {
    sleep: false,
    title: '',
    category: 'pribadi',
    startDate: start.day,
    startTime: start.time,
    durationMinutes: 60,
    allDay: false,
    repeat: null,
    ownPattern: false,
    customRule: null,
    untilDate: null,
    ...categoryDefaults('pribadi'),
    reminderOffsets: [...reminders],
    location: '',
    sound: 'auto',
  };
}

export function newSleepDraft(input: {
  title: string;
  today: LocalDay;
  sleepTime?: string;
  wakeTime?: string;
}): EventDraft {
  const { title, today, sleepTime = '22:30', wakeTime = '05:30' } = input;
  return {
    ...newDraft({ day: today, time: sleepTime }, [30]),
    sleep: true,
    title,
    category: 'tidur',
    durationMinutes: minutesBetween(sleepTime, wakeTime),
    repeat: { freq: 'daily', interval: 1 },
    ...categoryDefaults('tidur'),
  };
}

export const isRepeating = (draft: EventDraft) =>
  draft.repeat !== null || draft.customRule !== null;

/** Pilihan "Berulang". `rule`: aturan lama yang tidak bisa ditampilkan sebagai pilihan. */
export type RepeatChoice = 'none' | 'daily' | 'weekly' | 'monthly' | 'other' | 'rule';

export function repeatChoice({ repeat, ownPattern, customRule }: EventDraft): RepeatChoice {
  if (repeat === null) return customRule === null ? 'none' : 'rule';
  return ownPattern || repeat.interval > 1 || repeat.freq === 'yearly' ? 'other' : repeat.freq;
}

const dayOfMonth = (day: LocalDay) => Number(day.slice(8, 10));

/** `day`: kejadian yang sedang dibuka, satu-satunya yang tersisa bila tidak lagi berulang. */
export function chooseRepeat(draft: EventDraft, choice: RepeatChoice, day?: LocalDay): EventDraft {
  const next = { ...draft, customRule: null, ownPattern: choice === 'other' };
  const { startDate } = draft;
  switch (choice) {
    case 'rule':
      return draft;
    case 'none':
      return { ...next, repeat: null, untilDate: null, startDate: day ?? startDate };
    case 'daily':
      return { ...next, repeat: { freq: 'daily', interval: 1 } };
    case 'monthly':
      return { ...next, repeat: { freq: 'monthly', interval: 1, monthDay: dayOfMonth(startDate) } };
    case 'weekly':
    case 'other':
      return {
        ...next,
        repeat: {
          freq: 'weekly',
          interval: choice === 'other' ? 2 : 1,
          days: draft.repeat?.freq === 'weekly' ? draft.repeat.days : [weekdayOf(startDate)],
        },
      };
  }
}

/** Ganti tanggal mulai. Hari atau tanggal yang tadi ikut tanggal lamanya ikut pindah. */
export function moveStart(draft: EventDraft, day: LocalDay): EventDraft {
  const { repeat, startDate } = draft;
  const next = { ...draft, startDate: day };
  if (repeat?.freq === 'weekly' && repeat.days.join() === weekdayOf(startDate)) {
    return { ...next, repeat: { ...repeat, days: [weekdayOf(day)] } };
  }
  if (repeat && 'monthDay' in repeat && repeat.monthDay === dayOfMonth(startDate)) {
    return { ...next, repeat: { ...repeat, monthDay: dayOfMonth(day) } };
  }
  return next;
}

/** Lamanya dari jam mulai ke jam selesai; yang lebih awal dari mulainya berarti besok. */
export function minutesBetween(start: string, end: string): number {
  const minutes = (parseClock(end) - parseClock(start) + 1440) % 1440;
  return minutes === 0 ? 1440 : minutes;
}

/** Jam selesai, atau jam bangun. */
export function endTimeOf(draft: Pick<EventDraft, 'startTime' | 'durationMinutes'>): string {
  return clockPlus(draft.startTime, draft.durationMinutes);
}

export type EventFields = Omit<
  RowOf<'events'>,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'
>;

function kindOf(draft: EventDraft): RowOf<'events'>['kind'] {
  if (draft.sleep) return 'sleep';
  const { repeat } = draft;
  if (repeat === null) return draft.customRule === null ? 'once' : 'recurring';
  return repeat.freq === 'weekly' && repeat.interval === 1 ? 'routine' : 'recurring';
}

export function draftToFields(draft: EventDraft, timeZone: string): EventFields {
  return {
    kind: kindOf(draft),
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
  return draftToFields({ ...newSleepDraft(input), reminderOffsets: [] }, input.timeZone);
}

export function eventToDraft(row: RowOf<'events'>, sound: EventSound = 'auto'): EventDraft {
  const repeat = row.rrule ? parseRRule(row.rrule) : null;
  const priority = row.priority <= 1 ? 1 : row.priority >= 3 ? 3 : 2;
  return {
    sleep: row.kind === 'sleep',
    title: row.title,
    category: row.category,
    startDate: row.start_date,
    startTime: row.start_time ? shortClock(row.start_time) : '08:00',
    durationMinutes: row.duration_minutes,
    allDay: row.all_day,
    repeat,
    ownPattern: false,
    customRule: row.rrule && !repeat ? row.rrule : null,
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

/**
 * Yang diubah pengguna di formulir. Dibandingkan dengan isian awalnya, bukan dengan barisnya, supaya
 * yang tidak tampil di formulir (warna, zona waktu asal) tidak ikut tertimpa.
 */
export function changedFields(before: EventDraft, after: EventDraft): EventPatch {
  const [old, next] = [draftToFields(before, ''), draftToFields(after, '')];
  const patch = Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(old[key as keyof EventFields]),
    ),
  ) as EventPatch;
  // Jenis di baris lama bisa berbeda dari hasil hitungan; tidak ada artinya bila polanya sama.
  if (!('rrule' in patch)) delete patch.kind;
  return patch;
}
