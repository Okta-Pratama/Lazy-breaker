/** Slot warna seri kategori, urutan tetap (lihat token `--series-*` di tema). */
export const POCKET_COLORS = [
  'blue',
  'orange',
  'aqua',
  'yellow',
  'magenta',
  'green',
  'violet',
  'red',
] as const;
export type PocketColor = (typeof POCKET_COLORS)[number];

/** Slot pertama yang belum dipakai pos aktif (pos baru). */
export function nextPocketColor(used: readonly (string | null)[]): PocketColor {
  const free = POCKET_COLORS.find((c) => !used.includes(c));
  return free ?? POCKET_COLORS[used.length % POCKET_COLORS.length] ?? 'blue';
}
