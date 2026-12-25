import type { SceneElement } from './blb';
import { combinePaths, type CombineOp } from './combine';
import { drawnRadius, effectsOf, fitCorners, withEffects } from './effects';
import {
  customOf,
  edited,
  groupsOf,
  isRecord,
  num,
  str,
  type Custom,
  type EditStamp,
  type Elements,
} from './element';
import { unitsOf } from './inspect';
import { boxOf } from './placement';
import {
  distance,
  isVector,
  mapLoops,
  minus,
  pathShape,
  readPath,
  VECTOR_TYPE,
  type PathLoop,
  type PathNode,
  type Point,
} from './vector';

/**
 * Bentuk pena di papan (06 §4.11): bentuk biasa dibaca sebagai titik dan kurva, lalu diubah
 * titiknya atau digabung. Bendanya tetap yang lama, jadi nama, sambungan, dan salinannya ikut.
 */

/** Jarak pegangan supaya kurvanya menyerupai seperempat lingkaran. */
const ARC = 0.5522847498;
/** Pegangan kurva kubik yang sama dengan kurva kuadrat milik Excalidraw. */
const QUAD = 2 / 3;
/** Garis dianggap tertutup oleh Excalidraw bila ujungnya sedekat ini. */
const LOOP_GAP = 8;

const node = (x: number, y: number, into: Point | null = null, out: Point | null = null) => ({
  x,
  y,
  in: into,
  out,
});
const flat = (x: number, y: number): Point | null => (x === 0 && y === 0 ? null : { x, y });

function rectanglePath(e: SceneElement, w: number, h: number): PathNode[] {
  const { corners } = effectsOf(e);
  const r = drawnRadius(e);
  const [a, b, c, d] = corners ? fitCorners(corners, w, h) : [r, r, r, r];
  const pull = corners ? ARC : QUAD;
  const corner = (x: number, y: number, r: number, from: Point, to: Point): PathNode[] =>
    r < 0.01
      ? [node(x, y)]
      : [
          node(x + from.x * r, y + from.y * r, null, flat(-from.x * r * pull, -from.y * r * pull)),
          node(x + to.x * r, y + to.y * r, flat(-to.x * r * pull, -to.y * r * pull)),
        ];
  return [
    ...corner(0, 0, a, { x: 0, y: 1 }, { x: 1, y: 0 }),
    ...corner(w, 0, b, { x: -1, y: 0 }, { x: 0, y: 1 }),
    ...corner(w, h, c, { x: 0, y: -1 }, { x: -1, y: 0 }),
    ...corner(0, h, d, { x: 1, y: 0 }, { x: 0, y: -1 }),
  ];
}

function ellipsePath(w: number, h: number): PathNode[] {
  const [rx, ry] = [w / 2, h / 2];
  const [kx, ky] = [rx * ARC, ry * ARC];
  return [
    node(rx, 0, flat(-kx, 0), flat(kx, 0)),
    node(w, ry, flat(0, -ky), flat(0, ky)),
    node(rx, h, flat(kx, 0), flat(-kx, 0)),
    node(0, ry, flat(0, ky), flat(0, -ky)),
  ];
}

function diamondPath(e: SceneElement, w: number, h: number): PathNode[] {
  const tips: Point[] = [
    { x: w / 2, y: 0 },
    { x: w, y: h / 2 },
    { x: w / 2, y: h },
    { x: 0, y: h / 2 },
  ];
  if (!isRecord(e.roundness)) return tips.map((p) => node(p.x, p.y));
  return tips.flatMap((tip, i) => {
    // Sudutnya mulai melengkung di seperempat sisinya, dengan pegangan tepat di ujungnya.
    const near = (other: Point | undefined) => ({
      x: tip.x + ((other?.x ?? tip.x) - tip.x) / 4,
      y: tip.y + ((other?.y ?? tip.y) - tip.y) / 4,
    });
    const [from, to] = [near(tips.at(i - 1)), near(tips[(i + 1) % 4])];
    return [node(from.x, from.y, null, minus(tip, from)), node(to.x, to.y, minus(tip, to))];
  });
}

