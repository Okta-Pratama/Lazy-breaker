import type { RouteObject } from 'react-router';

export { GuardSync } from './components/GuardSync';

export const guardRoutes: RouteObject[] = [
  { path: 'guard', lazy: () => import('./routes/GuardPage') },
  { path: 'guard/apps', lazy: () => import('./routes/GuardAppsPage') },
];
