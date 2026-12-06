import { describe, expect, it } from 'vitest';
import { denormalizeRects, normalizeRects } from './rects';

const pageRect = { left: 100, top: 50 };

describe('normalizeRects (port Insbook PDFReader)', () => {
  it.each([0.5, 1, 2])('hasilnya sama untuk zoom %s', (scale) => {
    // Kotak yang sama di halaman, dilihat pada zoom berbeda.
    const client = [
      { left: 100 + 40 * scale, top: 50 + 80 * scale, width: 120 * scale, height: 14 * scale },
    ];
    expect(normalizeRects(client, pageRect, scale)).toEqual([
      { x: 40, y: 80, width: 120, height: 14 },
    ]);
  });

  it('membuang kotak kosong (lebar atau tinggi 0)', () => {
    const client = [
      { left: 110, top: 60, width: 0, height: 14 },
      { left: 110, top: 60, width: 50, height: 14 },
    ];
    expect(normalizeRects(client, pageRect, 1)).toEqual([{ x: 10, y: 10, width: 50, height: 14 }]);
  });

  it('menggabungkan kotak kembar dari span yang bertumpuk', () => {
    const client = [
      { left: 110, top: 60, width: 50, height: 14 },
      { left: 110, top: 60, width: 50, height: 14 },
    ];
    expect(normalizeRects(client, pageRect, 1)).toHaveLength(1);
  });

  it('membulatkan ke 2 desimal agar JSON ringkas', () => {
    const client = [{ left: 100.123456, top: 50.98765, width: 10.55555, height: 3.33333 }];
    expect(normalizeRects(client, pageRect, 1)).toEqual([
      { x: 0.12, y: 0.99, width: 10.56, height: 3.33 },
    ]);
  });

  it('zoom tidak valid ditolak', () => {
    expect(() => normalizeRects([], pageRect, 0)).toThrow(RangeError);
  });
});

describe('denormalizeRects', () => {
  it('mengembalikan ke ukuran layar pada zoom tertentu', () => {
    expect(denormalizeRects([{ x: 40, y: 80, width: 120, height: 14 }], 2)).toEqual([
      { x: 80, y: 160, width: 240, height: 28 },
    ]);
  });
});
