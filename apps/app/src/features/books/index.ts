import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

export { TodayReading } from './components/TodayReading';

/** Dimuat saat tabnya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const ReadingPanel = lazy(async () => ({
  default: (await import('./components/ReadingPanel')).ReadingPanel,
}));

const fullscreen: RouteHandle = { fullscreen: true };

export const booksRoutes: RouteObject[] = [
  {
    // Kini bagian Bacaan di tab Buku, Produktif (About #172); alamat lama tetap berlaku.
    path: 'books',
    loader: ({ request }) => {
      const view = new URL(request.url).searchParams.get('view');
      return redirect(
        view === 'note' || view === 'highlight' || view === 'bookmark'
          ? `/books/notes?view=${view}`
          : '/focus?view=books',
      );
    },
  },
  { path: 'books/notes', lazy: () => import('./routes/BookNotesPage') },
  { path: 'books/:id', lazy: () => import('./routes/BookDetailPage') },
  { path: 'books/:id/read', handle: fullscreen, lazy: () => import('./routes/ReaderPage') },
];
