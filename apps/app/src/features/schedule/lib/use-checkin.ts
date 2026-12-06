import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { useCallback } from 'react';
import { useRepository } from '@/app/data/hooks';
import { checkinInput, type CheckinStatus } from './actions';

/** Simpan / batalkan check-in sebuah kejadian. */
export function useCheckin() {
  const repo = useRepository('checkins');
  const save = useCallback(
    async (occurrence: Occurrence, status: CheckinStatus) => {
      if (!repo) return;
      await repo.create(checkinInput(occurrence, status, new Date().toISOString()));
    },
    [repo],
  );
  const undo = useCallback(
    async (checkin: RowOf<'checkins'>) => {
      if (!repo) return;
      await repo.softDelete(checkin.id);
    },
    [repo],
  );
  return { save, undo };
}
