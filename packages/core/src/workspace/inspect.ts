import { PROJECT_COLORS_MAX, type SceneElement } from './blb';
import {
  drawnRadius,
  effectsOf,
  fitCorners,
  realColor,
  withEffects,
  type Corners,
  type Effects,
  type Gradient,
  type Shadow,
} from './effects';
import {
  edited,
  hiddenMark,
  isRecord,
  num,
  str,
  withCustom,
  type Custom,
  type EditStamp,
  type Elements,
} from './element';
import { findLayer, readLayers, type Layer } from './layers';
import { boxOf, type Box } from './placement';
import { isVector } from './vector';

/**
 * Panel Gaya (06 §4.5): membaca dan mengubah ukuran, letak, dan gaya benda terpilih. Pilihan
 * disebut dengan id lapisan, jadi satu kelompok dihitung sebagai satu benda.
 */
export type Reading<T> = T | 'mixed' | null;

export interface StyleValues {
  fill: string;
  stroke: string;
  textColor: string;
  strokeWidth: number;
  strokeStyle: string;
  fillStyle: string;
  roughness: number;
  opacity: number;
  fontFamily: number;
  fontSize: number;
  textAlign: string;
  /** Garis dan panah: lengkung atau lurus. */
  curved: boolean;
  startArrowhead: string;
  endArrowhead: string;
}
export type StylePatch = Partial<
  StyleValues & {
    radius: number;
    /** `null` melepas efeknya. */
    corners: Corners;
    gradient: Gradient | null;
    shadow: Shadow | null;
  }
>;

export interface Inspection {
  count: number;
  /** Bingkai yang memuat semuanya; `box` dihitung dari pojok kirinya. `null` = koordinat papan. */
  frameId: string | null;
  box: Box;
  /** Derajat, 0 sampai 359. */
  angle: Reading<number>;
  /** Campuran bila sudutnya berbeda; rinciannya di `corners`. */
  radius: Reading<number>;
  corners: Reading<Corners>;
  /** `none` = bisa dipasang tetapi belum ada. */
  gradient: Reading<Gradient | 'none'>;
  shadow: Reading<Shadow | 'none'>;
  sizable: { width: boolean; height: boolean };
  /** `null` = tidak berlaku untuk pilihan ini. */
  style: { [K in keyof StyleValues]: Reading<StyleValues[K]> };
}

export type AlignEdge = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type Axis = 'horizontal' | 'vertical';

interface Point {
  x: number;
  y: number;
}
interface Unit {
  layer: Layer;
  members: SceneElement[];
  box: Box;
}

/** Jarak teks ke tepi wadahnya di Excalidraw. */
const TEXT_PADDING = 5;
const NO_ARROWHEAD = 'none';

/** `+ 0` membuang minus nol. */
const round = (value: number) => Math.round(value * 1000) / 1000 + 0;
const isText = (e: SceneElement) => e.type === 'text';
const isShape = (e: SceneElement) =>
  e.type === 'rectangle' || e.type === 'ellipse' || e.type === 'diamond' || isVector(e);
const isPath = (e: SceneElement) =>
  e.type === 'line' || e.type === 'arrow' || e.type === 'freedraw';
const isLinear = (e: SceneElement) => e.type === 'line' || e.type === 'arrow';
const hasRadius = (e: SceneElement) => e.type === 'rectangle' || e.type === 'diamond';
const pointsOf = (e: SceneElement): [number, number][] =>
  Array.isArray(e.points)
    ? e.points.filter(
        (p): p is [number, number] =>
          Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number',
      )
    : [];
const boxed = (e: SceneElement): Box => boxOf(e) ?? { x: 0, y: 0, width: 0, height: 0 };
const centerOf = (b: Box): Point => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

function turn(p: Point, around: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - around.x;
  const dy = p.y - around.y;
  return { x: around.x + dx * cos - dy * sin, y: around.y + dx * sin + dy * cos };
}

/** Kotak yang menutup semua `boxes`. */
export function unionBox(boxes: readonly Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
    height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
  };
}

