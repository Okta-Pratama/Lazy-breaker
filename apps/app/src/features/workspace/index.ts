import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

export { useWhiteboardSaver } from './lib/hooks';

/** Dimuat saat tabnya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const WhiteboardsPanel = lazy(async () => ({
  default: (await import('./components/WhiteboardsPanel')).WhiteboardsPanel,
}));

const fullscreen: RouteHandle = { fullscreen: true };

export const workspaceRoutes: RouteObject[] = [
  // Daftarnya kini di tab Buku, Produktif (About #166, #172); alamat lama tetap berlaku.
  { path: 'workspace', loader: () => redirect('/focus?view=books') },
  { path: 'workspace/:id', handle: fullscreen, lazy: () => import('./routes/EditorPage') },
];
