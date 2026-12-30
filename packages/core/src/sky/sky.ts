const DAY_MINUTES = 24 * 60;
/**
 * Terbit dan terbenam di Indonesia hanya bergeser beberapa menit sepanjang tahun, jadi jam tetap
 * sudah cukup untuk sebuah gambar dan tidak perlu lokasi.
 */
const SUNRISE = 6 * 60;
const HALF_DAY = DAY_MINUTES / 2;

export interface Sky {
  phase: 'day' | 'night';
  /** Letak matahari atau bulan: 0 = baru terbit di kiri, 1 = terbenam di kanan. */
  x: number;
  /** Tingginya di jalur itu: 0 = di kaki langit, 1 = paling tinggi. */
  height: number;
}

/** Langit pada menit ke-[minutes] sejak tengah malam waktu setempat. */
export function skyAt(minutes: number): Sky {
  const since = (minutes - SUNRISE + DAY_MINUTES) % DAY_MINUTES;
  const x = (since % HALF_DAY) / HALF_DAY;
  return { phase: since < HALF_DAY ? 'day' : 'night', x, height: 4 * x * (1 - x) };
}
