import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { useState } from 'react';
import type { CheckinStatus } from './actions';
import { useCheckin } from './use-checkin';

/** Menandai satu kejadian selesai, telat, atau dilewati, beserta pesan gagalnya. */
export function useMarking(occurrence: Occurrence, checkin: RowOf<'checkins'> | undefined) {
  const { save, undo } = useCheckin();
  const [failed, setFailed] = useState(false);
  const status = checkin?.status;
  const done = status === 'done' || status === 'late';

  function run(result: Promise<void>) {
    setFailed(false);
    result.catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  }
  const mark = (next: CheckinStatus) => run(save(occurrence, next));
  const clear = () => {
    if (checkin) run(undo(checkin));
  };
  return {
    failed,
    status,
    done,
    /** Ditandai, tetapi bukan selesai. */
    skipped: status !== undefined && !done,
    mark,
    clear,
    /** Lingkaran: sekali tekan selesai, sekali lagi batal. */
    toggle: () => (done ? clear() : mark('done')),
  };
}
