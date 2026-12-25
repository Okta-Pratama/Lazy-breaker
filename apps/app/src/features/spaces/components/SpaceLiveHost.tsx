import type { PresencePayload } from '@lazy-breaker/core';
import type { SpaceLive } from '@lazy-breaker/db';
import { useEffect, useMemo, useRef } from 'react';
import { useData } from '@/app/data/data-context';
import { useMyPresenceStore, type MyTimerPresence } from '@/app/stores/my-presence-store';
import { usePlatform } from '@/app/use-platform';
import { useMySpaces } from '../lib/hooks';
import { useSpaceLiveStore } from '../lib/live-store';

const SYNC_DEBOUNCE_MS = 300;

function statusFor(
  spaceId: string,
  userId: string,
  timer: MyTimerPresence | null,
  platform: string,
): PresencePayload {
  const mine = timer?.spaceId === spaceId ? timer : null;
  return {
    user_id: userId,
    status: mine ? (mine.idle ? 'idle' : 'working') : 'online',
    card_id: mine?.cardId ?? null,
    started_at: mine?.startedAt ?? null,
    platform,
  };
}

/**
 * Bergabung ke kanal Realtime setiap ruang tim saya (11-fitur-tim §5.2): mengirim status saya,
 * menerima status anggota lain, dan menjalankan sync begitu ada perubahan di ruang itu. Bila
 * Realtime tidak tersambung, sync 30 detik tetap menjadi cadangan. Dipasang sekali di RequireAuth.
 */
export function SpaceLiveHost() {
  const { realtime, engine, session } = useData();
  const platform = usePlatform();
  const spaces = useMySpaces();
  const timer = useMyPresenceStore((s) => s.timer);
  const setPresence = useSpaceLiveStore((s) => s.setPresence);
  const setConnected = useSpaceLiveStore((s) => s.setConnected);
  const forget = useSpaceLiveStore((s) => s.forget);
  const userId = session?.userId;
  const teamIds = useMemo(
    () =>
      (spaces ?? [])
        .filter((s) => s.kind === 'team')
        .map((s) => s.space.id)
        .sort()
        .join(','),
    [spaces],
  );
  const lives = useRef(new Map<string, SpaceLive>());

  useEffect(() => {
    if (!userId || !teamIds) return;
    let pending: number | undefined;
    const syncSoon = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => void engine.syncNow(), SYNC_DEBOUNCE_MS);
    };
    const opened = new Map<string, SpaceLive>();
    for (const spaceId of teamIds.split(',')) {
      const live = realtime.join(spaceId, {
        onPresence: (list) => setPresence(spaceId, list),
        onChange: (row) => {
          if (!row || !engine.justSent(row.table, row.id)) syncSoon();
        },
        onConnection: (connected) => setConnected(spaceId, connected),
      });
      // Status pertama dikirim efek di bawah (berjalan setelah efek ini pada render yang sama).
      opened.set(spaceId, live);
    }
    lives.current = opened;
    return () => {
      window.clearTimeout(pending);
      for (const [spaceId, live] of opened) {
        live.close();
        forget(spaceId);
      }
      lives.current = new Map();
    };
  }, [userId, teamIds, realtime, engine, platform.kind, setPresence, setConnected, forget]);

  useEffect(() => {
    if (!userId) return;
    for (const [spaceId, live] of lives.current) {
      live.setStatus(statusFor(spaceId, userId, timer, platform.kind));
    }
  }, [timer, userId, platform.kind, teamIds]);

  return null;
}
