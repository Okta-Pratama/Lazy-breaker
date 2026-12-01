import type { RouteObject } from 'react-router';

export const productivityRoutes: RouteObject[] = [
  { path: 'focus', lazy: () => import('./routes/focus-page') },
  { path: 'focus/boards/:id', lazy: () => import('./routes/board-page') },
  { path: 'focus/stats', lazy: () => import('./routes/stats-page') },
];
