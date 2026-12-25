import type { RouteObject } from 'react-router';

export const profileRoutes: RouteObject[] = [
  { path: 'profile', lazy: () => import('./routes/ProfilePage') },
];