/** Ruang yang ditempati setelah diputar. */
export function outerBox(e: SceneElement): Box {
  const box = boxed(e);
  const angle = num(e.angle);
  if (angle === 0) return box;
  const center = centerOf(box);
  const corners = [
    { x: box.x, y: box.y },
    { x: box.x + box.width, y: box.y },
    { x: box.x, y: box.y + box.height },
    { x: box.x + box.width, y: box.y + box.height },
  ].map((p) => turn(p, center, angle));
  return unionBox(corners.map((p) => ({ ...p, width: 0, height: 0 })));
}

export function unitsOf(elements: Elements, ids: readonly string[]): Unit[] {
  const layers = readLayers(elements);
  const byId = new Map(elements.map((e) => [e.id, e]));
  return ids.flatMap((id) => {
    const layer = findLayer(layers, id)?.layer;
    if (!layer) return [];
    const members = layer.elementIds.flatMap((e) => byId.get(e) ?? []);
    const [self] = members;
    if (!self) return [];
    // Isi bingkai boleh keluar dari tepinya; teks terikat selalu di dalam wadahnya.
    const box =
      layer.kind === 'group'
        ? unionBox(members.filter((e) => !str(e.containerId)).map(outerBox))
        : boxed(self);
    return [{ layer, members, box }];
  });
}

/** Benda yang mewakili satu pilihan: kotak terbesarnya, atau garisnya bila tidak ada kotak. */
function mainOf({ layer, members }: Unit): SceneElement[] {
  if (layer.kind === 'frame') return [];
  const shapes = members.filter(isShape);
  const area = (e: SceneElement) => num(e.width) * num(e.height);
  const largest = Math.max(...shapes.map(area));
  // Beberapa kotak seukuran (baris daftar) dianggap sama pentingnya.
  return shapes.length > 0
    ? shapes.filter((e) => area(e) >= largest * 0.99)
    : members.filter(isPath);
}
const framesOf = (units: Unit[]) =>
  units.flatMap((u) => (u.layer.kind === 'frame' ? u.members.slice(0, 1) : []));
const paintedOf = (units: Unit[]) =>
  units.flatMap((u) => (u.layer.kind === 'frame' ? [] : u.members));

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

function read<T>(elements: SceneElement[], value: (e: SceneElement) => T): Reading<T> {
  const [first, ...rest] = elements.map(value);
  if (first === undefined) return null;
  return rest.every((v) => same(v, first)) ? first : 'mixed';
}

/** Sudut yang tampil, dari kiri atas searah jarum jam. */
function cornersOf(e: SceneElement): Corners {
  const { corners } = effectsOf(e);
  const radius = drawnRadius(e);
  if (!corners || e.type !== 'rectangle') return [radius, radius, radius, radius];
  const fitted = fitCorners(corners, num(e.width), num(e.height));
  return fitted.map((r) => Math.round(r * 100) / 100) as Corners;
}

const toDegrees = (radians: number) => {
  const degrees = Math.round(((radians * 180) / Math.PI) * 100) / 100;
  return ((degrees % 360) + 360) % 360;
};

/** Bingkai tempat semua benda terpilih berada. */
function commonFrame(elements: Elements, units: Unit[]): SceneElement | null {
  const frames = new Set(
    units.map((u) => (u.layer.kind === 'frame' ? '' : str(u.members[0]?.frameId))),
  );
  const [id] = frames;
  if (frames.size !== 1 || !id) return null;
  return elements.find((e) => e.id === id && e.type === 'frame' && !e.isDeleted) ?? null;
}

