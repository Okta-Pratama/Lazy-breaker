import type { RouteObject } from 'react-router';

export const settingsRoutes: RouteObject[] = [
  { path: 'settings/sync', lazy: () => import('./routes/SyncSettingsPage') },
  { path: 'settings/*', lazy: () => import('./routes/SettingsPage') },
];
