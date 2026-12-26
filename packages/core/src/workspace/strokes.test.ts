import { describe, expect, it } from 'vitest';
import { simplifyStroke, strokeLines, type Stroke } from './strokes';

const ids = () => {
  let n = 0;
  return () => `s-${String((n += 1))}`;
};

describe('simplifyStroke', () => {
  it('titik di garis lurus dibuang, sudutnya tetap', () => {
    const points: Stroke = [
      [0, 0],
      [1, 0.001],
      [2, 0],
      [4, 0],
      [4, 2],
      [4, 4],
    ];
    expect(simplifyStroke(points, 0.05)).toEqual([
      [0, 0],
      [4, 0],
      [4, 4],
    ]);
  });

  it('lengkungan disederhanakan tetapi tidak meleset lebih dari batasnya', () => {
    const circle: Stroke = Array.from({ length: 361 }, (_, i) => {
      const a = (i * Math.PI) / 180;
      return [12 + 10 * Math.cos(a), 12 + 10 * Math.sin(a)];
    });
    const simple = simplifyStroke(circle, 0.05);
    expect(simple.length).toBeLessThan(50);
    // Lingkaran tertutup: awal dan akhirnya sama, dan tidak boleh kempis jadi satu garis.
    expect(simple.at(0)?.[0]).toBeCloseTo(simple.at(-1)?.[0] ?? 0);
    expect(simple.at(0)?.[1]).toBeCloseTo(simple.at(-1)?.[1] ?? 0);
    for (let i = 1; i < simple.length; i += 1) {
      const [a, b] = [simple[i - 1], simple[i]];
      if (!a || !b) continue;
      const middle = Math.hypot((a[0] + b[0]) / 2 - 12, (a[1] + b[1]) / 2 - 12);
      expect(10 - middle).toBeLessThanOrEqual(0.051);
    }
  });

  it('titik tunggal dan garis pendek dibiarkan', () => {
    expect(simplifyStroke([[1, 1]], 0.05)).toEqual([[1, 1]]);
    expect(
      simplifyStroke(
        [
          [1, 1],
          [1.01, 1],
        ],
        0.05,
      ),
    ).toHaveLength(2);
  });
});

describe('strokeLines', () => {
  const square: Stroke = [
    [2, 2],
    [22, 2],
    [22, 22],
    [2, 2],
  ];

  it('garis di kisi 24 menjadi garis Excalidraw dengan titik pertama sebagai asal', () => {
    const [line] = strokeLines([square], { x: 100, y: 50, size: 48, color: '#868e96' }, ids());
    expect(line).toMatchObject({
      type: 'line',
      x: 104,
      y: 54,
      width: 40,
      height: 40,
      strokeColor: '#868e96',
      roughness: 0,
      points: [
        [0, 0],
        [40, 0],
        [40, 40],
        [0, 0],
      ],
    });
  });

  it('garis kosong atau satu titik dilewati', () => {
    expect(strokeLines([[], [[1, 1]]], { x: 0, y: 0, size: 24, color: '#000000' }, ids())).toEqual(
      [],
    );
  });
});
