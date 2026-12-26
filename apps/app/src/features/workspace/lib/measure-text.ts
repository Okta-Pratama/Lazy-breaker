import { restoreElements } from '@excalidraw/excalidraw';
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import {
  fitTexts,
  textsToMeasure,
  type EditStamp,
  type SceneElement,
  type TextMeasure,
} from '@lazy-breaker/core';

/** Baris teks dihitung lagi setelah huruf atau lebar wadahnya berubah (Excalidraw yang mengukur). */
export function refitTexts(
  before: readonly SceneElement[],
  after: SceneElement[],
  stamp: EditStamp,
): SceneElement[] {
  const ids = new Set(textsToMeasure(before, after));
  if (ids.size === 0) return after;
  const containers = new Set(after.flatMap((e) => (ids.has(e.id) ? [e.containerId] : [])));
  const subset = after
    .filter((e) => ids.has(e.id) || containers.has(e.id))
    .map((e) =>
      ids.has(e.id)
        ? {
            ...e,
            // `text` sudah dipotong per baris; yang asli dipakai supaya bisa melebar lagi.
            text: e.originalText ?? e.text,
            // Tanpa tinggi baris, Excalidraw menebaknya dari tinggi lama yang hurufnya lain.
            ...(e.lineHeight === undefined ? { height: 0 } : {}),
          }
        : e,
    );
  const restored = restoreElements(subset as unknown as ExcalidrawElement[], null, {
    refreshDimensions: true,
    repairBindings: true,
  });
  const measured = new Map<string, TextMeasure>();
  for (const e of restored) {
    if (e.type !== 'text' || !ids.has(e.id)) continue;
    const { text, width, height, lineHeight } = e;
    measured.set(e.id, { text, width, height, lineHeight });
  }
  return fitTexts(after, measured, stamp);
}
