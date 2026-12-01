import type { RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/app-shell';

const fullscreen: RouteHandle = { fullscreen: true };

export const booksRoutes: RouteObject[] = [
  { path: 'books', lazy: () => import('./routes/library-page') },
  { path: 'books/:id/read', handle: fullscreen, lazy: () => import('./routes/reader-page') },
];