export function inspect(elements: Elements, ids: readonly string[]): Inspection | null {
  const units = unitsOf(elements, ids);
  if (units.length === 0) return null;
  const frame = commonFrame(elements, units);
  const box = unionBox(units.map((u) => u.box));
  const origin = frame ? boxed(frame) : { x: 0, y: 0 };
  const main = units.flatMap(mainOf);
  const painted = paintedOf(units);
  const texts = painted.filter(isText);
  const boxes = main.filter(hasRadius);
  const frames = framesOf(units);
  /** Yang punya bidang isi; garis tertutup juga punya, tetapi tidak bisa bergradasi. */
  const filled = [...main.filter(isShape), ...frames];
  const lines = main.filter(isLinear);
  const arrows = main.filter((e) => e.type === 'arrow');
  const solid = painted.some((e) => !isText(e)) || units.some((u) => u.layer.kind === 'frame');
  return {
    count: units.length,
    frameId: frame?.id ?? null,
    box: { ...box, x: box.x - origin.x, y: box.y - origin.y },
    angle: units.some((u) => u.layer.kind === 'frame')
      ? null
      : read(painted, (e) => toDegrees(num(e.angle))),
    radius: read(boxes, (e) => {
      const [first, ...others] = cornersOf(e);
      return others.every((r) => r === first) ? first : 'mixed';
    }),
    corners: read(
      boxes.filter((e) => e.type === 'rectangle'),
      cornersOf,
    ),
    gradient: read(filled, (e) => effectsOf(e).gradient ?? 'none'),
    shadow: read(main.filter(isShape), (e) => effectsOf(e).shadow ?? 'none'),
    sizable: { width: solid || texts.length === 1, height: solid },
    style: {
      fill: read(
        [...main.filter((e) => e.type !== 'arrow'), ...frames],
        (e) =>
          (e.type === 'frame' ? effectsOf(e).fill : realColor(e.backgroundColor)) || 'transparent',
      ),
      stroke: read(main, (e) => realColor(e.strokeColor)),
      textColor: read(texts, (e) => str(e.strokeColor)),
      strokeWidth: read(main, (e) => num(e.strokeWidth, 1)),
      strokeStyle: read(
        main.filter((e) => e.type !== 'freedraw' || isVector(e)),
        (e) => str(e.strokeStyle) || 'solid',
      ),
      fillStyle: read(
        main.filter((e) => e.type !== 'arrow' && !isVector(e)),
        (e) => str(e.fillStyle) || 'solid',
      ),
      roughness: read(
        main.filter((e) => e.type !== 'freedraw'),
        (e) => num(e.roughness),
      ),
      opacity: read(painted, (e) => hiddenMark(e)?.opacity ?? num(e.opacity, 100)),
      fontFamily: read(texts, (e) => num(e.fontFamily)),
      fontSize: read(texts, (e) => Math.round(num(e.fontSize) * 100) / 100),
      textAlign: read(texts, (e) => str(e.textAlign) || 'left'),
      curved: read(
        lines.filter((e) => e.elbowed !== true),
        (e) => isRecord(e.roundness),
      ),
      startArrowhead: read(arrows, (e) => str(e.startArrowhead) || NO_ARROWHEAD),
      endArrowhead: read(arrows, (e) => str(e.endArrowhead) || NO_ARROWHEAD),
    },
  };
}

/** Terapkan perubahan per elemen; `null` = tidak ada yang berubah. */
export function apply(
  elements: Elements,
  patches: ReadonlyMap<string, Custom>,
  stamp: EditStamp,
): SceneElement[] | null {
  const next = elements.map((e) => {
    const patch = patches.get(e.id);
    if (!patch || Object.entries(patch).every(([key, value]) => same(e[key], value))) return e;
    return edited(e, patch, stamp);
  });
  return next.some((e, i) => e !== elements[i]) ? next : null;
}

/** Tempat teks di dalam wadahnya, seperti yang dihitung Excalidraw. */
function boundTextPlace(container: SceneElement, text: SceneElement): Custom {
  const box = boxed(container);
  let inset = { x: TEXT_PADDING, y: TEXT_PADDING };
  if (container.type === 'ellipse') {
    const share = (1 - Math.SQRT2 / 2) / 2;
    inset = { x: inset.x + box.width * share, y: inset.y + box.height * share };
  } else if (container.type === 'diamond') {
    inset = { x: inset.x + box.width / 4, y: inset.y + box.height / 4 };
  }
  const width = num(text.width);
  const height = num(text.height);
  const place = (start: number, size: number, pad: number, own: number, side: -1 | 0 | 1) =>
    side === -1 ? start + pad : side === 1 ? start + size - pad - own : start + size / 2 - own / 2;
  const x = place(
    box.x,
    box.width,
    inset.x,
    width,
    text.textAlign === 'left' ? -1 : text.textAlign === 'right' ? 1 : 0,
  );
  const y = place(
    box.y,
    box.height,
    inset.y,
    height,
    text.verticalAlign === 'top' ? -1 : text.verticalAlign === 'bottom' ? 1 : 0,
  );
  const angle = num(container.angle);
  const center = turn({ x: x + width / 2, y: y + height / 2 }, centerOf(box), angle);
  return { x: round(center.x - width / 2), y: round(center.y - height / 2), angle };
}

