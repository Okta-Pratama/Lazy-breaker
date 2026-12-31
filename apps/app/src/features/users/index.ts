import type { RouteObject } from 'react-router';

export const usersRoutes: RouteObject[] = [
  { path: 'settings/users', lazy: () => import('./routes/UsersPage') },
  { path: 'settings/users/:id', lazy: () => import('./routes/UserPage') },
];
