import { clampIdleMinutes, idleSince, type RowOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useEffect } from 'react';
import { useData } from '@/app/data/data-context';
import { usePlatform } from '@/app/use-platform';
import { useProductivitySettings } from './settings';
import { localOf, useTimerStore } from './timer-store';

type Session = RowOf<'activity_sessions'>;

const CHECK_EVERY_MS = 15_000;

/**
 * Batas idle (menit) untuk sesi berjalan: ruang tim memakai `spaces.settings.idleMinutes`,
 * Ruang Pribadi memakai pengaturan Produktif (0 = mati). `null` = tidak diawasi.
 */
export function useIdleMinutes(running: Session | null | undefined): number | null {
  const { db } = useData();
  const settings = useProductivitySettings();
  const spaceId = running?.space_id;
  const space = useLiveRows(
    () => (spaceId ? db.rows('spaces').get(spaceId) : Promise.resolve(undefined)),
    [db, spaceId],
  );
  if (!running || !settings) return null;
  if (space?.kind === 'team') {
    const raw: unknown = (space.settings as Record<string, unknown> | null)?.idleMinutes;
    return clampIdleMinutes(raw);
  }
  return settings.idleAutoPauseMinutes > 0 ? settings.idleAutoPauseMinutes : null;
}

/**
 * Mengawasi idle selama timer berjalan (11-fitur-tim §5.3). Hanya mencatat KAPAN idle mulai dan
 * kapan pengguna kembali (di penyimpanan lokal perangkat); keputusan menghitung atau membuang
 * diambil pengguna lewat dialog. Tidak ada pelacakan saat timer mati.
 */
export function useIdleWatch(
  running: Session | null | undefined,
  idleMinutes: number | null,
  /** Diam sebelum ini tidak dihitung: mulainya timer, atau mulainya lagi fokus setelah istirahat. */
  { since: startedAt }: { since: string | undefined },
) {
  const platform = usePlatform();
  const local = useTimerStore((s) => s.local);
  const patchLocal = useTimerStore((s) => s.patchLocal);
  const mine = localOf(local, running?.id);
  const paused = Boolean(mine.pausedAt);
  const pendingFrom = mine.idleFrom ?? null;
  const returned = Boolean(mine.idleReturnedAt);
  const sessionId = running?.id;

  // Pemeriksaan berkala: sudah melewati batas tanpa input?
  useEffect(() => {
    if (!sessionId || !startedAt || idleMinutes === null || paused || pendingFrom) return;
    const check = async () => {
      const since = idleSince({
        lastInputAt: await platform.idle.lastInputAt(),
        now: Date.now(),
        idleMinutes,
        startedAt,
      });
      if (since) patchLocal(sessionId, { idleFrom: since.toISOString(), idleReturnedAt: null });
    };
    const timer = window.setInterval(() => void check(), CHECK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [sessionId, startedAt, idleMinutes, paused, pendingFrom, platform, patchLocal]);

  // Input pertama setelah idle → tampilkan dialog. Jeda panjang yang terlewat pemeriksaan
  // berkala (tab disembunyikan, perangkat tidur) juga dikenali di sini.
  useEffect(() => {
    if (!sessionId || !startedAt || idleMinutes === null || paused || returned) return;
    return platform.idle.onActivity(({ at, previous }) => {
      const returnedAt = new Date(at).toISOString();
      if (pendingFrom) {
        patchLocal(sessionId, { idleReturnedAt: returnedAt });
        return;
      }
      const since = idleSince({ lastInputAt: previous, now: at, idleMinutes, startedAt });
      if (since) {
        patchLocal(sessionId, { idleFrom: since.toISOString(), idleReturnedAt: returnedAt });
      }
    });
  }, [sessionId, startedAt, idleMinutes, paused, pendingFrom, returned, platform, patchLocal]);

  return {
    idleFrom: pendingFrom,
    idleReturnedAt: mine.idleReturnedAt ?? null,
  };
}
