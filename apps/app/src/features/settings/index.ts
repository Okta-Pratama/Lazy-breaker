import type { RouteObject } from 'react-router';

export const settingsRoutes: RouteObject[] = [
  { path: 'settings/sync', lazy: () => import('./routes/SyncSettingsPage') },
  { path: 'settings/account', lazy: () => import('./routes/AccountPage') },
  { path: 'settings/reminders', lazy: () => import('./routes/RemindersPage') },
  { path: 'settings/permissions', lazy: () => import('./routes/PermissionsPage') },
  { path: 'settings/appearance', lazy: () => import('./routes/AppearancePage') },
  { path: 'settings/help', lazy: () => import('./routes/HelpPage') },
  { path: 'settings/*', lazy: () => import('./routes/SettingsPage') },
];
