import type { SceneElement } from './blb';
import { isEffect } from './effects';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Jarak antarisi yang disisipkan berurutan. */
export const GAP = 16;

/** Titik garis relatif terhadap titik pertamanya, jadi bisa berada di atas atau di kiri `x`/`y`. */
function pointsOffset(points: unknown): { x: number; y: number } {
  const pairs = Array.isArray(points)
    ? points.filter(
        (p): p is [number, number] =>
          Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number',
      )
    : [];
  return {
    x: Math.min(0, ...pairs.map((p) => p[0])),
    y: Math.min(0, ...pairs.map((p) => p[1])),
  };
}

export function boxOf(element: SceneElement): Box | null {
  const { x, y, width, height } = element;
  const offset = pointsOffset(element.points);
  return typeof x === 'number' &&
    typeof y === 'number' &&
    typeof width === 'number' &&
    typeof height === 'number'
    ? { x: x + offset.x, y: y + offset.y, width, height }
    : null;
}

export const boxesOf = (elements: readonly SceneElement[]): Box[] =>
  elements.flatMap((e) => (e.isDeleted || isEffect(e) ? [] : (boxOf(e) ?? [])));

/** Turunkan kotak sampai tidak menimpa isi lain; null bila tempatnya sudah melewati `bottom`. */
export function firstFreeY(
  box: Box,
  others: readonly Box[],
  bottom: number,
  gap = GAP,
): number | null {
  let y = box.y;
  // Dari atas ke bawah, jadi satu putaran cukup.
  for (const other of [...others].sort((a, b) => a.y - b.y)) {
    const apart =
      other.x >= box.x + box.width ||
      other.x + other.width <= box.x ||
      other.y >= y + box.height ||
      other.y + other.height <= y;
    if (!apart) y = other.y + other.height + gap;
  }
  return y + box.height <= bottom ? y : null;
}

/** Jarak isi dari tepi bingkai. */
export const MARGIN = 24;

export interface PlaceTarget {
  frame: SceneElement | null;
  view: Box;
  at?: { x: number; y: number };
}

/** Berurutan ke bawah, menempel di tepi bingkai, atau di tengahnya. */
export type Spot = 'flow' | 'top' | 'bottom' | 'center';

/** Tempat benda baru: di titik lepasnya, di bawah isi bingkai yang ada, atau di tengah layar. */
export function spotFor(
  { width, height }: { width: number; height: number },
  spot: Spot,
  elements: readonly SceneElement[],
  { frame, view, at }: PlaceTarget,
): { x: number; y: number } {
  const area = frame ? boxOf(frame) : null;
  const within = area ?? view;
  let x = within.x + within.width / 2 - width / 2;
  let y = within.y + within.height / 2 - height / 2;
  if (at) {
    x = at.x - width / 2;
    y = at.y - height / 2;
  } else if (area && spot === 'bottom') {
    x = area.x;
    y = area.y + area.height - height;
  } else if (area && spot !== 'center') {
    const inset = spot === 'top' ? 0 : MARGIN;
    // Yang lebih lebar dari isi layar diletakkan di tengah, bukan keluar di sisi kanan.
    x = width > area.width - inset * 2 ? area.x + (area.width - width) / 2 : area.x + inset;
    const bottom = area.y + area.height;
    // Jaraknya ikut dihitung sebagai isi, supaya tidak ada yang menempel di garis menu atas.
    const others = boxesOf(elements.filter((e) => e.frameId === frame?.id)).map((b) => ({
      ...b,
      height: b.height + GAP,
    }));
    y =
      firstFreeY({ x, y: area.y + inset, width, height }, others, bottom, 0) ??
      Math.max(area.y, bottom - inset - height);
  } else if (!area) {
    y = firstFreeY({ x, y, width, height }, boxesOf(elements), within.y + within.height) ?? y;
  }
  return { x: Math.round(x), y: Math.round(y) };
}

const FRAME_GAP = 80;

/** Bingkai baru di kanan isi yang ada, supaya layar-layar rancangan berjajar. */
export function spotBeside(
  { width, height }: { width: number; height: number },
  elements: readonly SceneElement[],
  view: Box,
): { x: number; y: number } {
  const boxes = boxesOf(elements);
  const frames = boxesOf(elements.filter((e) => e.type === 'frame'));
  const spot =
    boxes.length > 0
      ? {
          x: Math.max(...boxes.map((b) => b.x + b.width)) + FRAME_GAP,
          y: Math.min(...(frames.length > 0 ? frames : boxes).map((b) => b.y)),
        }
      : { x: view.x + view.width / 2 - width / 2, y: view.y + view.height / 2 - height / 2 };
  return { x: Math.round(spot.x), y: Math.round(spot.y) };
}
