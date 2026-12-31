import type { RouteObject } from 'react-router';

export const coachRoutes: RouteObject[] = [
  { path: 'coach', lazy: () => import('./routes/CoachPage') },
  { path: 'settings/coach', lazy: () => import('./routes/CoachSettingsPage') },
];

export { CoachRow } from './components/CoachRow';
export { useCoachSettings } from './lib/data';
export { CoachNotifier } from './components/CoachNotifier';
export { useCoachNote } from './lib/use-settings-note';
