import { THUMBNAIL_MAX_SIDE, type Scene } from '@lazy-breaker/core';
import './excalidraw-assets';

/**
 * Bagian `exportToBlob` yang dipakai. Ditulis sendiri karena ESLint tidak bisa membaca tipe
 * Excalidraw lewat import dinamis (tsc bisa), dan scene core sudah berbentuk data Excalidraw.
 */
type ExportToBlob = (options: {
  elements: readonly unknown[];
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
  mimeType: string;
  maxWidthOrHeight: number;
  exportPadding: number;
}) => Promise<Blob>;

/**
 * PNG kecil isi papan untuk daftar whiteboard (06 §5). Excalidraw dimuat dinamis (chunk yang
 * sama dengan editor), jadi halaman daftar tidak ikut membawa Excalidraw kecuali ada draf
 * yang perlu dikirim.
 */
export async function renderThumbnail(value: unknown): Promise<Blob | null> {
  const scene = value as Scene;
  if (scene.elements.length === 0) return null;
  const { exportToBlob } = (await import('@excalidraw/excalidraw')) as unknown as {
    exportToBlob: ExportToBlob;
  };
  return exportToBlob({
    elements: scene.elements,
    appState: {
      viewBackgroundColor: scene.appState.viewBackgroundColor ?? '#ffffff',
      exportBackground: true,
    },
    files: scene.files,
    mimeType: 'image/png',
    maxWidthOrHeight: THUMBNAIL_MAX_SIDE,
    exportPadding: 16,
  });
}
