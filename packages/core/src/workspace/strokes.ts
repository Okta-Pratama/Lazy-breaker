import type { ArrowSkeleton } from './skeleton';

/** Satu garis tanpa putus. Ikon digambar di kisi 24 × 24, seperti Lucide. */
export type Stroke = [number, number][];
export const ICON_GRID = 24;

/** Jarak titik ke garis a–b; bila a dan b berimpit, jarak ke titik itu. */
function offLine(p: [number, number], a: [number, number], b: [number, number]): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dy);
  if (length < 1e-9) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  return Math.abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / length;
}

/** Buang titik yang tidak mengubah bentuk lebih dari `tolerance` (Douglas–Peucker). */
export function simplifyStroke(points: Stroke, tolerance: number): Stroke {
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last || points.length < 3) return points;
  let far = 0;
  let at = 0;
  points.forEach((p, i) => {
    const distance = offLine(p, first, last);
    if (distance > far) [far, at] = [distance, i];
  });
  if (far <= tolerance) return [first, last];
  return [
    ...simplifyStroke(points.slice(0, at + 1), tolerance).slice(0, -1),
    ...simplifyStroke(points.slice(at), tolerance),
  ];
}

const round = (value: number) => Math.round(value * 100) / 100 + 0;
const span = (values: number[]) => round(Math.max(...values) - Math.min(...values));

/** Ikon sebagai garis Excalidraw biasa, jadi warna, tebal, dan ukurannya bisa diubah. */
export function strokeLines(
  strokes: readonly Stroke[],
  { x, y, size, color }: { x: number; y: number; size: number; color: string },
  newId: () => string,
): ArrowSkeleton[] {
  const scale = size / ICON_GRID;
  return strokes.flatMap((stroke) => {
    const [first] = stroke;
    if (!first || stroke.length < 2) return [];
    const points = stroke.map(([px, py]): [number, number] => [
      round((px - first[0]) * scale),
      round((py - first[1]) * scale),
    ]);
    return [
      {
        id: newId(),
        type: 'line' as const,
        x: round(x + first[0] * scale),
        y: round(y + first[1] * scale),
        width: span(points.map((p) => p[0])),
        height: span(points.map((p) => p[1])),
        points,
        strokeColor: color,
        strokeWidth: 2,
        roughness: 0 as const,
      },
    ];
  });
}
