import type { RouteObject } from 'react-router';

export { BlockRoot } from './components/BlockRoot';
export { GuardSync } from './components/GuardSync';
export { TodayLeisure } from './components/TodayLeisure';

export const guardRoutes: RouteObject[] = [
  { path: 'guard', lazy: () => import('./routes/GuardPage') },
  { path: 'guard/apps', lazy: () => import('./routes/GuardAppsPage') },
  { path: 'guard/setup', lazy: () => import('./routes/GuardSetupPage') },
  { path: 'guard/stats', lazy: () => import('./routes/GuardStatsPage') },
  { path: 'settings/guard', lazy: () => import('./routes/GuardSettingsPage') },
];
export { useGuardNote } from './lib/use-settings-note';
