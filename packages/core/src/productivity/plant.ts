import type { FocusDay } from './progress';

/** Tinggi terkecil hari yang ada fokusnya, supaya beda dari hari kosong. */
const SPROUT = 0.08;

/**
 * Tinggi tanaman tiap hari dan garis targetnya di Perkembangan, 0 sampai 1 (About #268). Memakai
 * menit yang dihitung, supaya menyentuh garis selalu berarti target tercapai.
 */
export function plantScale(
  days: readonly Pick<FocusDay, 'counted' | 'met'>[],
  targetMinutes: number,
): { heights: number[]; target: number | null } {
  const top = Math.max(1, targetMinutes, ...days.map((day) => day.counted));
  const target = targetMinutes > 0 ? targetMinutes / top : null;
  return {
    heights: days.map(({ counted, met }) => {
      if (counted <= 0) return 0;
      const sprout = target !== null && !met ? Math.min(SPROUT, target / 2) : SPROUT;
      return Math.max(sprout, counted / top);
    }),
    target,
  };
}
