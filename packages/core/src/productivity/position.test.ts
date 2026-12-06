import { describe, expect, it } from 'vitest';
import { MIN_POSITION_GAP, moveItem, positionBetween } from './position';

const items = (...pos: number[]) => pos.map((position, i) => ({ id: `i${i}`, position }));

describe('positionBetween', () => {
  it('daftar kosong → 1', () => expect(positionBetween(null, null)).toBe(1));
  it('di awal → tetangga − 1', () => expect(positionBetween(null, 3)).toBe(2));
  it('di akhir → tetangga + 1', () => expect(positionBetween(5, null)).toBe(6));
  it('di tengah → rata-rata', () => expect(positionBetween(1, 2)).toBe(1.5));
});

describe('moveItem', () => {
  it('memindah ke tengah hanya mengubah item itu', () => {
    expect(moveItem(items(1, 2, 3), 'i0', 1)).toEqual([{ id: 'i0', position: 2.5 }]);
  });

  it('memindah ke awal dan akhir', () => {
    expect(moveItem(items(1, 2, 3), 'i2', 0)).toEqual([{ id: 'i2', position: 0 }]);
    expect(moveItem(items(1, 2, 3), 'i0', 2)).toEqual([{ id: 'i0', position: 4 }]);
  });

  it('urutan masukan tidak harus terurut', () => {
    const list = [
      { id: 'c', position: 3 },
      { id: 'a', position: 1 },
      { id: 'b', position: 2 },
    ];
    expect(moveItem(list, 'c', 1)).toEqual([{ id: 'c', position: 1.5 }]);
  });

  it('item baru (belum ada di daftar) disisipkan', () => {
    expect(moveItem(items(1, 2), 'baru', 2)).toEqual([{ id: 'baru', position: 3 }]);
    expect(moveItem([], 'baru', 0)).toEqual([{ id: 'baru', position: 1 }]);
  });

  it('indeks di luar batas dijepit', () => {
    expect(moveItem(items(1, 2), 'i0', 99)).toEqual([{ id: 'i0', position: 3 }]);
    expect(moveItem(items(1, 2), 'i1', -5)).toEqual([{ id: 'i1', position: 0 }]);
  });

  it('posisi yang sama tidak menghasilkan perubahan', () => {
    expect(moveItem(items(1, 2, 3), 'i1', 1)).toEqual([]);
  });

  it('selisih < 1e-6 → normalisasi ulang 1, 2, 3, … dan hanya mengirim yang berubah', () => {
    const tight = items(1, 1 + MIN_POSITION_GAP / 4, 5);
    expect(moveItem(tight, 'i2', 1)).toEqual([
      { id: 'i2', position: 2 },
      { id: 'i1', position: 3 },
    ]);
  });

  it('seratus sisipan berturut di tempat yang sama tetap terurut', () => {
    let list = items(1, 2);
    for (let n = 0; n < 100; n += 1) {
      const id = `n${n}`;
      const updates = moveItem(list, id, 1);
      const byId = new Map(list.map((i) => [i.id, i]));
      for (const u of updates) byId.set(u.id, u);
      list = [...byId.values()];
      const sorted = [...list].sort((a, b) => a.position - b.position);
      expect(sorted[0]?.id).toBe('i0');
      expect(sorted[1]?.id).toBe(id);
      expect(sorted.at(-1)?.id).toBe('i1');
    }
  });
});
