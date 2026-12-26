import { z } from 'zod';
import { challengeTypeSchema, type RowOf } from '../schemas';
import { toLocalDay, type LocalDay } from '../time';

export type WakeLogRow = RowOf<'wake_logs'>;
/** Bentuk minimum yang dibaca; `dismissed_by` longgar agar baris mentah (mis. Guard) bisa dipakai. */
interface WakeLogLike {
  scheduled_for: string;
  rang_at: string | null;
  dismissed_at: string | null;
  dismissed_by: string | null;
  snooze_count: number;
}

/** 08 §7: bangun tepat waktu = tantangan selesai ≤ 5 menit setelah berbunyi, tanpa snooze. */
export const WAKE_ON_TIME_SECONDS = 5 * 60;

const iso = z.iso.datetime({ offset: true });

/** Hasil satu tantangan (08 §8), dari native. */
export const challengeResultSchema = z.object({
  type: challengeTypeSchema,
  passed: z.boolean(),
  seconds: z.number().min(0),
  attempts: z.number().int().min(0),
});
export type ChallengeResult = z.infer<typeof challengeResultSchema>;

/** Log alarm dari `WakeAlarmPlugin.pullLogs`; id dibuat native (UUID) agar tarik ulang idempoten. */
export const wakeLogRecordSchema = z.object({
  id: z.uuid(),
  alarmId: z.uuid().nullable(),
  scheduledFor: iso,
  rangAt: iso.nullable(),
  dismissedAt: iso.nullable(),
  dismissedBy: z.enum(['challenge', 'fallback', 'timeout', 'cancelled', 'emergency']).nullable(),
  snoozeCount: z.number().int().min(0),
  challengeResults: z.array(challengeResultSchema),
});
export type WakeLogRecord = z.infer<typeof wakeLogRecordSchema>;

/** Kolom `wake_logs` yang diisi dari log native (sisanya diisi repository). */
export function toWakeLogRow(
  record: WakeLogRecord,
  owner: { userId: string; deviceId: string | null },
): Omit<WakeLogRow, 'user_id' | 'created_at' | 'updated_at'> {
  return {
    id: record.id,
    alarm_id: record.alarmId,
    device_id: owner.deviceId,
    scheduled_for: record.scheduledFor,
    rang_at: record.rangAt,
    dismissed_at: record.dismissedAt,
    dismissed_by: record.dismissedBy,
    snooze_count: record.snoozeCount,
    challenge_results: record.challengeResults,
  };
}

function secondsToWake(log: WakeLogLike): number | null {
  if (log.dismissed_at === null) return null;
  const rang = Date.parse(log.rang_at ?? log.scheduled_for);
  return (Date.parse(log.dismissed_at) - rang) / 1000;
}

const UNCOUNTED: readonly (string | null)[] = [null, 'cancelled', 'emergency'];

/** Alarmnya sampai selesai: bukan dibatalkan, dibungkam, atau masih berbunyi. */
export function isWakeCounted(log: Pick<WakeLogLike, 'dismissed_by'>): boolean {
  return !UNCOUNTED.includes(log.dismissed_by);
}

export function isWakeOnTime(log: WakeLogLike): boolean {
  if (log.dismissed_by !== 'challenge' || log.snooze_count > 0) return false;
  const seconds = secondsToWake(log);
  return seconds !== null && seconds <= WAKE_ON_TIME_SECONDS;
}

/**
 * Check-in `wake` dari satu log (08 §7): `done` bila tepat waktu, `missed` bila alarm habis
 * waktunya, selain itu `late`. Alarm yang dibatalkan, dibungkam atau dihentikan darurat, atau belum
 * selesai tidak dicatat: di rumah sakit, alarm yang dimatikan bukan tanda malas bangun.
 */
export function wakeCheckin(
  log: WakeLogLike,
  timeZone: string,
): { occurrenceDate: LocalDay; status: 'done' | 'late' | 'missed' } | null {
  if (!isWakeCounted(log)) return null;
  const occurrenceDate = toLocalDay(log.scheduled_for, timeZone);
  if (log.dismissed_by === 'timeout') return { occurrenceDate, status: 'missed' };
  return { occurrenceDate, status: isWakeOnTime(log) ? 'done' : 'late' };
}

export interface WakeStats {
  /** Alarm yang selesai (dibatalkan dan darurat tidak dihitung). */
  total: number;
  onTime: number;
  onTimeRatio: number | null;
  /** Rata-rata detik dari berbunyi sampai mati, tanpa alarm yang habis waktunya. */
  averageSecondsToWake: number | null;
  /** Tantangan dengan rata-rata waktu terlama. */
  hardestChallenge: ChallengeResult['type'] | null;
  /** Alarm yang dibungkam atau dihentikan darurat. */
  emergencies: number;
}

/** Statistik Wake Up (08 §8). */
export function wakeStats(logs: readonly WakeLogRow[]): WakeStats {
  const finished = logs.filter(isWakeCounted);
  const onTime = finished.filter(isWakeOnTime).length;
  const durations = finished
    .filter((l) => l.dismissed_by !== 'timeout')
    .map(secondsToWake)
    .filter((s): s is number => s !== null);

  const perType = new Map<ChallengeResult['type'], { seconds: number; count: number }>();
  for (const log of finished) {
    for (const raw of log.challenge_results) {
      const parsed = challengeResultSchema.safeParse(raw);
      if (!parsed.success) continue;
      const entry = perType.get(parsed.data.type) ?? { seconds: 0, count: 0 };
      entry.seconds += parsed.data.seconds;
      entry.count += 1;
      perType.set(parsed.data.type, entry);
    }
  }
  let hardest: WakeStats['hardestChallenge'] = null;
  let worst = -1;
  for (const [type, { seconds, count }] of perType) {
    const mean = seconds / count;
    if (mean > worst) {
      worst = mean;
      hardest = type;
    }
  }

  return {
    total: finished.length,
    onTime,
    onTimeRatio: finished.length > 0 ? onTime / finished.length : null,
    averageSecondsToWake:
      durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
    hardestChallenge: hardest,
    emergencies: logs.filter((l) => l.dismissed_by === 'emergency').length,
  };
}