const boundShape = (e: SceneElement, byId: ReadonlyMap<string, SceneElement>) => {
  const container = isText(e) ? byId.get(str(e.containerId)) : undefined;
  return container && !isPath(container) ? container : null;
};

/** Teks dipasang lagi di wadah yang ukurannya berubah. */
function settleTexts(before: Elements, after: SceneElement[], stamp: EditStamp): SceneElement[] {
  const old = new Map(before.map((e) => [e.id, e]));
  const byId = new Map(after.map((e) => [e.id, e]));
  return after.map((e) => {
    const container = boundShape(e, byId);
    if (!container || container === old.get(container.id)) return e;
    const place = boundTextPlace(container, e);
    if (Object.entries(place).every(([key, value]) => same(e[key], value))) return e;
    // Yang sudah diubah di langkah yang sama tidak dinaikkan versinya dua kali.
    return e === old.get(e.id) ? edited(e, place, stamp) : { ...e, ...place };
  });
}

/** Ujung panah yang menempel ikut benda yang pindah atau berubah ukuran. */
function followArrows(before: Elements, after: SceneElement[], stamp: EditStamp): SceneElement[] {
  const old = new Map(before.map((e) => [e.id, e]));
  const byId = new Map(after.map((e) => [e.id, e]));
  const labels = new Map<string, Point>();
  const next = after.map((e) => {
    if (e.type !== 'arrow' || e.isDeleted || e !== old.get(e.id)) return e;
    const points = pointsOf(e).map(([x, y]) => ({ x: num(e.x) + x, y: num(e.y) + y }));
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last || points.length < 2) return e;
    const shift = (binding: unknown, p: Point): Point | null => {
      const id = isRecord(binding) ? str(binding.elementId) : '';
      const [a, b] = [old.get(id), byId.get(id)];
      if (!a || !b || a === b) return null;
      const [from, to] = [boxed(a), boxed(b)];
      const map = (v: number, s: number, size: number, s2: number, size2: number) =>
        size > 0 ? s2 + ((v - s) * size2) / size : v + s2 - s;
      const moved = {
        x: map(p.x, from.x, from.width, to.x, to.width) - p.x,
        y: map(p.y, from.y, from.height, to.y, to.height) - p.y,
      };
      return moved.x === 0 && moved.y === 0 ? null : moved;
    };
    const none = { x: 0, y: 0 };
    const head = shift(e.startBinding, first) ?? none;
    const tail = shift(e.endBinding, last) ?? none;
    if (head === none && tail === none) return e;
    const together = head.x === tail.x && head.y === tail.y;
    let moved = points.map((p, i) => {
      const by = i === 0 || together ? head : i === points.length - 1 ? tail : none;
      return { x: p.x + by.x, y: p.y + by.y };
    });
    if (e.elbowed === true && !together) moved = squareUp(points, moved, head, tail);
    const [start] = moved;
    if (!start) return e;
    const relative = moved.map((p) => [round(p.x - start.x), round(p.y - start.y)]);
    const xs = relative.map((p) => p[0] ?? 0);
    const ys = relative.map((p) => p[1] ?? 0);
    labels.set(e.id, { x: (head.x + tail.x) / 2, y: (head.y + tail.y) / 2 });
    return edited(
      e,
      {
        x: round(start.x),
        y: round(start.y),
        points: relative,
        width: Math.max(...xs) - Math.min(...xs),
        height: Math.max(...ys) - Math.min(...ys),
        ...(e.elbowed === true ? { fixedSegments: null } : {}),
      },
      stamp,
    );
  });
  if (labels.size === 0) return next;
  return next.map((e) => {
    const by = isText(e) ? labels.get(str(e.containerId)) : undefined;
    return by && e === old.get(e.id)
      ? edited(e, { x: num(e.x) + by.x, y: num(e.y) + by.y }, stamp)
      : e;
  });
}

