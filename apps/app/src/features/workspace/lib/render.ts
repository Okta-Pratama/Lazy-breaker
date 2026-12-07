import { THUMBNAIL_MAX_SIDE, type Scene } from '@lazy-breaker/core';
import './excalidraw-assets';

interface ExportOptions {
  elements: readonly unknown[];
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
  exportPadding: number;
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
