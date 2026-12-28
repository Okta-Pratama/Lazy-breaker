import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

export { FrameCover } from './components/FrameCover';
export type { FramePick } from './components/FramePicker';
export {
  useRefreshFrames,
  useWhiteboards,
  useWhiteboardSaver,
  type WhiteboardRow,
} from './lib/hooks';

export { frameLink, useLinkedFrame } from './lib/linked-frame';

/** Dimuat saat dibuka: menggambar pratinjau butuh bundel Excalidraw. */
export const FramePicker = lazy(async () => ({
  default: (await import('./components/FramePicker')).FramePicker,
}));

export type { FormulaSheetMode } from './components/FormulaSheet';
/** Lembar Rumus, dipakai juga di buku sendiri. */
export const FormulaSheet = lazy(async () => ({
  default: (await import('./components/FormulaSheet')).FormulaSheet,
}));

/** Mesin rumus besar, jadi baru dimuat saat ada rumus yang tampil. */
export async function loadFormulaEngine() {
  const engine = await import('./lib/formula-engine');
  await engine.loadMathJax();
  return engine;
}

/** Dimuat saat tabnya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const WhiteboardTile = lazy(async () => ({
  default: (await import('./components/WhiteboardTile')).WhiteboardTile,
}));
export const NewWhiteboard = lazy(async () => ({
  default: (await import('./components/NewWhiteboard')).NewWhiteboard,
}));

const fullscreen: RouteHandle = { fullscreen: true };

export const workspaceRoutes: RouteObject[] = [
  // Daftarnya kini di tab Buku, Produktif (About #166, #172); alamat lama tetap berlaku.
  { path: 'workspace', loader: () => redirect('/focus?view=books') },
  { path: 'workspace/:id', handle: fullscreen, lazy: () => import('./routes/EditorPage') },
];
