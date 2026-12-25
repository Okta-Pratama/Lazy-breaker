import { monthNumbers, type MonthNumbers } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useNow } from '@/features/productivity';

/** Angka bulan ini milik sendiri, dari data di perangkat supaya tetap tampil offline. */
export function useMyNumbers(timeZone: string | undefined): MonthNumbers | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const now = useNow(60_000);
  const rows = useLiveRows(async () => {
    if (!userId) return undefined;
    const [sessions, types, cards, notebooks] = await Promise.all([
      db.rows('activity_sessions').where('user_id').equals(userId).toArray(),
      db.rows('activity_types').toArray(),
      db.rows('cards').toArray(),
      db.rows('notebooks').where('user_id').equals(userId).toArray(),
    ]);
    return {
      sessions: sessions.filter((s) => s.deleted_at === null),
      types,
      cards: cards.filter((c) => c.deleted_at === null),
      notebooks: notebooks.filter((n) => n.deleted_at === null),
    };
  }, [db, userId]);
  return useMemo(
    () =>
      rows && userId && timeZone ? monthNumbers({ ...rows, userId, now, timeZone }) : undefined,
    [rows, userId, now, timeZone],
  );
}
