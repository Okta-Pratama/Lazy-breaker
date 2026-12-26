import {
  distance,
  flatten,
  minus,
  partOf,
  segmentsOf,
  type PathLoop,
  type PathNode,
  type Point,
  type Segment,
} from './vector';

/**
 * Gabung, potong, irisan, dan selisih bentuk (06 §4.11). Semua garis tepi dipecah di titik
 * potongnya, lalu yang disimpan hanya ruas yang memisahkan bagian dalam dan luar hasilnya.
 * Setiap ruas ingat lengkungan asalnya, jadi hasilnya tetap kurva dengan sedikit titik.
 */
export type CombineOp = 'union' | 'subtract' | 'intersect' | 'exclude';

const STEPS = 32;
/** Titik yang lebih dekat dari ini dianggap satu titik. */
const SNAP = 1e-3;
/** Serpihan yang tidak terlihat. */
const MIN_AREA = 0.05;

interface Chord {
  a: Point;
  b: Point;
  shape: number;
  segment: Segment;
  t0: number;
  t1: number;
  /** Titik potong di sepanjang garis ini, 0 sampai 1. */
  cuts: { at: number; vertex: number }[];
}
interface Edge {
  from: number;
  to: number;
  segment: Segment;
  t0: number;
  t1: number;
}

const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;

/** Titik yang berimpit mendapat nomor yang sama. */
class Vertices {
  readonly points: Point[] = [];
  private cells = new Map<string, number[]>();
  at(p: Point): number {
    const [cx, cy] = [Math.floor(p.x / SNAP), Math.floor(p.y / SNAP)];
    for (let i = -1; i <= 1; i += 1)
      for (let j = -1; j <= 1; j += 1)
        for (const v of this.cells.get(`${String(cx + i)} ${String(cy + j)}`) ?? [])
          if (distance(this.get(v), p) < SNAP) return v;
    const key = `${String(cx)} ${String(cy)}`;
    this.cells.set(key, [...(this.cells.get(key) ?? []), this.points.length]);
    return this.points.push(p) - 1;
  }
  get(v: number): Point {
    return this.points[v] ?? { x: 0, y: 0 };
  }
}

function chordsOf(loops: readonly PathLoop[], shape: number): Chord[] {
  return loops.flatMap((loop) =>
    segmentsOf({ ...loop, closed: true }).flatMap((segment) => {
      const steps = segment.curve ? STEPS : 1;
      const points = segment.curve
        ? flatten({ closed: false, nodes: nodesOf(segment) }, STEPS)
        : [segment.from, segment.to];
      return points.slice(1).map((b, i): Chord => ({
        a: points[i] as Point,
        b,
        shape,
        segment,
        t0: i / steps,
        t1: (i + 1) / steps,
        cuts: [],
      }));
    }),
  );
}
const nodesOf = ({ from, to, curve }: Segment): PathNode[] => [
  { ...from, in: null, out: curve && minus(curve[0], from) },
  { ...to, in: curve && minus(curve[1], to), out: null },
];

function cut(c: Chord, d: Chord, vertices: Vertices) {
  const [r, s] = [minus(c.b, c.a), minus(d.b, d.a)];
  const gap = minus(d.a, c.a);
  const [rr, ss] = [dot(r, r), dot(s, s)];
  if (rr === 0 || ss === 0) return;
  const turn = cross(r, s);
  const [slackC, slackD] = [SNAP / Math.sqrt(rr), SNAP / Math.sqrt(ss)];
  if (Math.abs(turn) > 1e-9 * Math.sqrt(rr * ss)) {
    const [t, u] = [cross(gap, s) / turn, cross(gap, r) / turn];
    if (t >= -slackC && t <= 1 + slackC && u >= -slackD && u <= 1 + slackD) {
      const vertex = vertices.at({ x: c.a.x + r.x * t, y: c.a.y + r.y * t });
      c.cuts.push({ at: t, vertex });
      d.cuts.push({ at: u, vertex });
    }
  }
  // Ujung yang menempel di garis lain, termasuk garis yang berimpit.
  const touch = (line: Chord, way: Point, size: number, p: Point) => {
    const t = dot(minus(p, line.a), way) / size;
    if (t <= 0 || t >= 1) return;
    if (distance(p, { x: line.a.x + way.x * t, y: line.a.y + way.y * t }) < SNAP)
      line.cuts.push({ at: t, vertex: vertices.at(p) });
  };
  touch(c, r, rr, d.a);
  touch(c, r, rr, d.b);
  touch(d, s, ss, c.a);
  touch(d, s, ss, c.b);
}

