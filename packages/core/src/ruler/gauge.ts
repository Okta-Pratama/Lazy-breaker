export type GaugeTick = 'on' | 'off' | 'over';

export interface Gauge {
  ticks: GaugeTick[];
  /** Garis pertama yang melewati batas; tanda batas digambar tepat sebelumnya. */
  limitIndex: number | null;
}

const clean = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);

/**
 * Garis ukur "terpakai dari jatah" (gaya-desain §4): tiap garis mewakili jumlah yang sama.
 * Bila terpakai melewati batas, skalanya mengikuti yang terpakai dan kelebihannya merah.
 * Pembulatan tidak boleh berbohong: yang sedikit tetap terlihat satu garis, dan garis penuh hanya
 * berarti benar-benar penuh.
 */
export function gauge(value: number, limit: number, count: number): Gauge {
  const used = clean(value);
  const max = clean(limit);
  const fill = (on: number, rest: GaugeTick): GaugeTick[] =>
    Array.from({ length: count }, (_, i) => (i < on ? 'on' : rest));

  if (used > max) {
    const on = max === 0 ? 0 : Math.min(count - 1, Math.max(1, Math.round((max / used) * count)));
    return { ticks: fill(on, 'over'), limitIndex: on };
  }
  if (used === 0) return { ticks: fill(0, 'off'), limitIndex: null };
  const on =
    used === max ? count : Math.min(count - 1, Math.max(1, Math.round((used / max) * count)));
  return { ticks: fill(on, 'off'), limitIndex: null };
}
