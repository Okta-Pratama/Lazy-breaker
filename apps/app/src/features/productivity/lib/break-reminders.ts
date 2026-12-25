import { notificationId, pomodoroTurns, type PomodoroConfig, type RowOf } from '@lazy-breaker/core';
import type { PlannedNotification } from '@lazy-breaker/platform';
import type { TFunction } from 'i18next';
import { formatMinutes } from '@/shared/format-minutes';

/** Pengingat "Waktunya istirahat" dan "Istirahat selesai" untuk `hours` jam sejak timer dimulai. */
export function breakReminders(
  session: Pick<RowOf<'activity_sessions'>, 'id' | 'started_at' | 'paused_seconds'>,
  config: PomodoroConfig,
  hours: number,
  t: TFunction,
): PlannedNotification[] {
  const key = `focus:${session.id}`;
  return pomodoroTurns(session, config, hours).map((turn, i) => {
    const kind = turn.phase === 'focus' ? 'back' : 'rest';
    return {
      id: notificationId(key, i),
      channel: 'jadwal',
      title: t(`focus.breaks.${kind}Title`),
      body: t(`focus.breaks.${kind}Body`, { time: formatMinutes(turn.minutes, t) }),
      at: turn.at.toISOString(),
      actions: [],
      data: { key },
    };
  });
}
