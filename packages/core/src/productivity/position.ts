/**
 * Posisi drag & drop (05 §2): `position` bertipe double, posisi baru = rata-rata dua tetangga,
 * sehingga memindah satu kartu hanya menulis satu baris (sync murah). Jika jarak tetangga sudah
 * terlalu rapat untuk dibagi lagi, seluruh daftar dinormalisasi ulang menjadi 1, 2, 3, ….
 */
export const MIN_POSITION_GAP = 1e-6;

export interface Positioned {
  id: string;
  position: number;
}

export function positionBetween(before: number | null, after: number | null): number {
  if (before === null && after === null) return 1;
  if (before === null) return (after as number) - 1;
  if (after === null) return before + 1;
  return (before + after) / 2;
}

/**
 * Pindahkan (atau sisipkan) `id` ke indeks `toIndex` dalam daftar setelah item itu dikeluarkan.
 * Mengembalikan hanya baris yang posisinya berubah.
 */
export function moveItem(items: readonly Positioned[], id: string, toIndex: number): Positioned[] {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const currentIndex = sorted.findIndex((i) => i.id === id);
  const current = currentIndex >= 0 ? sorted[currentIndex] : undefined;
  const rest = sorted.filter((i) => i.id !== id);
  const index = Math.min(Math.max(0, toIndex), rest.length);

  if (current && index === currentIndex) return [];

  const before = rest[index - 1]?.position ?? null;
  const after = rest[index]?.position ?? null;
  const tooTight = before !== null && after !== null && after - before < MIN_POSITION_GAP * 2;
  if (!tooTight) return [{ id, position: positionBetween(before, after) }];

  const ordered = [
    ...rest.slice(0, index).map((i) => i.id),
    id,
    ...rest.slice(index).map((i) => i.id),
  ];
  const old = new Map(sorted.map((i) => [i.id, i.position]));
  return ordered
    .map((itemId, i) => ({ id: itemId, position: i + 1 }))
    .filter((u) => old.get(u.id) !== u.position);
}
