/** Berapa baris koin di toples sebuah pos (About #266), dari paling banyak [rows]. */
export function jarRows(remaining: number, plan: number, rows: number): number {
  if (remaining <= 0) return 0;
  if (remaining >= plan) return rows;
  // Sisa sedikit tetap terlihat: toples kosong berarti uangnya habis.
  return Math.max(1, Math.round((remaining / plan) * rows));
}
