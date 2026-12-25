import {
  effectFiles,
  FRAME_IMAGE_MAX_SIDE,
  frameScene,
  inspectFrame,
  syncEffects,
  THUMBNAIL_MAX_SIDE,
  WHOLE_BOARD,
  type SavedDesign,
  type Scene,
} from '@lazy-breaker/core';
import './excalidraw-assets';

interface ExportOptions {
  elements: readonly unknown[];
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
  exportPadding: number;
  /** Hanya daerah bingkai ini yang digambar, tanpa garis dan namanya. */
  exportingFrame?: unknown;
}

/**
 * Bagian API ekspor Excalidraw yang dipakai. Ditulis sendiri karena ESLint tidak bisa membaca
 * tipe Excalidraw (tsc bisa), dan scene core sudah berbentuk data Excalidraw.
 */
interface ExcalidrawExport {
  exportToBlob: (
    options: ExportOptions & { mimeType: string; maxWidthOrHeight?: number },
  ) => Promise<Blob>;
  exportToSvg: (options: ExportOptions) => Promise<SVGSVGElement>;
}

/**
 * Excalidraw dimuat dinamis: di editor sudah termuat (langsung selesai), di halaman daftar
 * hanya dimuat bila ada draf yang perlu dikirim beserta thumbnail-nya.
 */
const loadExcalidraw = async () =>
  (await import('@excalidraw/excalidraw')) as unknown as ExcalidrawExport;

const options = (scene: Scene, padding: number): ExportOptions => ({
  elements: scene.elements,
  appState: {
    viewBackgroundColor: scene.appState.viewBackgroundColor ?? '#ffffff',
    exportBackground: true,
  },
  files: scene.files,
  exportPadding: padding,
});

export async function renderPng(scene: Scene, maxWidthOrHeight?: number): Promise<Blob> {
  const { exportToBlob } = await loadExcalidraw();
  return exportToBlob({
    ...options(scene, maxWidthOrHeight ? 16 : 24),
    mimeType: 'image/png',
    ...(maxWidthOrHeight ? { maxWidthOrHeight } : {}),
  });
}

/** Satu bingkai (atau seluruh papan) sebagai gambar sampul kartu, terang atau gelap. */
export async function renderFrame(
  scene: Scene,
  elementId: string,
  theme: 'light' | 'dark',
  maxSide = FRAME_IMAGE_MAX_SIDE,
): Promise<Blob> {
  const { exportToBlob } = await loadExcalidraw();
  const part = frameScene(scene, elementId);
  const whole = elementId === WHOLE_BOARD;
  const base = options(part, whole ? 24 : 0);
  const info = inspectFrame(scene, elementId);
  const longest = Math.max(info?.width ?? 0, info?.height ?? 0, 1);
  return exportToBlob({
    ...base,
    appState: {
      ...base.appState,
      exportWithDarkMode: theme === 'dark',
      // Bingkai kecil digambar dua kali lipat supaya tetap tajam di layar HP.
      exportScale: Math.min(2, maxSide / longest),
    },
    ...(whole ? {} : { exportingFrame: part.elements.find((e) => e.id === elementId) }),
    mimeType: 'image/png',
    maxWidthOrHeight: maxSide,
  });
}

export async function renderSvg(scene: Scene): Promise<string> {
  const { exportToSvg } = await loadExcalidraw();
  return (await exportToSvg(options(scene, 24))).outerHTML;
}

/** PNG kecil isi papan untuk daftar whiteboard (06 §5); papan kosong tanpa thumbnail. */
export async function renderThumbnail(value: unknown): Promise<Blob | null> {
  const scene = value as Scene;
  if (scene.elements.length === 0) return null;
  return renderPng(scene, THUMBNAIL_MAX_SIDE);
}

const PREVIEW_MAX_SIDE = 320;

/** Gambar kecil Komponen saya; gambar gradasi dan bayangannya dibuat di sini, tidak ikut disimpan. */
export async function renderPreview(saved: SavedDesign, theme: 'light' | 'dark'): Promise<Blob> {
  const { exportToBlob } = await loadExcalidraw();
  const stamp = { nonce: 1, now: 0 };
  const synced = syncEffects(saved.elements, stamp, { ready: () => true, moving: false });
  return exportToBlob({
    elements: synced.elements ?? saved.elements,
    appState: { exportBackground: false, exportWithDarkMode: theme === 'dark' },
    files: { ...saved.files, ...effectFiles(saved.elements) },
    exportPadding: 8,
    mimeType: 'image/png',
    maxWidthOrHeight: PREVIEW_MAX_SIDE,
  });
}