/** Garis dan coretan lurus yang ujungnya bertemu. */
function linePath(e: SceneElement): PathNode[] | null {
  const points = (Array.isArray(e.points) ? (e.points as unknown[]) : []).flatMap((p) =>
    Array.isArray(p) ? [{ x: num(p[0]), y: num(p[1]) }] : [],
  );
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last || points.length < 4 || distance(first, last) > LOOP_GAP) return null;
  const ring = points.slice(0, -1);
  if (!isRecord(e.roundness)) return ring.map((p) => node(p.x, p.y));
  return ring.map((p, i) => {
    const [before, after] = [ring.at(i - 1) ?? p, ring[(i + 1) % ring.length] ?? p];
    const pull = { x: (after.x - before.x) / 6, y: (after.y - before.y) / 6 };
    return node(p.x, p.y, flat(-pull.x, -pull.y), flat(pull.x, pull.y));
  });
}

/** Garis tepi di koordinat papan, sesudah diputar. `null` = bukan bentuk. */
export function shapePath(e: SceneElement): PathLoop[] | null {
  const [w, h] = [num(e.width), num(e.height)];
  const closed = (nodes: PathNode[] | null): PathLoop[] | null =>
    nodes && [{ closed: true, nodes }];
  const loops = isVector(e)
    ? readPath(e)
    : e.type === 'rectangle'
      ? closed(rectanglePath(e, w, h))
      : e.type === 'ellipse'
        ? closed(ellipsePath(w, h))
        : e.type === 'diamond'
          ? closed(diamondPath(e, w, h))
          : e.type === 'line'
            ? closed(linePath(e))
            : null;
  const box = boxOf(e);
  if (!loops || !box) return null;
  const angle = num(e.angle);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const turn = (p: Point) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos });
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const [left, top] = [num(e.x) - center.x, num(e.y) - center.y];
  return mapLoops(
    loops,
    (p) => {
      const at = turn({ x: p.x + left, y: p.y + top });
      return { x: at.x + center.x, y: at.y + center.y };
    },
    turn,
  );
}

const closedPath = (e: SceneElement): PathLoop[] | null => {
  const loops = e.isDeleted ? null : shapePath(e);
  return loops?.every((l) => l.closed && l.nodes.length > 1) ? loops : null;
};

/** Bentuk biasa menjadi bentuk pena dengan garis tepi ini; gayanya tetap. */
function reshaped(e: SceneElement, loops: readonly PathLoop[]): Custom {
  const { path, ...shape } = pathShape(loops);
  const effects = { ...effectsOf(e), corners: undefined };
  const next = { ...e, ...shape, customData: { ...customOf(e), lbPath: path } };
  return {
    ...shape,
    angle: 0,
    roundness: null,
    lastCommittedPoint: null,
    // Panah dan teks tidak bisa menempel di bentuk pena.
    boundElements: [],
    ...withEffects(next, effects),
  };
}

/** Lepaskan teks dan panah dari benda yang tidak bisa lagi memuatnya. */
function unbound(e: SceneElement, gone: ReadonlySet<string>): Custom {
  const holds = (value: unknown) => isRecord(value) && gone.has(str(value.elementId));
  return {
    ...(gone.has(str(e.containerId)) ? { containerId: null } : {}),
    ...(holds(e.startBinding) ? { startBinding: null } : {}),
    ...(holds(e.endBinding) ? { endBinding: null } : {}),
  };
}

const patched = (e: SceneElement, patch: Custom, stamp: EditStamp) =>
  Object.keys(patch).length > 0 ? edited(e, patch, stamp) : e;

export interface PathStyle {
  stroke: string;
  fill: string;
  strokeWidth: number;
  strokeStyle: string;
  opacity: number;
}

/** Bentuk baru dari pena, di koordinat papan. */
export function createPath(
  loops: readonly PathLoop[],
  style: PathStyle,
  frameId: string | null,
  newId: () => string,
): SceneElement {
  const base: SceneElement = {
    id: newId(),
    type: VECTOR_TYPE,
    version: 1,
    versionNonce: 0,
    isDeleted: false,
    index: null,
    strokeColor: style.stroke,
    backgroundColor: style.fill,
    fillStyle: 'solid',
    strokeWidth: style.strokeWidth,
    strokeStyle: style.strokeStyle,
    roughness: 0,
    opacity: style.opacity,
    groupIds: [],
    frameId,
    seed: 1,
    updated: 0,
    link: null,
    locked: false,
  };
  return { ...base, ...reshaped(base, loops) };
}

