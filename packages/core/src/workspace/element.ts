import type { SceneElement } from './blb';

/** Alat bantu membaca dan mengubah elemen Excalidraw, dipakai bersama oleh Lapisan dan Gaya. */
export interface EditStamp {
  nonce: number;
  now: number;
}

export type Elements = readonly SceneElement[];
export type Custom = Record<string, unknown>;

export const num = (value: unknown, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;
export const str = (value: unknown) => (typeof value === 'string' ? value : '');
export const isRecord = (value: unknown): value is Custom =>
  typeof value === 'object' && value !== null;
export const customOf = (e: SceneElement): Custom => (isRecord(e.customData) ? e.customData : {});
export const groupsOf = (e: SceneElement): string[] =>
  Array.isArray(e.groupIds) ? e.groupIds.filter((g): g is string => typeof g === 'string') : [];

/** Titik garis relatif terhadap titik pertamanya, jadi bisa berada di atas atau di kiri `x`/`y`. */
export function pointsOffset(points: unknown): { x: number; y: number } {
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

export const withCustom = (e: SceneElement, key: string, value: unknown): Custom => {
  const custom = Object.fromEntries(Object.entries(customOf(e)).filter(([k]) => k !== key));
  if (value !== undefined) custom[key] = value;
  return { customData: Object.keys(custom).length > 0 ? custom : undefined };
};

/** Excalidraw menganggap elemen berubah hanya bila versinya naik. */
export const edited = (
  e: SceneElement,
  patch: Custom,
  { nonce, now }: EditStamp,
): SceneElement => ({
  ...e,
  ...patch,
  version: e.version + 1,
  versionNonce: nonce,
  updated: now,
});

export interface HiddenMark {
  by: string;
  opacity: number;
  locked: boolean;
}

export function hiddenMark(e: SceneElement): HiddenMark | null {
  const mark = customOf(e).lbHidden;
  if (!isRecord(mark)) return null;
  return { by: str(mark.by), opacity: num(mark.opacity, 100), locked: mark.locked === true };
}
