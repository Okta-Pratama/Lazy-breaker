import type { Occurrence } from '@lazy-breaker/core';
import { useActivityTypes } from './hooks';
import { useTimerStore } from './timer-store';
import { TRACKED_CATEGORY } from './tracking';

/** Waktunya dicatat tanpa diminta; jadwal lain lewat menu "…" (About #261). */
export const isTracked = (occurrence: Occurrence) => occurrence.category === TRACKED_CATEGORY;

/** Mulai mencatat sebuah jadwal, atau waktu luang bila `null`. */
export function useTrackSchedule(): (occurrence: Occurrence | null) => void {
  const requestStart = useTimerStore((s) => s.requestStart);
  const types = useActivityTypes();
  return (occurrence) => {
    // Jenisnya sudah pasti hanya untuk Belajar; yang lain ditanyakan di lembar mulai.
    const type =
      occurrence && isTracked(occurrence) ? types?.find((x) => x.slug === TRACKED_CATEGORY) : null;
    requestStart({
      cardId: null,
      activityTypeId: type?.id ?? null,
      spaceId: null,
      immediate: Boolean(type),
      note: occurrence?.title ?? null,
    });
  };
}