/** Potong semua garis di titik temunya. */
function split(chords: Chord[]): { vertices: Vertices; edges: Edge[][] } {
  const vertices = new Vertices();
  for (const c of chords) {
    c.cuts.push({ at: 0, vertex: vertices.at(c.a) }, { at: 1, vertex: vertices.at(c.b) });
  }
  const sorted = [...chords].sort((c, d) => Math.min(c.a.x, c.b.x) - Math.min(d.a.x, d.b.x));
  sorted.forEach((c, i) => {
    const right = Math.max(c.a.x, c.b.x) + SNAP;
    const [top, bottom] = [Math.min(c.a.y, c.b.y) - SNAP, Math.max(c.a.y, c.b.y) + SNAP];
    for (let j = i + 1; j < sorted.length; j += 1) {
      const d = sorted[j] as Chord;
      if (Math.min(d.a.x, d.b.x) > right) break;
      if (Math.max(d.a.y, d.b.y) >= top && Math.min(d.a.y, d.b.y) <= bottom) cut(c, d, vertices);
    }
  });
  const edges: Edge[][] = [];
  for (const { cuts, shape, segment, t0, t1 } of chords) {
    const list = (edges[shape] ??= []);
    cuts.sort((a, b) => a.at - b.at);
    cuts.slice(1).forEach((to, i) => {
      const from = cuts[i];
      if (!from || from.vertex === to.vertex) return;
      const t = (at: number) => t0 + (t1 - t0) * Math.min(1, Math.max(0, at));
      list.push({ from: from.vertex, to: to.vertex, segment, t0: t(from.at), t1: t(to.at) });
    });
  }
  return { vertices, edges };
}

/** Ganjil-genap, sama dengan cara bentuknya digambar. */
function contains(edges: readonly Edge[], vertices: Vertices, p: Point): boolean {
  let inside = false;
  for (const { from, to } of edges) {
    const [a, b] = [vertices.get(from), vertices.get(to)];
    if (a.y <= p.y === b.y <= p.y) continue;
    if (a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x) > p.x) inside = !inside;
  }
  return inside;
}

const KEEPS: Record<CombineOp, (inside: boolean[]) => boolean> = {
  union: (inside) => inside.some(Boolean),
  subtract: ([base, ...others]) => Boolean(base) && !others.some(Boolean),
  intersect: (inside) => inside.every(Boolean),
  exclude: (inside) => inside.filter(Boolean).length % 2 === 1,
};

/** Ruas batas hasilnya, diarahkan supaya bagian dalam selalu di sisi yang sama. */
function boundary(edges: Edge[][], vertices: Vertices, op: CombineOp): Edge[] {
  const seen = new Set<string>();
  const kept: Edge[] = [];
  for (const edge of edges.flat()) {
    const key = [edge.from, edge.to].sort((a, b) => a - b).join(' ');
    if (seen.has(key)) continue;
    seen.add(key);
    const [a, b] = [vertices.get(edge.from), vertices.get(edge.to)];
    const size = distance(a, b);
    const side = (way: 1 | -1) => {
      const off = (1e-5 * way) / size;
      const p = {
        x: (a.x + b.x) / 2 + (b.y - a.y) * off,
        y: (a.y + b.y) / 2 - (b.x - a.x) * off,
      };
      return KEEPS[op](edges.map((list) => contains(list, vertices, p)));
    };
    const [one, other] = [side(1), side(-1)];
    if (one === other) continue;
    kept.push(one ? edge : { ...edge, from: edge.to, to: edge.from, t0: edge.t1, t1: edge.t0 });
  }
  return kept;
}

