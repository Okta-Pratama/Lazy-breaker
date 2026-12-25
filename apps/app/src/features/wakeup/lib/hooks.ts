import {
  meetingAlarmTimes,
  PRAYER_ORDER,
  resolveAlarmTimes,
  type AlarmMute,
  type RowOf,
  type WakeupSettings,
} from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import {
  computeAll,
  useScheduleContext,
  useScheduleRows,
  type ScheduleContext,
} from '@/features/schedule';
import { notifyWakeChanged } from './events';
import { parseWakeupSettings } from './sync';

const DAY = 24 * 60 * 60_000;

/** Alarm milik pengguna yang belum dihapus, urut menurut pembuatan. `undefined` = memuat. */
export function useWakeAlarms(): RowOf<'wake_alarms'>[] | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return undefined;
    const rows = await db.rows('wake_alarms').toArray();
    return rows
      .filter((r) => r.user_id === userId && r.deleted_at === null)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [db, userId]);
}

export function useWakeLogs(): RowOf<'wake_logs'>[] | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return undefined;
    const rows = await db.rows('wake_logs').toArray();
    return rows
      .filter((r) => r.user_id === userId)
      .sort((a, b) => b.scheduled_for.localeCompare(a.scheduled_for));
  }, [db, userId]);
}

export function useWakeSettings(): WakeupSettings | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(() => (row === undefined ? undefined : parseWakeupSettings(row?.wakeup)), [row]);
}

let queue: Promise<unknown> = Promise.resolve();

/** Ubah sebagian `user_settings.wakeup`; diantrekan agar klik beruntun tidak saling menimpa. */
export function updateWakeSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: Partial<WakeupSettings>,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    await repo.update(userId, { wakeup: { ...parseWakeupSettings(row.wakeup), ...patch } });
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Konteks jadwal dengan semua waktu sholat aktif: alarm Subuh tidak bergantung pengingat sholat. */
export function withAllPrayers(ctx: ScheduleContext): ScheduleContext {
  return {
    ...ctx,
    settings: {
      ...ctx.settings,
      prayer: { ...ctx.settings.prayer, enabled: true, enabledPrayers: [...PRAYER_ORDER] },
    },
  };
}

/** Waktu bunyi berikutnya per alarm (7 hari ke depan), untuk daftar & form. */
export function useNextRings(
  alarms: readonly RowOf<'wake_alarms'>[] | undefined,
  now: Date,
  /** Alarm rapat (id → menit sebelum) ikut dihitung untuk `first`. */
  meetings?: Readonly<Record<string, number>>,
):
  | { next: Map<string, Date>; first: Date | null; timeZone: string; hasLocation: boolean }
  | undefined {
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  return useMemo(() => {
    if (!alarms || !rows || !ctx) return undefined;
    const range = { start: now, end: new Date(now.getTime() + 8 * DAY) };
    const occurrences = computeAll(rows, withAllPrayers(ctx), range);
    const next = new Map<string, Date>();
    for (const alarm of alarms) {
      const first = resolveAlarmTimes(alarm, {
        now,
        horizonDays: 7,
        timeZone: ctx.timeZone,
        occurrences,
      })[0];
      if (first) next.set(alarm.id, first);
    }
    const times = [
      ...next.values(),
      ...[...meetingAlarmTimes(occurrences, meetings ?? {}, now, 7).values()].flatMap(
        (m) => m.times,
      ),
    ];
    const first = times.sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
    return { next, first, timeZone: ctx.timeZone, hasLocation: ctx.location !== null };
  }, [alarms, rows, ctx, now, meetings]);
}

/** Bungkam semua alarm, atau `null` untuk membunyikannya lagi; HP langsung diberi tahu. */
export function useSetMute(): (mute: AlarmMute | null) => Promise<void> {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    async (alarmMute) => {
      if (!repo || !userId) return;
      await updateWakeSettings(db, repo, userId, { alarmMute });
      notifyWakeChanged();
    },
    [db, repo, userId],
  );
}
