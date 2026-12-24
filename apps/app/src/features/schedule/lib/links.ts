import type { Occurrence } from '@lazy-breaker/core';

/** Tautan detail sebuah kejadian (sholat tidak punya halaman detail). */
export function detailHref(occurrence: Occurrence): string | null {
  return occurrence.eventId ? `/schedule/${occurrence.eventId}?date=${occurrence.date}` : null;
}

/** Langsung ke formulir ubah. Langkah rangkaian diubah di halaman rangkaiannya. */
export function editHref(occurrence: Occurrence): string | null {
  if (occurrence.kind === 'step' && occurrence.anchorEventId) {
    return `/schedule/routine/${occurrence.anchorEventId}`;
  }
  const href = detailHref(occurrence);
  return href ? `${href}&edit=1` : null;
}