/** Sambung ruas-ruasnya menjadi garis tepi tertutup. */
function chain(edges: Edge[], vertices: Vertices): Edge[][] {
  const leaving = new Map<number, Edge[]>();
  for (const e of edges) leaving.set(e.from, [...(leaving.get(e.from) ?? []), e]);
  const take = (e: Edge) => {
    leaving.set(
      e.from,
      (leaving.get(e.from) ?? []).filter((x) => x !== e),
    );
  };
  const wayOf = (e: Edge) => minus(vertices.get(e.to), vertices.get(e.from));
  const loops: Edge[][] = [];
  for (const start of edges) {
    if (!leaving.get(start.from)?.includes(start)) continue;
    const loop = [start];
    take(start);
    let last = start;
    while (last.to !== start.from) {
      const way = wayOf(last);
      // Di persimpangan, belok ke arah bagian dalam: dua bidang yang bersentuhan tetap terpisah.
      const bend = (e: Edge) => Math.atan2(cross(way, wayOf(e)), dot(way, wayOf(e)));
      const next = [...(leaving.get(last.to) ?? [])].sort((a, b) => bend(a) - bend(b))[0];
      if (!next) break;
      take(next);
      loop.push(next);
      last = next;
    }
    if (last.to === start.from) loops.push(loop);
  }
  return loops;
}

/** Ruas yang bersambung di lengkungan yang sama dijadikan satu lagi. */
function rebuild(loop: Edge[], vertices: Vertices): PathLoop | null {
  const joins = (a: Edge | undefined, b: Edge | undefined) =>
    Boolean(a && b && a.segment === b.segment && Math.abs(a.t1 - b.t0) < 1e-6);
  const begin = loop.findIndex((e, i) => !joins(loop.at(i - 1), e));
  const ordered = begin > 0 ? [...loop.slice(begin), ...loop.slice(0, begin)] : loop;
  const pieces: Edge[] = [];
  for (const e of ordered) {
    const last = pieces.at(-1);
    if (last && joins(last, e)) pieces[pieces.length - 1] = { ...last, to: e.to, t1: e.t1 };
    else pieces.push(e);
  }
  const curves = pieces.map((e) => {
    const part = e.segment.curve && partOf(e.segment, e.t0, e.t1);
    return part?.curve
      ? { out: minus(part.curve[0], part.from), in: minus(part.curve[1], part.to) }
      : null;
  });
  const nodes = pieces.map((e, i): PathNode => ({
    ...vertices.get(e.from),
    in: curves.at(i - 1)?.in ?? null,
    out: curves[i]?.out ?? null,
  }));
  // Titik di tengah garis lurus tidak ada gunanya.
  const useful = nodes.filter((n, i) => {
    const [before, after] = [nodes.at(i - 1), nodes[(i + 1) % nodes.length]];
    if (n.in || n.out || !before || !after || before.out || after.in) return true;
    const [a, b] = [minus(n, before), minus(after, n)];
    return Math.abs(cross(a, b)) > SNAP * distance(before, after) || dot(a, b) < 0;
  });
  const outline = flatten({ closed: true, nodes: useful });
  const area = outline.reduce((sum, p, i) => sum + cross(p, outline.at(i - 1) ?? p), 0) / 2;
  return Math.abs(area) > MIN_AREA ? { closed: true, nodes: useful } : null;
}

/** `shapes` dari yang paling belakang; saat dipotong, yang pertama yang tersisa. */
export function combinePaths(shapes: readonly PathLoop[][], op: CombineOp): PathLoop[] {
  const chords = shapes.flatMap(chordsOf);
  const { vertices, edges } = split(chords);
  const filled = shapes.map((_, i) => edges[i] ?? []);
  return chain(boundary(filled, vertices, op), vertices).flatMap(
    (loop) => rebuild(loop, vertices) ?? [],
  );
}
