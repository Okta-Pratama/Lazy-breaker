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