/** Panah siku: titik di sebelah ujungnya ikut, supaya semua ruasnya tetap datar atau tegak. */
function squareUp(from: Point[], moved: Point[], head: Point, tail: Point): Point[] {
  const [a, b] = [moved[0], moved.at(-1)];
  if (!a || !b) return moved;
  if (moved.length === 2) {
    if (a.x === b.x || a.y === b.y) return moved;
    const middle = (a.x + b.x) / 2;
    return [a, { x: middle, y: a.y }, { x: middle, y: b.y }, b];
  }
  const next = moved.map((p) => ({ ...p }));
  const pull = (end: number, beside: number, by: Point) => {
    const [p, q, target] = [from.at(end), from.at(beside), next.at(beside)];
    if (!p || !q || !target) return;
    if (Math.abs(p.x - q.x) < Math.abs(p.y - q.y)) target.x += by.x;
    else target.y += by.y;
  };
  pull(0, 1, head);
  pull(-1, -2, tail);
  return next;
}

/** Penutup setiap perubahan letak dan ukuran. */
export function finish(before: Elements, after: SceneElement[] | null, stamp: EditStamp) {
  return after && followArrows(before, settleTexts(before, after, stamp), stamp);
}

function shiftUnits(
  elements: Elements,
  shifts: { unit: Unit; x: number; y: number }[],
  stamp: EditStamp,
) {
  const patches = new Map<string, Custom>();
  for (const { unit, x, y } of shifts) {
    if (Math.abs(x) < 0.001 && Math.abs(y) < 0.001) continue;
    for (const e of unit.members)
      patches.set(e.id, { x: round(num(e.x) + x), y: round(num(e.y) + y) });
  }
  return finish(elements, apply(elements, patches, stamp), stamp);
}

/** `to` memakai koordinat yang sama dengan `inspect` (dari pojok bingkainya). */
export function moveSelection(
  elements: Elements,
  ids: readonly string[],
  to: Partial<Point>,
  stamp: EditStamp,
): SceneElement[] | null {
  const units = unitsOf(elements, ids);
  const box = inspect(elements, ids)?.box;
  if (!box) return null;
  const x = to.x === undefined ? 0 : to.x - box.x;
  const y = to.y === undefined ? 0 : to.y - box.y;
  return shiftUnits(
    elements,
    units.map((unit) => ({ unit, x, y })),
    stamp,
  );
}

