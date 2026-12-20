import type { SyncTableName } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { computeAll, useScheduleContext, useScheduleRows } from '@/features/schedule';
import { withAllPrayers } from './hooks';
import { parseWakeupSettings, runWakeSync } from './sync';

/** Dipancarkan layar Wake Up setelah alarm/pengaturan berubah, agar langsung dijadwalkan ulang. */
export const WAKE_CHANGED = 'lb:wake-changed';
const DEBOUNCE_MS = 1_500;
const REFRESH_MS = 30 * 60_000;
/** Perubahan tabel ini mengubah waktu bunyi (alarm, jadwal tertaut, sholat, zona waktu). */
const WATCHED: SyncTableName[] = [
  'wake_alarms',
  'events',
  'event_exceptions',
  'user_settings',
  'profiles',
];

/**
 * Menjaga jadwal alarm native sesuai data (08 §3): dikirim ulang saat app dibuka/kembali ke
 * depan, setelah sync, saat alarm/jadwal/pengaturan berubah, dan tiap 30 menit. Log alarm
 * ditarik di putaran yang sama. Alarm yang baru dimatikan membuka layar pagi (08 §7).
 */
export function useWakeSync(): void {
  const { db, session } = useData();
  const platform = usePlatform();
  const navigate = useNavigate();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const logs = useRepository('wake_logs');
  const checkins = useRepository('checkins');
  const userId = session?.userId;
  const settingsRow = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  const signature = useLiveRows(async () => {
    const parts = await Promise.all(
      WATCHED.map(async (table) => {
        const all = await db.table<{ updated_at?: string }>(table).toArray();
        const latest = all.reduce(
          (max, r) => (r.updated_at && r.updated_at > max ? r.updated_at : max),
          '',
        );
        return `${String(all.length)}:${latest}`;
      }),
    );
    return parts.join('|');
  }, [db]);
  const [tick, setTick] = useState(0);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  const run = useCallback(async () => {
    if (!userId || !rows || !ctx || settingsRow === undefined || !logs || !checkins) return;
    const now = new Date();
    const deviceId = await currentDeviceId(platform, userId, now.getTime());
    // Alarm Subuh tetap berfungsi walau pengingat/kunci sholat dimatikan pengguna.
    const prayerCtx = withAllPrayers(ctx);
    await runWakeSync({
      db,
      wake: platform.wakeAlarm,
      repos: { logs, checkins },
      userId,
      deviceId,
      now,
      timeZone: ctx.timeZone,
      settings: parseWakeupSettings(settingsRow?.wakeup),
      occurrences: (range) => computeAll(rows, prayerCtx, range),
    });
  }, [db, userId, rows, ctx, settingsRow, logs, checkins, platform]);

  const schedule = useCallback(() => {
    chain.current = chain.current
      .then(run)
      .catch((error: unknown) => console.warn('Sinkron Wake Up gagal', error));
  }, [run]);

  useEffect(() => {
    const timer = setTimeout(schedule, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [schedule, signature, tick]);

  useEffect(() => {
    const interval = setInterval(() => setTick((n) => n + 1), REFRESH_MS);
    const onChange = () => setTick((n) => n + 1);
    const onVisible = () => {
      if (document.visibilityState === 'visible') setTick((n) => n + 1);
    };
    window.addEventListener(WAKE_CHANGED, onChange);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener(WAKE_CHANGED, onChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(
    () =>
      platform.wakeAlarm.onDismissed(() => {
        setTick((n) => n + 1);
        void navigate('/wakeup/morning');
      }),
    [platform, navigate],
  );
}

/** Minta sinkron Wake Up segera (setelah alarm/pengaturan diubah dari layar ini). */
export function notifyWakeChanged(): void {
  window.dispatchEvent(new Event(WAKE_CHANGED));
}
