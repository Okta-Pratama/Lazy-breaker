import { z } from 'zod';
import type { SceneElement } from './blb';
import { customOf, isRecord, num, type Custom } from './element';

/**
 * Bentuk pena dan hasil gabungan (06 §4.11). Titik dan kurvanya dititipkan di `customData.lbPath`,
 * sedangkan bendanya adalah coretan Excalidraw yang mengikuti kurva itu, supaya bisa dipilih,
 * diputar, dan diubah ukurannya seperti biasa. Yang terlihat digambar sebagai SVG (`effects.ts`).
 */
export interface Point {
  x: number;
  y: number;
}
export interface PathNode extends Point {
  /** Pegangan lengkungnya terhadap titik ini; `null` = lurus. */
  in: Point | null;
  out: Point | null;
}
export interface PathLoop {
  closed: boolean;
  nodes: PathNode[];
}

/** Titik, pegangan masuk, pegangan keluar; enam angka supaya berkasnya tetap kecil. */
const nodeSchema = z.tuple([
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
]);
const pathSchema = z.object({
  loops: z.array(z.object({ closed: z.boolean(), nodes: z.array(nodeSchema).min(1) })).min(1),
});

const KEY = 'lbPath';
/** Potongan lurus per lengkungan; cukup rapat untuk diketuk tepat di garisnya. */
const STEPS = 16;
export const VECTOR_TYPE = 'freedraw';

const round = (value: number) => Math.round(value * 100) / 100 + 0;
export const plus = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** Satu ruas di antara dua titik; `c1` dan `c2` letak sebenarnya, `null` = garis lurus. */
export interface Segment {
  from: Point;
  to: Point;
  curve: [Point, Point] | null;
}

export function segmentsOf({ closed, nodes }: PathLoop): Segment[] {
  const pairs = nodes.map((n, i) => [n, nodes[(i + 1) % nodes.length] ?? n] as const);
  return (closed ? pairs : pairs.slice(0, -1)).map(([a, b]) => ({
    from: { x: a.x, y: a.y },
    to: { x: b.x, y: b.y },
    curve: a.out || b.in ? [a.out ? plus(a, a.out) : a, b.in ? plus(b, b.in) : b] : null,
  }));
}

export function pointAt({ from, to, curve }: Segment, t: number): Point {
  if (!curve) return mix(from, to, t);
  const [c1, c2] = curve;
  const [p, q, r] = [mix(from, c1, t), mix(c1, c2, t), mix(c2, to, t)];
  return mix(mix(p, q, t), mix(q, r, t), t);
}

/** Bagian ruas dari `a` ke `b`; boleh terbalik. */
export function partOf(segment: Segment, a: number, b: number): Segment {
  const { from, to, curve } = segment;
  const [start, end] = [pointAt(segment, a), pointAt(segment, b)];
  if (!curve) return { from: start, to: end, curve: null };
  const [c1, c2] = curve;
  // Titik kendali potongannya: polinom yang sama dibaca dengan parameter campuran.
  const blend = (s: number, t: number, u: number) => {
    const [p, q, r] = [mix(from, c1, s), mix(c1, c2, s), mix(c2, to, s)];
    return mix(mix(p, q, t), mix(q, r, t), u);
  };
  return { from: start, to: end, curve: [blend(a, a, b), blend(a, b, b)] };
}

/** Garis-garis pendek yang mengikuti satu garis tepi, dari titik pertamanya. */
export function flatten(loop: PathLoop, steps = STEPS): Point[] {
  const [first] = loop.nodes;
  if (!first) return [];
  const points: Point[] = [{ x: first.x, y: first.y }];
  for (const segment of segmentsOf(loop)) {
    if (segment.curve) for (let i = 1; i < steps; i += 1) points.push(pointAt(segment, i / steps));
    points.push(segment.to);
  }
  return points;
}

/** Semua garis tepi dalam satu tarikan; yang kedua dan seterusnya kembali ke titik pertama. */
function trace(loops: readonly PathLoop[]): Point[] {
  const [first, ...rest] = loops.map((loop) => flatten(loop));
  if (!first?.[0]) return [];
  const home = first[0];
  return [...first, ...rest.flatMap((points) => [...points, home])];
}

const extent = (values: number[]) => {
  let [low, high] = [0, 0];
  values.forEach((v, i) => {
    if (v < (values[low] ?? 0)) low = i;
    if (v > (values[high] ?? 0)) high = i;
  });
  return [low, high] as const;
};

