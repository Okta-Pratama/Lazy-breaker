import type { RowOf } from '@lazy-breaker/core';

type Counted = Pick<RowOf<'activity_types'>, 'weight' | 'is_productive'>;

/**
 * Seberapa besar waktunya dihitung untuk target (05 §4): 1 = penuh, 0,5 = setengah, `null` = tidak.
 * Di data ada dua kolom untuk satu hal ini, di layar satu pilihan.
 */
export function countingOf({ weight, is_productive }: Counted): number | null {
  return is_productive && weight > 0 ? weight : null;
}

/** Bobotnya dibiarkan saat tidak dihitung, supaya kembali seperti semula bila dihitung lagi. */
export function countingPatch(counting: number | null, before?: Counted): Counted {
  return counting === null
    ? { is_productive: false, weight: before?.weight ?? 1 }
    : { is_productive: true, weight: counting };
}
