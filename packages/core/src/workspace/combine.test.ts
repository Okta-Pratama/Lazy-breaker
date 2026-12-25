import { describe, expect, it } from 'vitest';
import { combinePaths, type CombineOp } from './combine';
import { flatten, type PathLoop, type Point } from './vector';

const poly = (...points: [number, number][]): PathLoop[] => [
  { closed: true, nodes: points.map(([x, y]) => ({ x, y, in: null, out: null })) },
];
const box = (x: number, y: number, w: number, h: number) =>
  poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
const K = 0.5522847498;
const oval = (cx: number, cy: number, rx: number, ry = rx): PathLoop[] => [
  {
    closed: true,
    nodes: [
      { x: cx + rx, y: cy, in: { x: 0, y: -ry * K }, out: { x: 0, y: ry * K } },
      { x: cx, y: cy + ry, in: { x: rx * K, y: 0 }, out: { x: -rx * K, y: 0 } },
      { x: cx - rx, y: cy, in: { x: 0, y: ry * K }, out: { x: 0, y: -ry * K } },
      { x: cx, y: cy - ry, in: { x: -rx * K, y: 0 }, out: { x: rx * K, y: 0 } },
    ],
  },
];
const inside = (loops: readonly PathLoop[], p: Point): boolean => {
  let odd = false;
  for (const loop of loops) {
    const points = flatten(loop, 64);
    points.forEach((b, i) => {
      const a = points.at(i - 1);
      if (!a || a.y <= p.y === b.y <= p.y) return;
      if (a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x) > p.x) odd = !odd;
    });
  }
  return odd;
};
const nearEdge = (loops: readonly PathLoop[], p: Point) =>
  loops.some((loop) => {
    const points = flatten(loop, 64);
    return points.some((b, i) => {
      const a = points.at(i - 1) ?? b;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const size = dx * dx + dy * dy || 1;
      const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / size));
      return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t) < 0.3;
    });
  });
const OPS: Record<CombineOp, (list: boolean[]) => boolean> = {
  union: (list) => list.some(Boolean),
  subtract: ([first, ...rest]) => first === true && !rest.some(Boolean),
  intersect: (list) => list.every(Boolean),
  exclude: (list) => list.filter(Boolean).length % 2 === 1,
};
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const size = (loops: PathLoop[]) => loops.map((l) => l.nodes.length).sort((a, b) => a - b);

/** Titik acak yang hasilnya tidak sesuai dengan aturan operasinya. */
function wrong(shapes: PathLoop[][], op: CombineOp, seed = 5, count = 300): number {
  const next = dice(seed);
  const result = combinePaths(shapes, op);
  const points = shapes.flat().flatMap((l) => l.nodes);
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  const [x, y] = [Math.min(...xs) - 5, Math.min(...ys) - 5];
  const [w, h] = [Math.max(...xs) + 5 - x, Math.max(...ys) + 5 - y];
  let bad = 0;
  for (let i = 0; i < count; i += 1) {
    const p = { x: x + next() * w, y: y + next() * h };
    if (shapes.some((s) => nearEdge(s, p))) continue;
    if (inside(result, p) !== OPS[op](shapes.map((s) => inside(s, p)))) bad += 1;
  }
  return bad;
}
const ALL: CombineOp[] = ['union', 'subtract', 'intersect', 'exclude'];

