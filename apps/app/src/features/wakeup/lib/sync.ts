import {
  buildWakeNativeConfig,
  deterministicId,
  MEETING_ALARM_PREFIX,
  toWakeLogRow,
  WAKE_HORIZON_DAYS,
  wakeCheckin,
  wakeLogRecordSchema,
  wakeupSettingsSchema,
  type Occurrence,
  type RowOf,
  type WakeNativeConfig,
  type WakeupSettings,
} from '@lazy-breaker/core';
import type { LazyBreakerDb, Repository } from '@lazy-breaker/db';
import type { WakeAlarmPort } from '@lazy-breaker/platform';

/** Kunci Dexie `kv`. */
export const WAKE_CURSOR_KEY = 'wake-pull-cursor';
export const WAKE_APPLIED_KEY = 'wake-config-applied';

const DAY = 24 * 60 * 60_000;

export interface WakeRepos {
  logs: Repository<'wake_logs'>;
  checkins: Repository<'checkins'>;
}

export interface WakeSyncContext {
  db: LazyBreakerDb;
  wake: WakeAlarmPort;
  repos: WakeRepos;
  userId: string;
  deviceId: string;
  now: Date;
  timeZone: string;
  settings: WakeupSettings;
  /** Kejadian jadwal + sholat (sholat dihitung walau fitur sholat mati, lihat `wakeOccurrences`). */
  occurrences: (range: { start: Date; end: Date }) => Occurrence[];
}

/** `user_settings.wakeup` mentah → pengaturan lengkap dengan default. */
export function parseWakeupSettings(raw: unknown): WakeupSettings {
  const parsed = wakeupSettingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : wakeupSettingsSchema.parse({});
}

/** Check-in bangun yang lebih baik menang bila satu pagi punya beberapa alarm. */
const RANK: Record<RowOf<'checkins'>['status'], number> = {
  done: 3,
  late: 2,
  missed: 1,
  skipped: 0,
};

/** Alarm rapat bukan alarm bangun: tidak masuk riwayat bangun, check-in, maupun bonus. */
function isMeetingLog(raw: unknown): boolean {
  const id = (raw as { alarmId?: unknown } | null)?.alarmId;
  return typeof id === 'string' && id.startsWith(MEETING_ALARM_PREFIX);
}

/**
 * Tarik log alarm dari native → `wake_logs` + check-in `wake` (08 §7–§8). Id log dibuat native,
 * jadi tarik ulang tidak menggandakan. Mengembalikan log baru yang selesai dengan tantangan.
 */
export async function pullWakeLogs(
  ctx: Pick<WakeSyncContext, 'db' | 'wake' | 'repos' | 'userId' | 'deviceId' | 'timeZone'>,
): Promise<number> {
  const cursor = (await ctx.db.kv.get(WAKE_CURSOR_KEY))?.value;
  const result = await ctx.wake.pullLogs(typeof cursor === 'string' ? cursor : null);
  let written = 0;
  for (const raw of result.logs) {
    if (isMeetingLog(raw)) continue;
    const parsed = wakeLogRecordSchema.safeParse(raw);
    if (!parsed.success) {
      console.warn('Log Wake Up dari native tidak valid', parsed.error);
      continue;
    }
    const row = toWakeLogRow(parsed.data, { userId: ctx.userId, deviceId: ctx.deviceId });
    const existing = await ctx.db.rows('wake_logs').get(row.id);
    if (
      existing &&
      existing.dismissed_at === row.dismissed_at &&
      existing.dismissed_by === row.dismissed_by &&
      existing.snooze_count === row.snooze_count
    ) {
      continue;
    }
    if (existing) {
      const { id, ...patch } = row;
      await ctx.repos.logs.update(id, patch);
    } else {
      // Log hanya dari alarm yang masih ada; alarm yang sudah dihapus permanen → null (FK).
      const alarm = row.alarm_id ? await ctx.db.rows('wake_alarms').get(row.alarm_id) : undefined;
      await ctx.repos.logs.create(
        { ...row, alarm_id: alarm ? row.alarm_id : null },
        { id: row.id },
      );
    }
    written += 1;

    const checkin = wakeCheckin(row, ctx.timeZone);
    if (!checkin) continue;
    const checkinId = deterministicId(['checkins', ctx.userId, 'wake', '', checkin.occurrenceDate]);
    const current = await ctx.repos.checkins.get(checkinId);
    if (current && RANK[current.status] >= RANK[checkin.status]) continue;
    await ctx.repos.checkins.create({
      source: 'wake',
      event_id: null,
      prayer: null,
      occurrence_date: checkin.occurrenceDate,
      status: checkin.status,
      checked_at: row.dismissed_at ?? row.scheduled_for,
      note: null,
    });
  }
  await ctx.db.kv.put({ key: WAKE_CURSOR_KEY, value: result.cursor });
  return written;
}

/** Bangun konfigurasi untuk HP ini dan kirim bila berbeda dari yang terakhir dikirim. */
export async function runWakeSync(
  ctx: WakeSyncContext,
): Promise<{ config: WakeNativeConfig; applied: boolean }> {
  await pullWakeLogs(ctx);
  const alarms = (await ctx.db.rows('wake_alarms').toArray()).filter(
    (a) => a.user_id === ctx.userId,
  );
  const config = buildWakeNativeConfig({
    now: ctx.now,
    deviceId: ctx.deviceId,
    timezone: ctx.timeZone,
    alarms,
    occurrences: ctx.occurrences({
      start: ctx.now,
      end: new Date(ctx.now.getTime() + (WAKE_HORIZON_DAYS + 1) * DAY),
    }),
    meetingAlarms: ctx.settings.meetingAlarms,
    headphoneVolumeCapPercent: ctx.settings.headphoneVolumeCapPercent,
    sickModeUntil: ctx.settings.sickModeUntil,
    mute: ctx.settings.alarmMute,
  });
  const fingerprint = JSON.stringify({ ...config, generatedAt: null });
  const last = (await ctx.db.kv.get(WAKE_APPLIED_KEY))?.value;
  const applied = last !== fingerprint;
  if (applied) {
    await ctx.wake.applyConfig(config);
    await ctx.db.kv.put({ key: WAKE_APPLIED_KEY, value: fingerprint });
  }
  return { config, applied };
}
