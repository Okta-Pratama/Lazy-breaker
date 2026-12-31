import { skyAt } from '@lazy-breaker/core';

/** Jalur matahari di gambar pembuka, dalam koordinat gambarnya. */
export interface SkyPath {
  left: number;
  right: number;
  horizon: number;
  /** Jarak dari kaki langit ke titik tertingginya. */
  rise: number;
}

/** HP hanya memperlihatkan bagian tengah gambarnya, jadi jalurnya lebih sempit. */
export const WIDE_SKY: SkyPath = { left: 760, right: 1400, horizon: 400, rise: 290 };
export const NARROW_SKY: SkyPath = { left: 856, right: 1300, horizon: 380, rise: 220 };

export interface SkySpot {
  night: boolean;
  x: number;
  y: number;
  /** Jarak jamnya dari pusat: di atas saat matahari rendah, supaya tidak tertutup pohon. */
  label: number;
}

/** Letak matahari atau bulan pada satu menit di hari pengunjung. */
export function skySpot(minutes: number, path: SkyPath): SkySpot {
  const { phase, x, height } = skyAt(minutes);
  return {
    night: phase === 'night',
    x: path.left + x * (path.right - path.left),
    y: path.horizon - height * path.rise,
    label: height < 0.75 ? -72 : 94,
  };
}

/** Lengkung yang dilalui `skySpot`. Tinggi `skyAt` berbentuk parabola, sama dengan kurva kuadrat ini. */
export const skyCurve = ({ left, right, horizon, rise }: SkyPath) =>
  `M${left} ${horizon}Q${(left + right) / 2} ${horizon - 2 * rise} ${right} ${horizon}`;
