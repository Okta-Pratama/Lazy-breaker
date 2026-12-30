import { redirect, type RouteObject } from 'react-router';

export const settingsRoutes: RouteObject[] = [
  { path: 'settings/general', lazy: () => import('./routes/GeneralPage') },
  { path: 'settings/reminders', lazy: () => import('./routes/RemindersPage') },
  { path: 'settings/permissions', lazy: () => import('./routes/PermissionsPage') },
  { path: 'settings/account', lazy: () => import('./routes/AccountPage') },
  { path: 'settings/help', lazy: () => import('./routes/HelpPage') },
  // Alamat lama (About #260).
  { path: 'settings/sync', loader: () => redirect('/settings/account') },
  { path: 'settings/appearance', loader: () => redirect('/settings/general') },
  { path: 'settings/*', lazy: () => import('./routes/SettingsPage') },
];
