import type { RouteObject } from 'react-router';

export const wakeupRoutes: RouteObject[] = [
  { path: 'wakeup', lazy: () => import('./routes/wakeup-page') },
  { path: 'wakeup/morning', lazy: () => import('./routes/morning-page') },
];
