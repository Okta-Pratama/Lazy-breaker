import type { Occurrence } from '@lazy-breaker/core';

/** Tautan detail sebuah kejadian (sholat tidak punya halaman detail). */
export function detailHref(occurrence: Occurrence): string | null {
  return occurrence.eventId ? `/schedule/${occurrence.eventId}?date=${occurrence.date}` : null;
}
