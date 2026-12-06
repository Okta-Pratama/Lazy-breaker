import type { RouteObject } from 'react-router';

export { DueCards } from './components/DueCards';

export const productivityRoutes: RouteObject[] = [
  { path: 'focus', lazy: () => import('./routes/FocusPage') },
  { path: 'focus/boards/:id', lazy: () => import('./routes/BoardPage') },
  { path: 'focus/stats', lazy: () => import('./routes/StatsPage') },
];
