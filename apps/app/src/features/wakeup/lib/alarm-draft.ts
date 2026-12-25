import {
  addDays,
  localTimeOf,
  parseClock,
  type Challenge,
  type PrayerName,
  type RowOf,
  type WakeupSettings,
} from '@lazy-breaker/core';

export type AlarmRow = RowOf<'wake_alarms'>;
export type ChallengeType = Challenge['type'];
export type TimeMode = AlarmRow['time_mode'];

/** Pose, dance, dan cari benda dihapus agar APK ringan dan alarm tidak rapuh (About #132). */
export const CHALLENGE_TYPES: readonly ChallengeType[] = ['face', 'math'];
export const CAMERA_CHALLENGES: ReadonlySet<ChallengeType> = new Set(['face']);
/** Suara bawaan (08 §2: "keras" ×5), dibuat native tanpa file berhak cipta. */
export const BUILTIN_SOUNDS = [
  'builtin:loud_1',
  'builtin:loud_2',
  'builtin:loud_3',
  'builtin:loud_4',
  'builtin:loud_5',
] as const;

/** Isian form alarm (08 §2). Disimpan sebagai baris `wake_alarms` lewat `draftToRow`. */
export interface AlarmDraft {
  label: string;
  timeMode: TimeMode;
  /** `HH:MM` untuk mode `fixed`. */
  time: string;
  /** Hari ISO 1–7; kosong = sekali (tanggal dihitung saat disimpan). */
  repeatDays: number[];
  linkedEventId: string | null;
  linkedAnchor: 'start' | 'end';
  linkedPrayer: PrayerName;
  offsetMinutes: number;
  sound: string;
  volumePercent: number;
  rampSeconds: number;
  vibrate: boolean;
  challenges: ChallengeType[];
  challengeMode: AlarmRow['challenge_mode'];
  snoozeMax: number;
  snoozeMinutes: number;
  maxRingMinutes: number;
}

export type DraftError = 'labelRequired' | 'timeRequired' | 'eventRequired' | 'challengeRequired';

export function defaultDraft(settings: WakeupSettings): AlarmDraft {
  return {
    label: '',
    timeMode: 'fixed',
    time: '05:00',
    repeatDays: [1, 2, 3, 4, 5],
    linkedEventId: null,
    linkedAnchor: 'end',
    linkedPrayer: 'subuh',
    offsetMinutes: -10,
    sound: BUILTIN_SOUNDS[0],
    volumePercent: 100,
    rampSeconds: 0,
    vibrate: true,
    challenges: [...settings.defaultChallenges],
    challengeMode: 'sequence',
    snoozeMax: 0,
    snoozeMinutes: 5,
    maxRingMinutes: 15,
  };
}

/** Tautan `/wakeup/new?event=&anchor=&offset=` dari halaman jadwal; yang tidak sah diabaikan. */
export function draftFromLink(
  params: URLSearchParams,
  draft: AlarmDraft,
  events: ReadonlyArray<{ id: string; title: string }>,
): AlarmDraft {
  const event = events.find((e) => e.id === params.get('event'));
  if (!event) return draft;
  const offset = Number(params.get('offset') ?? NaN);
  return {
    ...draft,
    label: event.title.slice(0, 60),
    timeMode: 'linked_event',
    linkedEventId: event.id,
    linkedAnchor: params.get('anchor') === 'end' ? 'end' : 'start',
    offsetMinutes:
      Number.isInteger(offset) && Math.abs(offset) <= 240 ? offset : draft.offsetMinutes,
  };
}

function challengeFor(type: ChallengeType): Challenge {
  switch (type) {
    case 'face':
      return { type, holdSeconds: 3, requireEyesOpen: true };
    case 'math':
      return { type, questions: 3, difficulty: 'medium' };
  }
}

export function draftFromRow(row: AlarmRow, settings: WakeupSettings): AlarmDraft {
  const base = defaultDraft(settings);
  return {
    label: row.label,
    timeMode: row.time_mode,
    time: row.alarm_time?.slice(0, 5) ?? base.time,
    repeatDays: [...row.repeat_days].sort((a, b) => a - b),
    linkedEventId: row.linked_event_id,
    linkedAnchor: row.linked_anchor ?? base.linkedAnchor,
    linkedPrayer: row.linked_prayer ?? base.linkedPrayer,
    offsetMinutes: row.offset_minutes,
    sound: row.sound,
    volumePercent: row.volume_percent,
    rampSeconds: row.ramp_seconds,
    vibrate: row.vibrate,
    challenges: row.challenges.map((c) => c.type),
    challengeMode: row.challenge_mode,
    snoozeMax: row.snooze_max,
    snoozeMinutes: row.snooze_minutes,
    maxRingMinutes: row.max_ring_minutes,
  };
}

export function validateDraft(draft: AlarmDraft): DraftError[] {
  const errors: DraftError[] = [];
  if (draft.label.trim() === '') errors.push('labelRequired');
  if (draft.timeMode === 'fixed' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) {
    errors.push('timeRequired');
  }
  if (draft.timeMode === 'linked_event' && draft.linkedEventId === null) {
    errors.push('eventRequired');
  }
  if (draft.challenges.length === 0) errors.push('challengeRequired');
  return errors;
}

/**
 * Tanggal untuk alarm sekali: hari ini bila jamnya belum lewat, selain itu besok
 * (perilaku jam alarm biasa).
 */
export function nextOnceDate(time: string, now: Date, timeZone: string): string {
  const local = localTimeOf(now, timeZone);
  return parseClock(time) > local.minutes ? local.day : addDays(local.day, 1);
}

export type AlarmInput = Omit<
  AlarmRow,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'
>;

/** Draf → kolom `wake_alarms` (urutan tantangan mengikuti `CHALLENGE_TYPES`). */
export function draftToRow(
  draft: AlarmDraft,
  ctx: { now: Date; timeZone: string; isEnabled?: boolean },
): AlarmInput {
  const fixed = draft.timeMode === 'fixed';
  const once = fixed && draft.repeatDays.length === 0;
  return {
    device_id: null,
    label: draft.label.trim(),
    time_mode: draft.timeMode,
    alarm_time: fixed ? draft.time : null,
    repeat_days: fixed ? [...draft.repeatDays].sort((a, b) => a - b) : [],
    once_date: once ? nextOnceDate(draft.time, ctx.now, ctx.timeZone) : null,
    linked_event_id: draft.timeMode === 'linked_event' ? draft.linkedEventId : null,
    linked_anchor: draft.timeMode === 'linked_event' ? draft.linkedAnchor : null,
    linked_prayer: draft.timeMode === 'linked_prayer' ? draft.linkedPrayer : null,
    offset_minutes: fixed ? 0 : draft.offsetMinutes,
    sound: draft.sound,
    volume_percent: draft.volumePercent,
    ramp_seconds: draft.rampSeconds,
    vibrate: draft.vibrate,
    challenges: CHALLENGE_TYPES.filter((t) => draft.challenges.includes(t)).map(challengeFor),
    challenge_mode: draft.challengeMode,
    snooze_max: draft.snoozeMax,
    snooze_minutes: draft.snoozeMinutes,
    max_ring_minutes: draft.maxRingMinutes,
    is_enabled: ctx.isEnabled ?? true,
  };
}

/** Alarm butuh izin kamera bila ada tantangan kamera. */
export function needsCamera(challenges: readonly { type: ChallengeType }[]): boolean {
  return challenges.some((c) => CAMERA_CHALLENGES.has(c.type));
}
