import {
  nextOnceDate,
  TONE_SOUNDS,
  type Challenge,
  type LocalDay,
  type PrayerName,
  type RowOf,
  type WakeupSettings,
} from '@lazy-breaker/core';

export type AlarmRow = RowOf<'wake_alarms'>;
export type ChallengeType = Challenge['type'];
export type TimeMode = AlarmRow['time_mode'];
/** Yang perlu diketahui dari sebuah jadwal untuk ditautkan. */
export type LinkableEvent = Pick<RowOf<'events'>, 'id' | 'title' | 'kind'>;

/** Pose, dance, dan cari benda dihapus agar APK ringan dan alarm tidak rapuh (About #132). */
export const CHALLENGE_TYPES: readonly ChallengeType[] = ['face', 'math'];
export const CAMERA_CHALLENGES: ReadonlySet<ChallengeType> = new Set(['face']);

/** Isian form alarm (08 §2). Disimpan sebagai baris `wake_alarms` lewat `draftToRow`. */
export interface AlarmDraft {
  /** Boleh kosong: dipakai nama jadwal, nama sholat, atau "Alarm". */
  label: string;
  timeMode: TimeMode;
  /** `HH:MM` untuk mode `fixed`. */
  time: string;
  /** Hari ISO 1–7; kosong = sekali (tanggal dihitung saat disimpan). */
  repeatDays: number[];
  /**
   * Tanggal alarm sekali yang dipasang untuk hari tertentu (dari Asisten). Formulirnya tidak punya
   * isian ini, jadi dibawa apa adanya supaya mengubah namanya tidak memindahkan harinya.
   */
  onceDate: LocalDay | null;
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

export type DraftError = 'timeRequired' | 'eventRequired';

/** Kapan alarm bertautan berbunyi: dihitung dari mulai atau selesainya; negatif = sebelumnya. */
export interface Moment {
  anchor: AlarmDraft['linkedAnchor'];
  offset: number;
}
export type LinkKind = 'event' | 'sleep' | 'prayer';

/** Bawaan jadwal biasa dan sholat; sama dengan yang ditawarkan halaman jadwalnya. */
const BEFORE_START: Moment = { anchor: 'start', offset: -10 };
/** Alarm yang ikut jadwal tidur hampir selalu alarm bangun. */
const AT_WAKE: Moment = { anchor: 'end', offset: 0 };

const at = (anchor: Moment['anchor'], ...offsets: number[]): Moment[] =>
  offsets.map((offset) => ({ anchor, offset }));
const MOMENTS: Record<LinkKind, readonly Moment[]> = {
  // "Sebelum selesai" sengaja tidak ada: dulu bawaannya, dan alarm kuliah berbunyi di akhir kuliah.
  event: [...at('start', -120, -90, -60, -45, -30, -20, -15, -10, -5, 0), ...at('end', 0)],
  sleep: [...at('end', -30, -15, -10, -5, 0), ...at('start', -60, -30, -15, 0)],
  prayer: at('start', -60, -45, -30, -20, -15, -10, -5, 0, 5, 10, 15, 30),
};

export const linkKind = (event: Pick<LinkableEvent, 'kind'> | undefined): LinkKind =>
  event?.kind === 'sleep' ? 'sleep' : 'event';

export const momentKey = ({ anchor, offset }: Moment) => `${anchor}:${String(offset)}`;

export function parseMoment(key: string): Moment {
  const [anchor, offset] = key.split(':');
  return { anchor: anchor === 'end' ? 'end' : 'start', offset: Number(offset) };
}

export function defaultDraft(settings: WakeupSettings): AlarmDraft {
  return {
    label: '',
    timeMode: 'fixed',
    time: '05:00',
    repeatDays: [1, 2, 3, 4, 5],
    onceDate: null,
    linkedEventId: null,
    linkedAnchor: 'start',
    linkedPrayer: 'subuh',
    offsetMinutes: BEFORE_START.offset,
    sound: TONE_SOUNDS[0],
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

const isOffered = (kind: LinkKind, moment: Moment) =>
  MOMENTS[kind].some((m) => momentKey(m) === momentKey(moment));

/** Pilihan waktu bunyi; nilai yang tidak lazim (dari halaman jadwal, alarm lama) ikut di urutannya. */
export function momentChoices(kind: LinkKind, current: Moment): Moment[] {
  const list = [...MOMENTS[kind]];
  if (isOffered(kind, current)) return list;
  const next = list.findIndex((m) => m.anchor === current.anchor && m.offset > current.offset);
  const last = list.findLastIndex((m) => m.anchor === current.anchor);
  list.splice(next === -1 ? last + 1 : next, 0, current);
  return list;
}

const momentPatch = (event: Pick<LinkableEvent, 'kind'> | undefined) => {
  const { anchor, offset } = linkKind(event) === 'sleep' ? AT_WAKE : BEFORE_START;
  return { linkedAnchor: anchor, offsetMinutes: offset };
};

/** Nama yang diambil dari jadwalnya, dipotong sepanjang nama alarm. */
export const eventName = (event: Pick<LinkableEvent, 'title'>) => event.title.slice(0, 60).trim();

/** Yang berubah saat jadwal lain dipilih. Jamnya hanya ikut berubah bila jenisnya berbeda. */
export function pickEvent(
  draft: AlarmDraft,
  event: LinkableEvent | undefined,
  previous: LinkableEvent | undefined,
): Partial<AlarmDraft> {
  return {
    linkedEventId: event?.id ?? null,
    ...(previous && linkKind(previous) === linkKind(event) ? {} : momentPatch(event)),
    // Namanya dulu diambil dari jadwal lama; biarkan mengikuti yang baru.
    ...(previous && draft.label === eventName(previous) ? { label: '' } : {}),
  };
}

export function pickMode(
  draft: AlarmDraft,
  timeMode: TimeMode,
  events: readonly LinkableEvent[],
): Partial<AlarmDraft> {
  const [only, ...others] = events;
  if (timeMode === 'linked_event' && draft.linkedEventId === null && only && others.length === 0) {
    return { timeMode, ...pickEvent(draft, only, undefined) };
  }
  const moment: Moment = { anchor: 'start', offset: draft.offsetMinutes };
  if (timeMode === 'linked_prayer' && !isOffered('prayer', moment)) {
    return { timeMode, offsetMinutes: BEFORE_START.offset };
  }
  return { timeMode };
}

/**
 * Tautan `/wakeup/new?event=&anchor=&offset=` dari halaman jadwal; yang tidak sah diabaikan.
 * `?follow=event`: kembali dari menambah jadwal pertama, jadi langsung mengikutinya.
 */
export function draftFromLink(
  params: URLSearchParams,
  draft: AlarmDraft,
  events: readonly LinkableEvent[],
): AlarmDraft {
  const event = events.find((e) => e.id === params.get('event'));
  if (!event) {
    return params.get('follow') === 'event'
      ? { ...draft, ...pickMode(draft, 'linked_event', events) }
      : draft;
  }
  const anchor = params.get('anchor');
  const offset = Number(params.get('offset') ?? NaN);
  const chosen = Number.isInteger(offset) && Math.abs(offset) <= 240;
  return {
    ...draft,
    timeMode: 'linked_event',
    ...pickEvent(draft, event, undefined),
    ...(chosen && (anchor === 'start' || anchor === 'end')
      ? { linkedAnchor: anchor, offsetMinutes: offset }
      : {}),
  };
}

/** Cara mematikan alarm: satu pilihan untuk `challenges` dan `challenge_mode`. */
export const STOP_MODES = ['face_math', 'random', 'face', 'math'] as const;
export type StopMode = (typeof STOP_MODES)[number];

const STOP: Record<StopMode, Pick<AlarmDraft, 'challenges' | 'challengeMode'>> = {
  face_math: { challenges: ['face', 'math'], challengeMode: 'sequence' },
  random: { challenges: ['face', 'math'], challengeMode: 'random_one' },
  face: { challenges: ['face'], challengeMode: 'sequence' },
  math: { challenges: ['math'], challengeMode: 'sequence' },
};

export function stopMode(draft: Pick<AlarmDraft, 'challenges' | 'challengeMode'>): StopMode {
  if (!draft.challenges.includes('math')) return 'face';
  if (!draft.challenges.includes('face')) return 'math';
  return draft.challengeMode === 'random_one' ? 'random' : 'face_math';
}

export function stopPatch(mode: StopMode): Pick<AlarmDraft, 'challenges' | 'challengeMode'> {
  const { challenges, challengeMode } = STOP[mode];
  return { challenges: [...challenges], challengeMode };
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
  const challenges = row.challenges.map((c) => c.type);
  return {
    label: row.label,
    timeMode: row.time_mode,
    time: row.alarm_time?.slice(0, 5) ?? base.time,
    repeatDays: [...row.repeat_days].sort((a, b) => a - b),
    onceDate: row.once_date,
    linkedEventId: row.linked_event_id,
    linkedAnchor: row.linked_anchor ?? base.linkedAnchor,
    linkedPrayer: row.linked_prayer ?? base.linkedPrayer,
    offsetMinutes: row.time_mode === 'fixed' ? base.offsetMinutes : row.offset_minutes,
    sound: row.sound,
    volumePercent: row.volume_percent,
    rampSeconds: row.ramp_seconds,
    vibrate: row.vibrate,
    // Alarm lama yang semua tantangannya sudah dihapus dari aplikasi.
    challenges: challenges.length > 0 ? challenges : base.challenges,
    challengeMode: row.challenge_mode,
    snoozeMax: row.snooze_max,
    snoozeMinutes: row.snooze_minutes,
    maxRingMinutes: row.max_ring_minutes,
  };
}

export function validateDraft(draft: AlarmDraft): DraftError[] {
  const errors: DraftError[] = [];
  if (draft.timeMode === 'fixed' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) {
    errors.push('timeRequired');
  }
  if (draft.timeMode === 'linked_event' && draft.linkedEventId === null) {
    errors.push('eventRequired');
  }
  return errors;
}

export type AlarmInput = Omit<
  AlarmRow,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'
>;

/** Draf → kolom `wake_alarms` (urutan tantangan mengikuti `CHALLENGE_TYPES`). */
export function draftToRow(
  draft: AlarmDraft,
  /** `name`: dipakai bila namanya dikosongkan. */
  ctx: { now: Date; timeZone: string; name: string },
): AlarmInput {
  const fixed = draft.timeMode === 'fixed';
  const once = fixed && draft.repeatDays.length === 0;
  const next = nextOnceDate(draft.time, ctx.now, ctx.timeZone);
  return {
    device_id: null,
    label: draft.label.trim() || ctx.name,
    time_mode: draft.timeMode,
    alarm_time: fixed ? draft.time : null,
    repeat_days: fixed ? [...draft.repeatDays].sort((a, b) => a - b) : [],
    once_date: once ? (draft.onceDate && draft.onceDate > next ? draft.onceDate : next) : null,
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
    is_enabled: true,
  };
}

/** Alarm butuh izin kamera bila ada tantangan kamera. */
export function needsCamera(challenges: readonly { type: ChallengeType }[]): boolean {
  return challenges.some((c) => CAMERA_CHALLENGES.has(c.type));
}
