import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { useSyncExternalStore, type RefObject } from 'react';

export interface Point {
  x: number;
  y: number;
}
export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

/** Geser dan perbesaran kanvas; gambar di atasnya harus ikut di saat yang sama, bukan menyusul. */
export function useCamera(api: RefObject<ExcalidrawImperativeAPI | null>): Camera {
  const key = useSyncExternalStore(
    (notify) => api.current?.onScrollChange(notify) ?? (() => undefined),
    () => {
      const state = api.current?.getAppState();
      return state ? [state.scrollX, state.scrollY, state.zoom.value].join(' ') : '0 0 1';
    },
  );
  const [x = 0, y = 0, zoom = 1] = key.split(' ').map(Number);
  return { x, y, zoom };
}

export const toScreen = (p: Point, camera: Camera): Point => ({
  x: (p.x + camera.x) * camera.zoom,
  y: (p.y + camera.y) * camera.zoom,
});
export const toBoard = (p: Point, camera: Camera): Point => ({
  x: p.x / camera.zoom - camera.x,
  y: p.y / camera.zoom - camera.y,
});
