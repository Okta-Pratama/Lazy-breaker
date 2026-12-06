import {
  DEFAULT_READING_SESSION_RULES,
  readingSessionResult,
  reduceReadingSession,
  startReadingSession,
  type ReadingSessionEvent,
  type ReadingSessionRules,
  type ReadingSessionState,
  type RowOf,
} from '@lazy-breaker/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { usePlatform } from '@/app/use-platform';
import { useReaderIdleMinutes } from './hooks';

export type ReaderSessionStatus = 'checking' | 'conflict' | 'off' | 'running' | 'paused' | 'ended';

const TICK_MS = 15_000;
const iso = (ms: number) => new Date(ms).toISOString();

/**
 * Sesi Membaca otomatis (07 §4). Reducer murni di packages/core memutuskan jeda/selesai;
 * hook ini hanya menyalurkan event (aktivitas, visibilitas, tick) dan menyimpan hasil.
 *
 * Baris `activity_sessions` ditulis SAAT SESI BERAKHIR (sudah lengkap), bukan saat mulai,
 * sehingga aplikasi yang dimatikan paksa tidak meninggalkan sesi "berjalan" selamanya.
 */
export function useReadingSession({ bookId, enabled }: { bookId: string; enabled: boolean }) {
  const { db, session } = useData();
  const platform = usePlatform();
  const sessions = useRepository('activity_sessions');
  const idleMinutes = useReaderIdleMinutes();
  const rules = useMemo<ReadingSessionRules>(
    () => ({ ...DEFAULT_READING_SESSION_RULES, idlePauseMinutes: idleMinutes }),
    [idleMinutes],
  );
  const userId = session?.userId;

  const [status, setStatus] = useState<ReaderSessionStatus>('checking');
  const [conflict, setConflict] = useState<RowOf<'activity_sessions'> | null>(null);
  const stateRef = useRef<ReadingSessionState | null>(null);
  const rulesRef = useRef(rules);
  useEffect(() => {
    rulesRef.current = rules;
  }, [rules]);

  const persist = useCallback(
    async (ended: ReadingSessionState) => {
      if (!sessions || !userId) return;
      const result = readingSessionResult(ended, rulesRef.current);
      if (!result.keep) return; // di bawah 1 menit: dibuang (07 §4)
      const type = (await db.rows('activity_types').toArray()).find(
        (t) => t.slug === 'membaca' && t.deleted_at === null,
      );
      // Sesi baca selalu masuk Ruang Pribadi (About #72).
      const spaceId = await personalSpaceId(db, userId);
      if (!type || !spaceId) return;
      await sessions.create({
        space_id: spaceId,
        device_id: await currentDeviceId(platform, userId, Date.now()),
        activity_type_id: type.id,
        card_id: null,
        book_id: bookId,
        whiteboard_id: null,
        source: 'reader',
        started_at: iso(result.startedAt),
        ended_at: iso(result.endedAt),
        paused_seconds: result.pausedSeconds,
        active_seconds: result.activeSeconds,
        note: null,
        focus_rating: null,
        idle_seconds: 0,
        idle_kept_seconds: 0,
      });
    },
    [db, sessions, userId, platform, bookId],
  );

  const start = useCallback(() => {
    stateRef.current = startReadingSession(Date.now());
    setStatus('running');
  }, []);

  const dispatch = useCallback(
    (event: ReadingSessionEvent) => {
      const current = stateRef.current;
      if (!current) return;
      if (current.status === 'ended') {
        // Kembali membaca setelah sesi berakhir (lama di latar / jeda panjang) = sesi baru.
        if (event.type === 'activity' || event.type === 'visible') start();
        return;
      }
      const next = reduceReadingSession(current, event, rulesRef.current);
      if (next === current) return;
      stateRef.current = next;
      setStatus(next.status);
      if (next.status === 'ended') void persist(next);
    },
    [persist, start],
  );

  // Cek sesi lain yang sedang berjalan: tawarkan, jangan hentikan diam-diam.
  useEffect(() => {
    if (!enabled || !userId) return;
    let cancelled = false;
    void db
      .rows('activity_sessions')
      .toArray()
      .then((rows) => {
        if (cancelled) return;
        const running = rows.find((s) => s.ended_at === null && s.deleted_at === null);
        if (running) {
          setConflict(running);
          setStatus('conflict');
        } else {
          start();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, userId, db, start]);

  // Event perangkat: visibilitas, tick berkala, menutup tab/aplikasi.
  useEffect(() => {
    if (!enabled) return;
    const onVisibility = () => {
      dispatch({
        type: document.visibilityState === 'hidden' ? 'hidden' : 'visible',
        at: Date.now(),
      });
    };
    const onPageHide = () => {
      dispatch({ type: 'close', at: Date.now() });
    };
    const timer = window.setInterval(() => {
      dispatch({ type: 'tick', at: Date.now() });
    }, TICK_MS);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      // Keluar dari reader mengakhiri sesi.
      dispatch({ type: 'close', at: Date.now() });
    };
  }, [enabled, dispatch]);

  const activity = useCallback(() => {
    dispatch({ type: 'activity', at: Date.now() });
  }, [dispatch]);

  /** Hentikan sesi lain lalu mulai sesi Membaca. */
  const replaceOther = useCallback(async () => {
    if (!sessions || !conflict) return;
    const now = Date.now();
    const elapsed = Math.max(0, Math.round((now - Date.parse(conflict.started_at)) / 1000));
    await sessions.update(conflict.id, {
      ended_at: iso(now),
      active_seconds: Math.max(0, elapsed - conflict.paused_seconds),
    });
    setConflict(null);
    start();
  }, [sessions, conflict, start]);

  const keepOther = useCallback(() => {
    setConflict(null);
    setStatus('off');
  }, []);

  return { status, conflict, activity, replaceOther, keepOther };
}