/** Titik satu bentuk diubah. Teks di dalamnya tetap ikut, sebagai satu kelompok. */
export function setPath(
  elements: Elements,
  id: string,
  loops: readonly PathLoop[],
  stamp: EditStamp,
  newId: () => string,
): SceneElement[] | null {
  const target = elements.find((e) => e.id === id && !e.isDeleted);
  if (!target || loops.length === 0) return null;
  const gone = new Set(isVector(target) ? [] : [id]);
  const texts = new Set(
    elements.flatMap((e) => (!e.isDeleted && gone.has(str(e.containerId)) ? [e.id] : [])),
  );
  const group = texts.size > 0 && groupsOf(target).length === 0 ? [newId()] : null;
  return elements.map((e) => {
    const joined = group && (e.id === id || texts.has(e.id)) ? { groupIds: group } : {};
    if (e.id === id) return edited(e, { ...reshaped(e, loops), ...joined }, stamp);
    return e.isDeleted ? e : patched(e, { ...unbound(e, gone), ...joined }, stamp);
  });
}

export interface ShapeReading {
  /** Benda yang titiknya bisa diubah. */
  path: string | null;
  combine: boolean;
}

/** Yang bisa dilakukan dengan pilihan ini; `null` = tidak ada. */
export function readShapes(elements: Elements, ids: readonly string[]): ShapeReading | null {
  if (ids.length === 0) return null;
  const units = unitsOf(elements, ids);
  const plain = units.every((u) => u.layer.kind !== 'frame' && u.layer.type !== 'table');
  if (!plain) return null;
  const [only] = units;
  if (units.length === 1) {
    const [self] = only?.layer.kind === 'element' ? only.members : [];
    return self && self.type !== 'line' && shapePath(self)
      ? { path: self.id, combine: false }
      : null;
  }
  return units.every((u) => u.members.some(closedPath)) ? { path: null, combine: true } : null;
}

/**
 * Gabung semua bentuk terpilih menjadi satu, dengan gaya bentuk yang paling belakang.
 * `null` = tidak ada yang tersisa. Teks dan garis di dalam kelompok terpilih tidak disentuh.
 */
export function combineShapes(
  elements: Elements,
  ids: readonly string[],
  op: CombineOp,
  stamp: EditStamp,
): SceneElement[] | null {
  if (!readShapes(elements, ids)?.combine) return null;
  const place = new Map(elements.map((e, i) => [e.id, i]));
  const at = (e: SceneElement | undefined) => place.get(e?.id ?? '') ?? 0;
  const units = unitsOf(elements, ids)
    .map(({ layer, members }) => ({
      layer,
      shapes: members.filter(closedPath).sort((a, b) => at(a) - at(b)),
    }))
    .sort((a, b) => at(a.shapes[0]) - at(b.shapes[0]));
  const [bottom] = units;
  const base = bottom?.shapes[0];
  if (!bottom || !base) return null;
  // Isi satu kelompok dianggap satu bentuk.
  const loops = combinePaths(
    units.map(({ shapes }) => {
      const paths = shapes.map((e) => closedPath(e) ?? []);
      return paths.length > 1 ? combinePaths(paths, 'union') : (paths[0] ?? []);
    }),
    op,
  );
  if (loops.length === 0) return null;

  const used = units.flatMap((u) => u.shapes);
  const gone = new Set(used.map((e) => e.id));
  const { groupId } = bottom.layer;
  const groups = groupsOf(base);
  const result = edited(
    base,
    {
      ...reshaped(base, loops),
      groupIds: groupId ? groups.slice(groups.indexOf(groupId) + 1) : groups,
    },
    stamp,
  );
  const last = Math.max(...used.map(at));
  return elements.flatMap((e, i) => {
    if (i === last)
      return e.id === base.id ? [result] : [edited(e, { isDeleted: true }, stamp), result];
    if (e.id === base.id) return [];
    if (gone.has(e.id)) return [edited(e, { isDeleted: true }, stamp)];
    return [e.isDeleted ? e : patched(e, unbound(e, gone), stamp)];
  });
}
