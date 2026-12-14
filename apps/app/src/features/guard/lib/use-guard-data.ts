import {
  dailyTotals,
  productiveDay,
  type GuardSettings,
  type LocalDay,
  type RowOf,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import type { GuardPermissions, GuardStatus } from '@lazy-breaker/platform';
import { useCallback, useEffect, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useProfile } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';

export interface GuardRows {
  ledger: RowOf<'quota_ledger'>[];
  usage: RowOf<'app_usage_daily'>[];
  events: RowOf<'guard_events'>[];
  apps: RowOf<'guard_apps'>[];
  sessions: RowOf<'activity_sessions'>[];
  types: RowOf<'activity_types'>[];
}

/** Baris Guard milik pengguna (live). `undefined` = memuat. */
export function useGuardRows(): GuardRows | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return undefined;
    const [ledger, usage, events, apps, sessions, types] = await Promise.all([
      db.rows('quota_ledger').toArray(),
      db.rows('app_usage_daily').toArray(),
      db.rows('guard_events').toArray(),
      db.rows('guard_apps').toArray(),
      db.rows('activity_sessions').toArray(),
      db.rows('activity_types').toArray(),
    ]);
    const mine = <T extends { user_id: string }>(rows: T[]) =>
      rows.filter((r) => r.user_id === userId);
    return {
      ledger: mine(ledger),
      usage: mine(usage),
      events: mine(events),
      apps: mine(apps).filter((a) => a.deleted_at === null),
      sessions: mine(sessions).filter((s) => s.deleted_at === null),
      types,
    };
  }, [db, userId]);
}

/** Zona waktu & awal hari pengguna + hari produktif sekarang. */
export function useGuardDay(
  now: Date,
): { timeZone: string; dayStart: string; today: LocalDay } | undefined {
  const profile = useProfile();
  if (profile === undefined) return undefined;
  const timeZone = profile?.timezone ?? 'Asia/Jakarta';
  const dayStart = profile?.day_start_time ?? '04:00';
  return { timeZone, dayStart, today: productiveDay(now, { timeZone, dayStart }) };
}

/** Menit produktif berbobot hari ini (untuk status Lazy Lock). */
export function productiveMinutesToday(
  rows: Pick<GuardRows, 'sessions' | 'types'>,
  day: { timeZone: string; dayStart: string; today: LocalDay },
  now: Date,
): number {
  const totals = dailyTotals(rows.sessions, rows.types, { ...day, now });
  return Math.floor((totals.get(day.today)?.weightedSeconds ?? 0) / 60);
}

export function lazyLockRequired(guard: GuardSettings, dailyTargetMinutes: number): number {
  return Math.ceil((dailyTargetMinutes * guard.lazyLock.minProgressPercent) / 100);
}

/** Id perangkat ini (baris `devices`). */
export function useDeviceId(): string | undefined {
  const platform = usePlatform();
  const { session } = useData();
  const userId = session?.userId;
  const [deviceId, setDeviceId] = useState<string>();
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    void currentDeviceId(platform, userId, Date.now()).then((id) => {
      if (alive) setDeviceId(id);
    });
    return () => {
      alive = false;
    };
  }, [platform, userId]);
  return deviceId;
}

export interface NativeGuardState {
  status: GuardStatus;
  permissions: GuardPermissions;
}

/**
 * Status native (izin & service), dibaca ulang saat jendela kembali fokus: pengguna sering
 * kembali dari layar pengaturan Android setelah memberi izin.
 */
export function useNativeGuard(): { state: NativeGuardState | null; refresh: () => void } {
  const platform = usePlatform();
  const [state, setState] = useState<NativeGuardState | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((n) => n + 1), []);
  useEffect(() => {
    if (!platform.guard.isSupported()) return;
    let alive = true;
    const load = async () => {
      const [status, permissions] = await Promise.all([
        platform.guard.getStatus(),
        platform.guard.getPermissionStatus(),
      ]);
      if (alive) setState({ status, permissions });
    };
    // Plugin gagal (mis. APK lama tanpa Guard): status tetap null, layar menampilkan memuat.
    load().catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [platform, version]);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refresh]);
  return { state, refresh };
}
