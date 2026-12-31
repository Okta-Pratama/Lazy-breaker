import type { RowOf } from '@lazy-breaker/core';
import { withCurrent } from '@/shared/with-current';

/** Dipilih, bukan diketik, supaya tidak ada angka yang ditolak. */
const DAILY = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 420, 480, 540, 600, 720];
const WEEKLY = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60].map(
  (hours) => hours * 60,
);

/** Pilihan lamanya; angka lama di luar daftar tetap bisa dipilih. */
export const targetChoices = (period: RowOf<'goals'>['period'], saved: number) =>
  withCurrent(period === 'daily' ? DAILY : WEEKLY, saved);
