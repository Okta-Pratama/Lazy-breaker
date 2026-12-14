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

const isColor = (value: string | null): value is PocketColor =>
  value !== null && (POCKET_COLORS as readonly string[]).includes(value);

/** Warna milik pos (mengikuti pos, bukan urutannya); pos tanpa warna memakai slot cadangan. */
export function pocketColor(color: string | null, fallbackIndex: number): string {
  const slot = isColor(color) ? color : POCKET_COLORS[fallbackIndex % POCKET_COLORS.length];
  return `var(--series-${slot})`;
}

/** Slot pertama yang belum dipakai pos aktif (pos baru). */
export function nextPocketColor(used: readonly (string | null)[]): PocketColor {
  const free = POCKET_COLORS.find((c) => !used.includes(c));
  return free ?? POCKET_COLORS[used.length % POCKET_COLORS.length] ?? 'blue';
}
