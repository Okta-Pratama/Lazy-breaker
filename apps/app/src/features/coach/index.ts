import type { RouteObject } from 'react-router';

export const coachRoutes: RouteObject[] = [
  { path: 'coach', lazy: () => import('./routes/coach-page') },
];