export const mapLoops = (
  loops: readonly PathLoop[],
  place: (p: Point) => Point,
  turn: (p: Point) => Point = place,
): PathLoop[] =>
  loops.map(({ closed, nodes }) => ({
    closed,
    nodes: nodes.map((n) => ({
      ...place(n),
      in: n.in && turn(n.in),
      out: n.out && turn(n.out),
    })),
  }));

const rawPath = (e: SceneElement) => customOf(e)[KEY];
export const isVector = (e: SceneElement): boolean =>
  e.type === VECTOR_TYPE && isRecord(rawPath(e));

const parsed = new WeakMap<Custom, PathLoop[] | null>();
function parse(e: SceneElement): PathLoop[] | null {
  const raw = rawPath(e);
  if (e.type !== VECTOR_TYPE || !isRecord(raw)) return null;
  const known = parsed.get(raw);
  if (known !== undefined) return known;
  const result = pathSchema.safeParse(raw);
  const handle = (x: number, y: number) => (x === 0 && y === 0 ? null : { x, y });
  const loops = result.success
    ? result.data.loops.map(({ closed, nodes }) => ({
        closed,
        nodes: nodes.map(([x, y, ix, iy, ox, oy]) => ({
          x,
          y,
          in: handle(ix, iy),
          out: handle(ox, oy),
        })),
      }))
    : null;
  parsed.set(raw, loops);
  return loops;
}

/**
 * Garis tepinya sekarang, dihitung dari pojok kiri atas bendanya sebelum diputar. Excalidraw
 * mengubah ukuran dan membalik benda lewat `points`, jadi dari sanalah skalanya dibaca.
 */
export function readPath(e: SceneElement): PathLoop[] | null {
  const loops = parse(e);
  if (!loops) return null;
  const now = Array.isArray(e.points) ? (e.points as unknown[]) : [];
  const raw = trace(loops);
  if (now.length !== raw.length) return null;
  const axis = (key: 'x' | 'y', at: 0 | 1) => {
    const [low, high] = extent(raw.map((p) => p[key]));
    const [a, b] = [raw[low]?.[key] ?? 0, raw[high]?.[key] ?? 0];
    const read = (i: number) => {
      const p = now[i];
      return Array.isArray(p) ? num(p[at]) : 0;
    };
    const scale = b - a > 0 ? (read(high) - read(low)) / (b - a) : 1;
    return { scale, shift: read(low) - a * scale };
  };
  const [x, y] = [axis('x', 0), axis('y', 1)];
  return mapLoops(
    loops,
    (p) => ({ x: p.x * x.scale + x.shift, y: p.y * y.scale + y.shift }),
    (p) => ({ x: p.x * x.scale, y: p.y * y.scale }),
  );
}

/** Isi elemen untuk garis tepi di koordinat papan, tanpa putaran; `path` untuk `customData`. */
export function pathShape(loops: readonly PathLoop[]): Custom & { path: Custom } {
  const points = trace(loops);
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const local = mapLoops(
    loops,
    (p) => ({ x: round(p.x - x), y: round(p.y - y) }),
    (p) => ({ x: round(p.x), y: round(p.y) }),
  );
  const drawn = trace(local);
  return {
    type: VECTOR_TYPE,
    x,
    y,
    width: Math.max(...drawn.map((p) => p.x)),
    height: Math.max(...drawn.map((p) => p.y)),
    points: drawn.map((p) => [p.x, p.y]),
    pressures: [],
    simulatePressure: true,
    path: {
      loops: local.map(({ closed, nodes }) => ({
        closed,
        nodes: nodes.map((n) => [
          n.x,
          n.y,
          n.in?.x ?? 0,
          n.in?.y ?? 0,
          n.out?.x ?? 0,
          n.out?.y ?? 0,
        ]),
      })),
    },
  };
}

const text = (value: number) => String(round(value));
const at = (p: Point) => `${text(p.x)} ${text(p.y)}`;
/** Untuk atribut `d` di SVG. */
export const pathData = (loops: readonly PathLoop[]): string =>
  loops
    .map((loop) => {
      const [first] = loop.nodes;
      if (!first) return '';
      const parts = segmentsOf(loop).map(({ to, curve }) =>
        curve ? `C${at(curve[0])} ${at(curve[1])} ${at(to)}` : `L${at(to)}`,
      );
      return `M${at(first)}${parts.join('')}${loop.closed ? 'Z' : ''}`;
    })
    .join('');
