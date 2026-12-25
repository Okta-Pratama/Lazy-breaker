import type { Occurrence } from '@lazy-breaker/core';

/** Tautan detail sebuah kejadian (sholat tidak punya halaman detail). */
export function detailHref(occurrence: Occurrence): string | null {
  if (occurrence.meeting) {
    return `/schedule/meeting/${occurrence.meeting.id}?date=${occurrence.date}`;
  }
  return occurrence.eventId ? `/schedule/${occurrence.eventId}?date=${occurrence.date}` : null;
}

/** Langsung ke formulir ubah. Langkah rangkaian diubah di halaman rangkaiannya. */
export function editHref(occurrence: Occurrence): string | null {
  if (occurrence.kind === 'step' && occurrence.anchorEventId) {
    return `/schedule/routine/${occurrence.anchorEventId}`;
  }
  const href = detailHref(occurrence);
  // Halaman rapat sekaligus tempat menjawab "Tidak"; tidak semua anggota boleh mengubah jamnya.
  if (occurrence.meeting) return href;
  return href ? `${href}&edit=1` : null;
}
