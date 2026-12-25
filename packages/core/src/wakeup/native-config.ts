import { z } from 'zod';
import { challengeSchema, quietModeSchema, type Challenge } from '../schemas';
import { meetingAlarmTimes, type Occurrence } from '../schedule';
import { fallbackClock, resolveAlarmTimes, type WakeAlarmRow } from './alarm-times';
import { activeMute, type AlarmMute } from './mute';

/**
 * Naikkan bila bentuk lama tidak bisa dibaca lagi; Kotlin menolak versi yang tidak dikenalnya.
 * Tambahan opsional (`mute`, `dismiss`) tidak menaikkannya: sesudah aplikasi diperbarui, alarm yang tersimpan
 * harus tetap berbunyi sebelum aplikasi sempat dibuka.
 */
export const WAKE_CONFIG_VERSION = 1;
/** 08 §3: native menerima waktu bunyi tertaut untuk 7 hari ke depan. */
export const WAKE_HORIZON_DAYS = 7;

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const iso = z.iso.datetime({ offset: true });

/** Kontrak TS ↔ Kotlin (08 §3). Kotlin memakai data class dengan nama field yang sama. */
export const wakeNativeConfigSchema = z.object({
  version: z.literal(WAKE_CONFIG_VERSION),
  generatedAt: iso,
  deviceId: z.string().min(1),
  timezone: z.string().min(1),
  alarms: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string(),
      timeMode: z.enum(['fixed', 'linked_event', 'linked_prayer']),
      /** Alarm `fixed` berulang: native terus menghitung sendiri setelah `times` habis. */
      repeat: z.object({ clock, days: z.array(z.number().int().min(1).max(7)) }).nullable(),
      /** Alarm tertaut: jam lokal terakhir yang diketahui, dipakai setelah `times` habis. */
      fallbackClock: clock.nullable(),
      /** Waktu bunyi `horizon` hari ke depan, urut. */
      times: z.array(iso),
      sound: z.string().min(1),
      volumePercent: z.number().int().min(10).max(100),
      rampSeconds: z.number().int().min(0).max(120),
      vibrate: z.boolean(),
      challenges: z.array(challengeSchema).min(1),
      challengeMode: z.enum(['sequence', 'random_one']),
      snoozeMax: z.number().int().min(0).max(5),
      snoozeMinutes: z.number().int().min(1).max(30),
      maxRingMinutes: z.number().int().min(3).max(60),
      /** `button`: berhenti dengan satu tombol, tanpa tantangan (alarm rapat). */
      dismiss: z.literal('button').optional(),
    }),
  ),
  headphoneVolumeCapPercent: z.number().int().min(10).max(100),
  /** Mode Sakit (08 §4): selama aktif, native mengganti tantangan kamera dengan matematika. */
  sickModeUntil: iso.nullable(),
  /** Semua alarm dibungkam; `until: null` = sampai dinyalakan lagi. */
  mute: z.object({ until: iso.nullable(), mode: quietModeSchema }).nullable(),
});

export type WakeNativeConfig = z.infer<typeof wakeNativeConfigSchema>;
export type WakeNativeAlarm = WakeNativeConfig['alarms'][number];

export interface WakeConfigInput {
  now: Date;
  deviceId: string;
  timezone: string;
  alarms: readonly WakeAlarmRow[];
  /** Kejadian jadwal + sholat untuk `now … now + 7 hari` (lihat `AlarmTimesContext`). */
  occurrences: readonly Occurrence[];
  /** Alarm rapat tim: id rapat → menit sebelum mulai. */
  meetingAlarms: Readonly<Record<string, number>>;
  headphoneVolumeCapPercent: number;
  sickModeUntil: string | null;
  mute: AlarmMute | null;
}

/** Tantangan cadangan bila daftar kosong: alarm wajib selalu punya cara dimatikan (08 §1). */
const DEFAULT_CHALLENGE: Challenge = { type: 'face', holdSeconds: 3, requireEyesOpen: true };

/** Alarm rapat bukan baris `wake_alarms`; awalan ini membedakan lognya dari alarm bangun. */
export const MEETING_ALARM_PREFIX = 'meeting:';

function meetingAlarms(input: WakeConfigInput): WakeNativeAlarm[] {
  const times = meetingAlarmTimes(
    input.occurrences,
    input.meetingAlarms,
    input.now,
    WAKE_HORIZON_DAYS,
  );
  return [...times].map(([id, alarm]) => ({
    id: `${MEETING_ALARM_PREFIX}${id}`,
    label: alarm.title,
    timeMode: 'fixed',
    // Tanpa aturan cadangan: rapat bisa dibatalkan, jadi hanya waktu yang pasti yang dibunyikan.
    repeat: null,
    fallbackClock: null,
    times: alarm.times.map((t) => t.toISOString()),
    sound: 'builtin:loud_1',
    volumePercent: 100,
    rampSeconds: 5,
    vibrate: true,
    challenges: [{ type: 'math', questions: 1, difficulty: 'easy' }],
    challengeMode: 'sequence',
    snoozeMax: 0,
    snoozeMinutes: 5,
    maxRingMinutes: 3,
    dismiss: 'button',
  }));
}

function hhmm(time: string): string {
  return time.slice(0, 5);
}

/**
 * Konfigurasi alarm untuk HP ini (08 §3). Alarm dengan `device_id` kosong berbunyi di semua
 * HP Android pengguna; alarm tanpa waktu bunyi di horizon dan tanpa aturan berulang dibuang.
 */
export function buildWakeNativeConfig(input: WakeConfigInput): WakeNativeConfig {
  const ctx = {
    now: input.now,
    horizonDays: WAKE_HORIZON_DAYS,
    timeZone: input.timezone,
    occurrences: input.occurrences,
  };
  const alarms: WakeNativeAlarm[] = [];
  for (const alarm of input.alarms) {
    if (!alarm.is_enabled || alarm.deleted_at !== null) continue;
    if (alarm.device_id !== null && alarm.device_id !== input.deviceId) continue;
    const times = resolveAlarmTimes(alarm, ctx);
    const repeat =
      alarm.time_mode === 'fixed' &&
      alarm.once_date === null &&
      alarm.alarm_time !== null &&
      alarm.repeat_days.length > 0
        ? { clock: hhmm(alarm.alarm_time), days: [...alarm.repeat_days].sort((a, b) => a - b) }
        : null;
    if (times.length === 0 && repeat === null) continue;
    alarms.push({
      id: alarm.id,
      label: alarm.label,
      timeMode: alarm.time_mode,
      repeat,
      fallbackClock: alarm.time_mode === 'fixed' ? null : fallbackClock(times, input.timezone),
      times: times.map((t) => t.toISOString()),
      sound: alarm.sound,
      volumePercent: alarm.volume_percent,
      rampSeconds: alarm.ramp_seconds,
      vibrate: alarm.vibrate,
      challenges: alarm.challenges.length > 0 ? alarm.challenges : [DEFAULT_CHALLENGE],
      challengeMode: alarm.challenge_mode,
      snoozeMax: alarm.snooze_max,
      snoozeMinutes: alarm.snooze_minutes,
      maxRingMinutes: alarm.max_ring_minutes,
    });
  }
  return {
    version: WAKE_CONFIG_VERSION,
    generatedAt: input.now.toISOString(),
    deviceId: input.deviceId,
    timezone: input.timezone,
    alarms: [...alarms, ...meetingAlarms(input)],
    headphoneVolumeCapPercent: input.headphoneVolumeCapPercent,
    sickModeUntil: input.sickModeUntil,
    mute: activeMute(input.mute, input.now),
  };
}
