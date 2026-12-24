import { soundModeFor, type Occurrence } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback } from 'react';
import { useData } from '@/app/data/data-context';
import { useGuardSettings } from '@/app/data/guard-settings';
import { useMeetingAlarms } from '@/app/data/meeting-alarms';

export type Mark = 'locks' | 'silent' | 'vibrate' | 'alarm';

/** Apa yang terjadi di HP pada satu kejadian: mengunci aplikasi, menyenyapkan HP, atau alarm. */
export function useOccurrenceMarks(): (o: Occurrence) => Mark[] {
  const { db } = useData();
  const silence = useGuardSettings()?.autoSilence;
  const meetingAlarms = useMeetingAlarms();
  const alarms = useLiveRows(async () => {
    const rows = await db.rows('wake_alarms').toArray();
    return rows.filter((a) => a.is_enabled && a.deleted_at === null);
  }, [db]);
  return useCallback(
    (o) => {
      const sound = silence?.enabled ? soundModeFor(o, silence) : null;
      const own = o.meeting && meetingAlarms?.[o.meeting.id] !== undefined;
      const alarm = alarms?.some((a) =>
        a.time_mode === 'linked_prayer'
          ? o.prayer !== undefined && a.linked_prayer === o.prayer
          : a.time_mode === 'linked_event' && a.linked_event_id === o.eventId,
      );
      return [
        ...(o.guardMode === 'none' ? [] : (['locks'] as const)),
        ...(sound ? [sound] : []),
        ...(alarm || own ? (['alarm'] as const) : []),
      ];
    },
    [silence, alarms, meetingAlarms],
  );
}
