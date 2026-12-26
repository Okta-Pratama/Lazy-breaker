import { redirect, type RouteObject } from 'react-router';

export const settingsRoutes: RouteObject[] = [
  { path: 'settings/sync', lazy: () => import('./routes/SyncSettingsPage') },
  { path: 'settings/reminders', lazy: () => import('./routes/RemindersPage') },
  { path: 'settings/permissions', lazy: () => import('./routes/PermissionsPage') },
  { path: 'settings/help', lazy: () => import('./routes/HelpPage') },
  // Isinya kini langsung di halaman Pengaturan (About #238).
  { path: 'settings/account', loader: () => redirect('/settings') },
  { path: 'settings/appearance', loader: () => redirect('/settings') },
  { path: 'settings/*', lazy: () => import('./routes/SettingsPage') },
];
