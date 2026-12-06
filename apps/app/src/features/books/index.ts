import type { RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

const fullscreen: RouteHandle = { fullscreen: true };

export const booksRoutes: RouteObject[] = [
  { path: 'books', lazy: () => import('./routes/LibraryPage') },
  { path: 'books/catalog', lazy: () => import('./routes/CatalogAdminPage') },
  { path: 'books/:id', lazy: () => import('./routes/BookDetailPage') },
  { path: 'books/:id/read', handle: fullscreen, lazy: () => import('./routes/ReaderPage') },
];