/** Pojok kiri atas tetap di tempatnya. */
export function resizeSelection(
  elements: Elements,
  ids: readonly string[],
  size: { width?: number; height?: number },
  stamp: EditStamp,
): SceneElement[] | null {
  const units = unitsOf(elements, ids);
  const sizable = inspect(elements, ids)?.sizable;
  if (!sizable) return null;
  const from = unionBox(units.map((u) => u.box));
  const ratio = (wanted: number | undefined, own: number, can: boolean) =>
    wanted === undefined || own <= 0 || !can ? 1 : Math.max(1, wanted) / own;
  let sx = ratio(size.width, from.width, sizable.width);
  let sy = ratio(size.height, from.height, sizable.height);
  const single = units.length === 1 && units[0]?.layer.kind === 'element';
  const members = units.flatMap((u) => u.members);
  // Gambar tidak dilebarkan, dan benda miring di dalam kelompok tidak bisa ditarik satu arah.
  const locked = members.some((e) => e.type === 'image' || (!single && num(e.angle) !== 0));
  if (locked) sx = sy = size.width === undefined ? sy : sx;
  if (sx === 1 && sy === 1) return null;

  const byId = new Map(elements.map((e) => [e.id, e]));
  const patches = new Map<string, Custom>();
  const mapX = (x: number) => from.x + (x - from.x) * sx;
  const mapY = (y: number) => from.y + (y - from.y) * sy;
  for (const unit of units) {
    const [self] = unit.members;
    if (!self) continue;
    if (unit.layer.kind === 'frame') {
      const to = { x: round(mapX(num(self.x))), y: round(mapY(num(self.y))) };
      const by = { x: to.x - num(self.x), y: to.y - num(self.y) };
      for (const e of unit.members) patches.set(e.id, { x: num(e.x) + by.x, y: num(e.y) + by.y });
      patches.set(self.id, {
        ...to,
        width: round(num(self.width) * sx),
        height: round(num(self.height) * sy),
      });
      continue;
    }
    for (const e of unit.members) {
      if (isText(e)) {
        if (boundShape(e, byId)) continue;
        if (single) {
          patches.set(e.id, { width: round(num(e.width) * sx), autoResize: false });
          continue;
        }
        const share = e.textAlign === 'center' ? 0.5 : e.textAlign === 'right' ? 1 : 0;
        const [width, height] = [num(e.width), num(e.height)];
        patches.set(e.id, {
          x: round(mapX(num(e.x) + width * share) - width * share),
          y: round(mapY(num(e.y) + height / 2) - height / 2),
        });
        continue;
      }
      const patch: Custom = {
        x: round(mapX(num(e.x))),
        y: round(mapY(num(e.y))),
        width: round(num(e.width) * sx),
        height: round(num(e.height) * sy),
      };
      if (isPath(e)) {
        patch.points = pointsOf(e).map(([x, y]) => [round(x * sx), round(y * sy)]);
        if (e.elbowed === true) patch.fixedSegments = null;
      }
      const angle = num(e.angle);
      if (single && angle !== 0) {
        const next = boxed({ ...e, ...patch });
        const corner = turn(from, centerOf(from), angle);
        const drift = turn(next, centerOf(next), angle);
        patch.x = round(num(patch.x) + corner.x - drift.x);
        patch.y = round(num(patch.y) + corner.y - drift.y);
      }
      patches.set(e.id, patch);
    }
  }
  return finish(elements, apply(elements, patches, stamp), stamp);
}

/** Beberapa benda berputar bersama mengelilingi titik tengahnya. */
export function rotateSelection(
  elements: Elements,
  ids: readonly string[],
  degrees: number,
  stamp: EditStamp,
): SceneElement[] | null {
  const units = unitsOf(elements, ids);
  const angle = inspect(elements, ids)?.angle;
  if (angle === undefined || angle === null || !Number.isFinite(degrees)) return null;
  const by = ((degrees - (angle === 'mixed' ? 0 : angle)) * Math.PI) / 180;
  if (by === 0) return null;
  const center = centerOf(unionBox(units.map((u) => u.box)));
  const patches = new Map<string, Custom>();
  for (const e of paintedOf(units)) {
    const box = boxed(e);
    const from = centerOf(box);
    const to = turn(from, center, by);
    const full = Math.PI * 2;
    patches.set(e.id, {
      x: round(num(e.x) + to.x - from.x),
      y: round(num(e.y) + to.y - from.y),
      angle: (((num(e.angle) + by) % full) + full) % full,
    });
  }
  return finish(elements, apply(elements, patches, stamp), stamp);
}

/** Satu benda diratakan ke bingkainya, beberapa benda diratakan satu sama lain. */
export function alignSelection(
  elements: Elements,
  ids: readonly string[],
  edge: AlignEdge,
  stamp: EditStamp,
): SceneElement[] | null {
  const units = unitsOf(elements, ids);
  const frame = commonFrame(elements, units);
  if (units.length === 0 || (units.length === 1 && !frame)) return null;
  const area = units.length === 1 && frame ? boxed(frame) : unionBox(units.map((u) => u.box));
  const share = { left: 0, top: 0, center: 0.5, middle: 0.5, right: 1, bottom: 1 }[edge];
  const flat = edge === 'left' || edge === 'center' || edge === 'right';
  return shiftUnits(
    elements,
    units.map((unit) => ({
      unit,
      x: flat ? area.x + (area.width - unit.box.width) * share - unit.box.x : 0,
      y: flat ? 0 : area.y + (area.height - unit.box.height) * share - unit.box.y,
    })),
    stamp,
  );
}

