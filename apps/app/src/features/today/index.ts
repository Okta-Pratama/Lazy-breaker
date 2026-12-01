import type { RouteObject } from 'react-router';

export const todayRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./routes/today-page') },
];
