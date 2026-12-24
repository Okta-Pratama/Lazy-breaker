import { wakeupSettingsSchema } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useCallback } from 'react';
import { useData } from './data-context';
import { useRepository } from './hooks';

const parse = (raw: unknown) => {
  const parsed = wakeupSettingsSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : wakeupSettingsSchema.parse({});
};

/**
 * Alarm rapat pilihanku: id rapat → menit sebelum mulai (About #180). Di `app/data` karena dipakai
 * Jadwal (memilih) dan Alarm (membunyikan), dan keduanya tidak boleh saling mengimpor.
 */
export function useMeetingAlarms(): Readonly<Record<string, number>> | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    const row = userId ? await db.rows('user_settings').get(userId) : undefined;
    return parse(row?.wakeup).meetingAlarms;
  }, [db, userId]);
}

/** `null` = tanpa alarm. */
export function useSetMeetingAlarm(): (
  meetingId: string,
  minutesBefore: number | null,
) => Promise<void> {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    async (meetingId, minutesBefore) => {
      if (!repo || !userId) return;
      const row = await db.rows('user_settings').get(userId);
      if (!row) return;
      const wakeup = parse(row.wakeup);
      const meetingAlarms = Object.fromEntries(
        Object.entries(wakeup.meetingAlarms).filter(([id]) => id !== meetingId),
      );
      if (minutesBefore !== null) meetingAlarms[meetingId] = minutesBefore;
      await repo.update(userId, { wakeup: { ...wakeup, meetingAlarms } });
    },
    [db, repo, userId],
  );
}