/** Jarak antarbenda disamakan; dua yang paling tepi tetap di tempatnya. */
export function distributeSelection(
  elements: Elements,
  ids: readonly string[],
  axis: Axis,
  stamp: EditStamp,
): SceneElement[] | null {
  const units = unitsOf(elements, ids);
  if (units.length < 3) return null;
  const start = (b: Box) => (axis === 'horizontal' ? b.x : b.y);
  const size = (b: Box) => (axis === 'horizontal' ? b.width : b.height);
  const order = [...units].sort((a, b) => start(a.box) - start(b.box));
  const all = unionBox(units.map((u) => u.box));
  const gap = (size(all) - order.reduce((sum, u) => sum + size(u.box), 0)) / (order.length - 1);
  let next = start(all);
  const shifts = order.map((unit) => {
    const by = next - start(unit.box);
    next += size(unit.box) + gap;
    return { unit, x: axis === 'horizontal' ? by : 0, y: axis === 'horizontal' ? 0 : by };
  });
  return shiftUnits(elements, shifts, stamp);
}

export function styleSelection(
  elements: Elements,
  ids: readonly string[],
  style: StylePatch,
  stamp: EditStamp,
): SceneElement[] | null {
  const units = unitsOf(elements, ids);
  const patches = new Map<string, Custom>();
  const set = (targets: SceneElement[], patch: (e: SceneElement) => Custom) => {
    for (const e of targets) patches.set(e.id, { ...patches.get(e.id), ...patch(e) });
  };
  const main = units.flatMap(mainOf);
  const painted = paintedOf(units);
  const texts = painted.filter(isText);
  const arrows = main.filter((e) => e.type === 'arrow');
  const { fill, stroke, textColor, opacity, radius, curved, fontFamily } = style;
  const { startArrowhead, endArrowhead, corners, gradient, shadow } = style;
  if (fill !== undefined)
    set(
      main.filter((e) => e.type !== 'arrow'),
      () => ({ backgroundColor: fill }),
    );
  if (stroke !== undefined) set(main, () => ({ strokeColor: stroke }));
  if (textColor !== undefined) set(texts, () => ({ strokeColor: textColor }));
  for (const key of ['strokeWidth', 'strokeStyle', 'fillStyle', 'roughness'] as const) {
    if (style[key] !== undefined) set(main, () => ({ [key]: style[key] }));
  }
  if (opacity !== undefined)
    set(painted, (e) => {
      const mark = hiddenMark(e);
      return mark ? withCustom(e, 'lbHidden', { ...mark, opacity }) : { opacity };
    });
  if (radius !== undefined)
    set(main.filter(hasRadius), () => ({
      roundness: radius > 0 ? { type: 3, value: radius } : null,
    }));
  const effects = (e: SceneElement): Effects => {
    const next: Effects = { ...effectsOf(e) };
    if (e.type === 'frame') {
      if (fill !== undefined) next.fill = parseColor(fill) ?? undefined;
    } else if (shadow !== undefined) next.shadow = shadow ?? undefined;
    if (gradient !== undefined) next.gradient = gradient ?? undefined;
    if (fill === 'transparent') next.gradient = undefined;
    if (e.type === 'rectangle' && (corners ?? radius) !== undefined) {
      const share = Math.min(num(e.width), num(e.height)) / 4;
      const each = radius ?? 0;
      // Sampai seperempat sisi, Excalidraw bisa menggambarnya sendiri.
      next.corners = corners ?? (each > share ? [each, each, each, each] : undefined);
    }
    return next;
  };
  if ([fill, stroke, radius, corners, gradient, shadow].some((value) => value !== undefined))
    set([...main.filter(isShape), ...framesOf(units)], (e) =>
      withEffects({ ...e, ...patches.get(e.id) }, effects(e)),
    );
  if (curved !== undefined)
    set(
      main.filter((e) => isLinear(e) && e.elbowed !== true),
      () => ({ roundness: curved ? { type: 2 } : null }),
    );
  if (startArrowhead !== undefined)
    set(arrows, () => ({
      startArrowhead: startArrowhead === NO_ARROWHEAD ? null : startArrowhead,
    }));
  if (endArrowhead !== undefined)
    set(arrows, () => ({ endArrowhead: endArrowhead === NO_ARROWHEAD ? null : endArrowhead }));
  for (const key of ['fontSize', 'textAlign'] as const) {
    if (style[key] !== undefined) set(texts, () => ({ [key]: style[key] }));
  }
  // Tinggi baris bergantung hurufnya; dihitung lagi saat teksnya diukur ulang.
  if (fontFamily !== undefined)
    set(
      texts.filter((e) => e.fontFamily !== fontFamily),
      () => ({ fontFamily, lineHeight: undefined }),
    );
  return finish(elements, apply(elements, patches, stamp), stamp);
}

