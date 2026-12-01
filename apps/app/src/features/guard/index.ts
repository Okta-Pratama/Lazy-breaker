import type { RouteObject } from 'react-router';

export const guardRoutes: RouteObject[] = [
  { path: 'guard', lazy: () => import('./routes/guard-page') },
  { path: 'guard/apps', lazy: () => import('./routes/guard-apps-page') },
];
