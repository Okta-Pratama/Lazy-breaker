import {
  elapsedSeconds,
  finishSessionPatch,
  pausedSecondsAt,
  pomodoroState,
  type PomodoroState,
  type RowOf,
} from '@lazy-breaker/core';
import { useSessionNames, type SessionName } from './session-names';
import { useProductivitySettings } from './settings';
import { localOf, useTimerStore } from './timer-store';
import { useSeconds } from './use-now';
import { useRunningSession } from './use-timer';

export interface RunningTimer extends SessionName {
  session: RowOf<'activity_sessions'>;
  now: Date;
  pausedAt: string | null;
  /** Yang tercatat bila diakhiri sekarang: tanpa jeda, istirahat, dan waktu yang dibuang. */
  seconds: number;
  /** Sedang fokus atau istirahat; hanya bila pengingat istirahatnya menyala. */
  phase: PomodoroState | null;
}

/** Timer yang berjalan, dengan nama dan angka yang sama di bilah atas dan di tab Fokus. */
export function useRunningTimer(): RunningTimer | null | undefined {
  const session = useRunningSession();
  const names = useSessionNames();
  const settings = useProductivitySettings();
  const local = useTimerStore((s) => s.local);
  const now = useSeconds(Boolean(session));
  if (session === undefined || !names || !settings) return undefined;
  if (session === null) return null;
  const { pausedAt } = localOf(local, session.id);
  const config = session.source === 'pomodoro' ? settings.pomodoro : null;
  const paused = pausedSecondsAt(session.paused_seconds, pausedAt, now);
  return {
    ...names(session),
    session,
    now,
    pausedAt,
    seconds: finishSessionPatch(session, {
      endedAt: now,
      pausedAt,
      ...(config ? { pomodoro: config } : {}),
    }).active_seconds,
    phase: config
      ? pomodoroState(Math.max(0, elapsedSeconds(session, now) - paused), config)
      : null,
  };
}