/** Id teks yang barisnya bisa berubah; hanya aplikasi yang bisa mengukur huruf. */
export function textsToMeasure(before: Elements, after: Elements): string[] {
  const old = new Map(before.map((e) => [e.id, e]));
  const byId = new Map(after.map((e) => [e.id, e]));
  return after.flatMap((e) => {
    if (!isText(e) || e.isDeleted) return [];
    const was = old.get(e.id);
    const container = boundShape(e, byId);
    const wrapped = container && num(old.get(container.id)?.width) !== num(container.width);
    const changed =
      was !== undefined &&
      (was.fontSize !== e.fontSize ||
        was.fontFamily !== e.fontFamily ||
        (e.autoResize === false && was.width !== e.width));
    return wrapped || changed ? [e.id] : [];
  });
}

export interface TextMeasure {
  text: string;
  width: number;
  height: number;
  lineHeight: number;
}

/** Pasang ukuran teks yang baru; wadah yang kependekan ditinggikan. */
export function fitTexts(
  elements: Elements,
  measured: ReadonlyMap<string, TextMeasure>,
  stamp: EditStamp,
): SceneElement[] {
  const byId = new Map(elements.map((e) => [e.id, e]));
  const patches = new Map<string, Custom>();
  for (const [id, size] of measured) {
    const e = byId.get(id);
    if (!e) continue;
    const container = boundShape(e, byId);
    if (container) {
      const share =
        container.type === 'diamond' ? 2 : container.type === 'ellipse' ? Math.SQRT2 : 1;
      const needed = (size.height + TEXT_PADDING * 2) * share;
      if (num(container.height) < needed) patches.set(container.id, { height: Math.ceil(needed) });
      patches.set(id, { ...size });
      continue;
    }
    const share = e.textAlign === 'center' ? 0.5 : e.textAlign === 'right' ? 1 : 0;
    patches.set(id, { ...size, x: round(num(e.x) + (num(e.width) - size.width) * share) });
  }
  const next = apply(elements, patches, stamp);
  if (!next) return [...elements];
  const now = new Map(next.map((e) => [e.id, e]));
  return next.map((e) => {
    const container = measured.has(e.id) ? boundShape(e, now) : null;
    return container ? { ...e, ...boundTextPlace(container, e) } : e;
  });
}

/** `#rrggbb` huruf kecil dari yang diketik; `null` = bukan kode warna. */
export function parseColor(input: string): string | null {
  const hex = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`;
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${hex.replace(/./g, '$&$&')}`;
  return null;
}

/** Warna awal papan yang belum punya warna proyek. */
export const DEFAULT_PROJECT_COLORS = ['#1e1e1e', '#ffffff', '#e3f0fa', '#2a6aa3', '#e9ecef'];

/** Simpan warna ke palet papan, atau lepas bila sudah ada. */
export function toggleProjectColor(colors: readonly string[], color: string): string[] {
  const wanted = color.toLowerCase();
  if (colors.includes(wanted)) return colors.filter((c) => c !== wanted);
  return colors.length >= PROJECT_COLORS_MAX ? [...colors] : [...colors, wanted];
}
