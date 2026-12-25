import { lazy } from 'react';
import type { RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

export { NotebookGrid } from './components/NotebookGrid';
export { OpenNotesButton } from './components/OpenNotesButton';
export { RecentNotebook } from './components/RecentNotebook';
export { useNotebooks, type NotebookItem } from './lib/hooks';
export { NotebookImageSync } from './lib/images';

/** Dimuat saat tabnya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const NotebooksPanel = lazy(async () => ({
  default: (await import('./components/NotebooksPanel')).NotebooksPanel,
}));

/** Di HP selayar penuh; di laptop sidebar tetap ada. */
const handle: RouteHandle = { fullscreen: 'phone' };

export const notebooksRoutes: RouteObject[] = [
  // Editornya besar, jadi baru dimuat saat sebuah buku dibuka.
  { path: 'notebooks/:id', handle, lazy: () => import('./routes/NotebookPage') },
];
