import { defaultUserSettings, type SyncTableName } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import type { GuardInterruption } from '@lazy-breaker/platform';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { finishSession, useTimerStore } from '@/features/productivity';
import { computeAll, useScheduleContext, useScheduleRows } from '@/features/schedule';
import { guardUserSettings, runGuardSync } from './sync';
import { useGuardUi } from './ui-store';

/** Dipancarkan layar Guard setelah pengaturan/aplikasi berubah, supaya konfigurasi langsung dikirim. */
export const GUARD_CHANGED = 'lb:guard-changed';
export function notifyGuardChanged(): void {
  window.dispatchEvent(new Event(GUARD_CHANGED));
}
const DEBOUNCE_MS = 2_000;
const REFRESH_MS = 15 * 60_000;
/** Tabel yang memengaruhi kuota/konfigurasi; perubahan apa pun memicu sinkron ulang. */
const WATCHED: SyncTableName[] = [
  'activity_sessions',
  'activity_types',
  'guard_apps',
  'app_usage_daily',
  'quota_ledger',
  'checkins',
  'wake_logs',
  'user_settings',
  'profiles',
];

/**
 * Menjaga native Guard tetap sesuai data (04 §3): konfigurasi dikirim ulang saat app dibuka,
 * setelah sync, setelah sesi selesai, saat jadwal/pengaturan berubah, dan tiap 15 menit.
 * Juga meneruskan navigasi dari layar blokir dan menangani sesi yang terputus (04 §2.7).
 */
export function useGuardSync(): void {
  const { db, session } = useData();
  const platform = usePlatform();
  const navigate = useNavigate();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const usage = useRepository('app_usage_daily');
  const events = useRepository('guard_events');
  const ledger = useRepository('quota_ledger');
  const sessionsRepo = useRepository('activity_sessions');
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

  const settings = guardUserSettings(defaultUserSettings(), settingsRow);
  const settingsKey = JSON.stringify(settings);

  const handleInterruption = useCallback(
    async (interruption: GuardInterruption) => {
      if (!userId || !sessionsRepo) return;
      const running = await db
        .rows('activity_sessions')
        .filter((s) => s.user_id === userId && s.ended_at === null && s.deleted_at === null)
        .first();
      if (!running) return;
      // Bandingkan sebagai waktu: native memakai format ISO yang bisa berbeda.
      if (
        Math.abs(Date.parse(running.started_at) - Date.parse(interruption.sessionStartedAt)) > 1000
      ) {
        return;
      }
      const timer = useTimerStore.getState();
      await finishSession(sessionsRepo, running, {
        endedAt: new Date(interruption.at),
        pausedAt: timer.local[running.id]?.pausedAt ?? null,
        pomodoro: settings.productivity.pomodoro,
      });
      timer.clearLocal(running.id);
      const [type, app] = await Promise.all([
        db.rows('activity_types').get(running.activity_type_id),
        db
          .rows('guard_apps')
          .filter((a) => a.app_id === interruption.appId)
          .first(),
      ]);
      useGuardUi.getState().setInterrupted({
        activityTypeId: running.activity_type_id,
        activityName: type?.name ?? '',
        appName: app?.display_name ?? interruption.appId,
        at: interruption.at,
      });
    },
    // settingsKey mewakili isi settings (objek baru tiap render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, userId, sessionsRepo, settingsKey],
  );

  const run = useCallback(async () => {
    if (!userId || !rows || !ctx || settingsRow === undefined || !usage || !events || !ledger)
      return;
    const now = new Date();
    const deviceId = await currentDeviceId(platform, userId, now.getTime());
    const result = await runGuardSync({
      db,
      guard: platform.guard,
      repos: { usage, events, ledger },
      userId,
      deviceId,
      now,
      timeZone: ctx.timeZone,
      dayStart: ctx.dayStart,
      settings,
      occurrences: (range) => computeAll(rows, ctx, range),
    });
    if (result.interruption) await handleInterruption(result.interruption);
    // settingsKey mewakili isi settings (objek baru tiap render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    db,
    userId,
    rows,
    ctx,
    settingsRow,
    usage,
    events,
    ledger,
    platform,
    settingsKey,
    handleInterruption,
  ]);

  // Satu putaran pada satu waktu: putaran berikutnya menunggu yang sedang berjalan.
  const schedule = useCallback(() => {
    chain.current = chain.current
      .then(run)
      .catch((error: unknown) => console.warn('Sinkron Lazy Guard gagal', error));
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
    window.addEventListener(GUARD_CHANGED, onChange);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener(GUARD_CHANGED, onChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const interruptionRef = useRef(handleInterruption);
  useEffect(() => {
    interruptionRef.current = handleInterruption;
  });

  useEffect(
    () =>
      platform.guard.onEvent((event) => {
        if (event.kind === 'session_interrupted') {
          const d = event.details;
          void interruptionRef.current({
            at: typeof d.at === 'string' ? d.at : event.at,
            appId: event.appId ?? '',
            sessionStartedAt: typeof d.sessionStartedAt === 'string' ? d.sessionStartedAt : '',
          });
        } else {
          setTick((n) => n + 1);
        }
      }),
    [platform],
  );

  useEffect(() => platform.guard.onNavigate((route) => void navigate(route)), [platform, navigate]);
}
