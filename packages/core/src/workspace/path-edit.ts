import {
  distance,
  minus,
  partOf,
  plus,
  pointAt,
  segmentsOf,
  type PathLoop,
  type PathNode,
  type Point,
} from './vector';

/** Mengubah titik bentuk pena (06 §4.11). Semuanya mengembalikan garis tepi yang baru. */
export interface NodeRef {
  loop: number;
  node: number;
}
export type Side = 'in' | 'out';

const other = (side: Side): Side => (side === 'in' ? 'out' : 'in');
const size = (p: Point) => Math.hypot(p.x, p.y);
const scaled = (p: Point, by: number): Point => ({ x: p.x * by, y: p.y * by });

export const nodeAt = (loops: readonly PathLoop[], { loop, node }: NodeRef): PathNode | undefined =>
  loops[loop]?.nodes[node];

const withNode = (
  loops: readonly PathLoop[],
  ref: NodeRef,
  change: (node: PathNode) => PathNode,
): PathLoop[] =>
  loops.map((loop, i) =>
    i === ref.loop
      ? { ...loop, nodes: loop.nodes.map((n, j) => (j === ref.node ? change(n) : n)) }
      : loop,
  );

/** Kedua pegangannya segaris, jadi lengkungannya menyambung mulus. */
export function isSmooth({ in: a, out: b }: PathNode): boolean {
  if (!a || !b) return Boolean(a ?? b);
  const cross = a.x * b.y - a.y * b.x;
  return Math.abs(cross) < 0.02 * size(a) * size(b) && a.x * b.x + a.y * b.y < 0;
}

export const moveNode = (loops: readonly PathLoop[], ref: NodeRef, to: Point): PathLoop[] =>
  withNode(loops, ref, (n) => ({ ...n, x: to.x, y: to.y }));

/** `free` = pegangan seberangnya tidak ikut, untuk membuat sudut dari titik yang mulus. */
export const moveHandle = (
  loops: readonly PathLoop[],
  ref: NodeRef,
  side: Side,
  to: Point,
  free = false,
): PathLoop[] =>
  withNode(loops, ref, (n) => {
    const handle = minus(to, n);
    const next: PathNode = { ...n, [side]: size(handle) < 0.01 ? null : handle };
    const across = n[other(side)];
    if (!free && across && isSmooth(n) && size(handle) > 0)
      next[other(side)] = scaled(handle, -size(across) / size(handle));
    return next;
  });

/** Pegangan baru saat titiknya ditarik ketika menggambar; keduanya sama panjang. */
export const pulled = (at: Point, to: Point): PathNode => {
  const out = minus(to, at);
  return size(out) < 0.01 ? { ...at, in: null, out: null } : { ...at, in: scaled(out, -1), out };
};

/** Lurus menjadi lengkung, dan sebaliknya. */
export function bendNode(loops: readonly PathLoop[], ref: NodeRef): PathLoop[] {
  const loop = loops[ref.loop];
  const n = nodeAt(loops, ref);
  if (!loop || !n) return [...loops];
  if (n.in || n.out) return withNode(loops, ref, (x) => ({ ...x, in: null, out: null }));
  const neighbour = (by: 1 | -1) =>
    loop.closed ? loop.nodes.at((ref.node + by) % loop.nodes.length) : loop.nodes[ref.node + by];
  const [before, after] = [neighbour(-1), neighbour(1)];
  const way = minus(after ?? n, before ?? n);
  const length = size(way);
  if (length === 0) return [...loops];
  const reach = (to: PathNode | undefined, sign: 1 | -1) =>
    to ? scaled(way, (sign * distance(n, to)) / 3 / length) : null;
  return withNode(loops, ref, (x) => ({ ...x, in: reach(before, -1), out: reach(after, 1) }));
}

/** `null` = tidak ada garis yang tersisa. */
export function removeNode(loops: readonly PathLoop[], ref: NodeRef): PathLoop[] | null {
  const next = loops.flatMap((loop, i) => {
    if (i !== ref.loop) return [loop];
    const nodes = loop.nodes.filter((_, j) => j !== ref.node);
    return nodes.length < 2 ? [] : [{ ...loop, nodes }];
  });
  return next.length > 0 ? next : null;
}

export interface PathSpot extends NodeRef {
  /** Letaknya di ruas setelah titik `node`, 0 sampai 1. */
  t: number;
  point: Point;
  distance: number;
}

/** Tempat terdekat di garisnya. */
export function nearestSpot(loops: readonly PathLoop[], to: Point): PathSpot | null {
  let best: PathSpot | null = null;
  loops.forEach((loop, i) => {
    segmentsOf(loop).forEach((segment, j) => {
      const measure = (t: number) => {
        const point = pointAt(segment, t);
        const far = distance(point, to);
        if (!best || far < best.distance) best = { loop: i, node: j, t, point, distance: far };
      };
      for (let k = 0; k <= 24; k += 1) measure(k / 24);
      // Dipertajam di sekitar yang terbaik.
      for (let step = 1 / 48; best?.loop === i && best.node === j && step > 1e-3; step /= 2) {
        const { t }: PathSpot = best;
        measure(Math.max(0, t - step));
        measure(Math.min(1, t + step));
      }
    });
  });
  return best;
}

/** Titik baru di garisnya, tanpa mengubah bentuknya. */
export function insertNode(
  loops: readonly PathLoop[],
  spot: PathSpot,
): { loops: PathLoop[]; at: NodeRef } {
  const at = { loop: spot.loop, node: spot.node + 1 };
  const next = loops.map((loop, i) => {
    const segment = i === spot.loop ? segmentsOf(loop)[spot.node] : undefined;
    if (!segment) return loop;
    const nodes = loop.nodes.map((n) => ({ ...n }));
    const [from, to] = [nodes[spot.node], nodes[(spot.node + 1) % nodes.length]];
    const added: PathNode = { ...spot.point, in: null, out: null };
    const [left, right] = [partOf(segment, 0, spot.t), partOf(segment, spot.t, 1)];
    if (from && to && left.curve && right.curve) {
      from.out = minus(left.curve[0], from);
      added.in = minus(left.curve[1], spot.point);
      added.out = minus(right.curve[0], spot.point);
      to.in = minus(right.curve[1], to);
    }
    return { ...loop, nodes: [...nodes.slice(0, at.node), added, ...nodes.slice(at.node)] };
  });
  return { loops: next, at };
}

/** Titik di garis, untuk mendekatkan pegangan. */
export const handleAt = (node: PathNode, side: Side): Point | null => {
  const handle = node[side];
  return handle && plus(node, handle);
};