describe('gabung bentuk', () => {
  it('dua kotak bertumpuk: titik sudutnya persis', () => {
    const [a, b] = [box(0, 0, 100, 100), box(50, 50, 100, 100)];
    expect(size(combinePaths([a, b], 'union'))).toEqual([8]);
    expect(size(combinePaths([a, b], 'subtract'))).toEqual([6]);
    const [cross] = combinePaths([a, b], 'intersect');
    expect(cross?.nodes.map((n) => [n.x, n.y]).sort()).toEqual([
      [100, 100],
      [100, 50],
      [50, 100],
      [50, 50],
    ]);
    expect(size(combinePaths([a, b], 'exclude'))).toEqual([6, 6]);
  });

  it('kotak berdampingan menyatu tanpa garis di tengah; yang terpisah tetap dua bidang', () => {
    expect(size(combinePaths([box(0, 0, 50, 50), box(50, 0, 50, 50)], 'union'))).toEqual([4]);
    expect(size(combinePaths([box(0, 0, 50, 50), box(80, 0, 50, 50)], 'union'))).toEqual([4, 4]);
    expect(combinePaths([box(0, 0, 50, 50), box(80, 0, 50, 50)], 'intersect')).toEqual([]);
    expect(combinePaths([box(0, 0, 50, 50), box(0, 0, 50, 50)], 'exclude')).toEqual([]);
    expect(combinePaths([box(10, 10, 5, 5), box(0, 0, 50, 50)], 'subtract')).toEqual([]);
  });

  it('melubangi: garis tepi luar dan dalam', () => {
    const ring = combinePaths([oval(0, 0, 50), oval(0, 0, 20)], 'subtract');
    expect(size(ring)).toEqual([4, 4]);
    expect(inside(ring, { x: 0, y: 0 })).toBe(false);
    expect(inside(ring, { x: 35, y: 0 })).toBe(true);
    // Yang berlubang bisa digabung lagi.
    expect(inside(combinePaths([ring, box(-5, -5, 10, 10)], 'union'), { x: 0, y: 0 })).toBe(true);
  });

  it('lengkungan tetap kurva dengan sedikit titik', () => {
    const [moon] = combinePaths([oval(0, 0, 50), oval(30, 0, 50)], 'subtract');
    expect(moon?.nodes.length).toBeLessThanOrEqual(8);
    expect(moon?.nodes.every((n) => n.out)).toBe(true);
    for (const p of flatten(moon ?? { closed: true, nodes: [] })) {
      const off = Math.min(
        Math.abs(Math.hypot(p.x, p.y) - 50),
        Math.abs(Math.hypot(p.x - 30, p.y) - 50),
      );
      expect(off).toBeLessThan(0.15);
    }
  });

  it.each(ALL)('%s: bentuk yang menyentuh, berimpit, dan berpotongan di titik sudut', (op) => {
    const cases: PathLoop[][][] = [
      [box(0, 0, 100, 100), poly([50, 0], [100, 50], [50, 100], [0, 50])],
      [box(0, 0, 100, 60), box(20, 0, 40, 60)],
      [box(0, 0, 100, 60), box(20, -20, 40, 80)],
      [box(0, 0, 50, 50), box(50, 50, 50, 50)],
      [oval(50, 50, 50), box(0, 0, 100, 100)],
      [oval(50, 50, 50), box(50, 0, 50, 100), box(0, 50, 100, 50)],
      [poly([0, 0], [100, 100], [100, 0], [0, 100]), box(25, 25, 50, 50)],
      [oval(0, 0, 40), oval(0, 0, 40), oval(20, 0, 40)],
    ];
    expect(cases.map((shapes) => wrong(shapes, op))).toEqual(cases.map(() => 0));
  });

  it.each(ALL)('%s: bentuk acak cocok dengan titik uji', (op) => {
    const next = dice(11);
    const some = () => Math.round(next() * 100);
    const bad: string[] = [];
    for (let run = 0; run < 60; run += 1) {
      const shapes = Array.from({ length: 2 + (run % 3) }, (): PathLoop[] => {
        const kind = Math.floor(next() * 3);
        if (kind === 0) return box(some(), some(), 10 + some(), 10 + some());
        if (kind === 1) return oval(some(), some(), 8 + some() / 2, 8 + some() / 2);
        return poly([some(), some()], [some(), some()], [some(), some()], [some(), some()]);
      });
      if (wrong(shapes, op, run + 1, 120) > 0) bad.push(String(run));
    }
    expect(bad).toEqual([]);
  });

  it('empat puluh bentuk selesai dalam sekejap', () => {
    const shapes = Array.from({ length: 40 }, (_, i) =>
      oval((i % 8) * 30, Math.floor(i / 8) * 30, 22),
    );
    const start = performance.now();
    expect(combinePaths(shapes, 'union').length).toBeGreaterThan(0);
    expect(performance.now() - start).toBeLessThan(2500);
  });
});
