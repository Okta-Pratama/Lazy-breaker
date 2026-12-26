import {
  breakSecondsBetween,
  resolveIdle,
  type IdleChoice,
  type PomodoroConfig,
  type RowOf,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { usePlatform } from '@/app/use-platform';
import { useProductivitySettings } from './settings';
import { finishSession, resumeSession, startSession, type FinishDetails } from './timer-actions';
import { localOf, useTimerStore } from './timer-store';

type Session = RowOf<'activity_sessions'>;

/** Sesi timer/pomodoro yang sedang berjalan milik pengguna ini (paling baru bila ada lebih dari satu). */
export function useRunningSession(): Session | null | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return null;
    const rows = await db.rows('activity_sessions').where('user_id').equals(userId).toArray();
    const running = rows
      .filter((s) => s.ended_at === null && s.deleted_at === null)
      .sort((a, b) => b.started_at.localeCompare(a.started_at));
    return running[0] ?? null;
  }, [db, userId]);
}

export interface StartOptions {
  activityTypeId: string;
  cardId: string | null;
  spaceId: string | null;
  pomodoro: boolean;
  note?: string | null;
}

const breaksWithin = (
  session: Session,
  from: string,
  to: Date | string,
  config: PomodoroConfig,
): number => (session.source === 'pomodoro' ? breakSecondsBetween(session, from, to, config) : 0);

/** Aksi timer: mulai, jeda, lanjut, akhiri, buang. Semua menulis lewat repository (outbox → sync). */
export function useTimerActions() {
  const { db, session } = useData();
  const platform = usePlatform();
  const repo = useRepository('activity_sessions');
  const settings = useProductivitySettings();
  const local = useTimerStore((s) => s.local);
  const patchLocal = useTimerStore((s) => s.patchLocal);
  const clearLocal = useTimerStore((s) => s.clearLocal);
  const userId = session?.userId;

  const start = useCallback(
    async (options: StartOptions): Promise<Session | null> => {
      if (!repo || !userId) return null;
      const now = new Date();
      const spaceId = options.spaceId ?? (await personalSpaceId(db, userId));
      if (!spaceId) return null;
      const deviceId = await currentDeviceId(platform, userId, now.getTime()).catch(() => null);
      const created = await startSession(repo, { ...options, spaceId, deviceId }, now);
      patchLocal(created.id, { lastInteractionAt: now.toISOString() });
      return created;
    },
    [repo, userId, db, platform, patchLocal],
  );

  const pause = useCallback(
    (running: Session) => patchLocal(running.id, { pausedAt: new Date().toISOString() }),
    [patchLocal],
  );

  const resume = useCallback(
    async (running: Session) => {
      const { pausedAt } = localOf(local, running.id);
      if (!repo || !pausedAt) return;
      await resumeSession(repo, running, pausedAt, new Date());
      patchLocal(running.id, { pausedAt: null });
    },
    [repo, local, patchLocal],
  );

  const finish = useCallback(
    async (
      running: Session,
      details: Omit<FinishDetails, 'pausedAt' | 'pomodoro'> = { endedAt: new Date() },
    ) => {
      if (!repo || !settings) return;
      const { idleFrom } = localOf(local, running.id);
      // Idle yang belum dijawab saat sesi ditutup = dibuang (11 §5.3).
      const idle =
        idleFrom && Date.parse(idleFrom) < details.endedAt.getTime()
          ? resolveIdle(running, {
              idleFrom,
              returnedAt: details.endedAt,
              breakSeconds: breaksWithin(running, idleFrom, details.endedAt, settings.pomodoro),
              choice: 'discard_continue',
            })
          : null;
      const session = idle && 'idle_seconds' in idle ? { ...running, ...idle } : running;
      await finishSession(repo, session, {
        ...details,
        pausedAt: localOf(local, running.id).pausedAt,
        pomodoro: settings.pomodoro,
      });
      clearLocal(running.id);
    },
    [repo, settings, local, clearLocal],
  );

  /** Jawaban dialog idle (11 §5.3). */
  const answerIdle = useCallback(
    async (running: Session, choice: IdleChoice) => {
      const { idleFrom, idleReturnedAt } = localOf(local, running.id);
      if (!repo || !settings || !idleFrom) return;
      if (choice === 'discard_stop') {
        // Sesi berakhir di input terakhir; waktu idle tidak pernah masuk durasi.
        await finish(running, { endedAt: new Date(idleFrom) });
        return;
      }
      const returnedAt = idleReturnedAt ?? new Date().toISOString();
      const patch = resolveIdle(running, {
        idleFrom,
        returnedAt,
        breakSeconds: breaksWithin(running, idleFrom, returnedAt, settings.pomodoro),
        choice,
      });
      await repo.update(running.id, patch);
      patchLocal(running.id, {
        idleFrom: null,
        idleReturnedAt: null,
        lastInteractionAt: new Date().toISOString(),
      });
    },
    [repo, settings, local, finish, patchLocal],
  );

  const discard = useCallback(
    async (running: Session) => {
      if (!repo) return;
      await repo.softDelete(running.id);
      clearLocal(running.id);
    },
    [repo, clearLocal],
  );

  return useMemo(
    () => ({
      ready: Boolean(repo && settings),
      start,
      pause,
      resume,
      finish,
      discard,
      answerIdle,
    }),
    [repo, settings, start, pause, resume, finish, discard, answerIdle],
  );
}
