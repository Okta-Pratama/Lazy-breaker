import type { RouteObject } from 'react-router';

export const coachRoutes: RouteObject[] = [
  { path: 'coach', lazy: () => import('./routes/CoachPage') },
  { path: 'settings/coach', lazy: () => import('./routes/CoachSettingsPage') },
];

export { CoachSummary } from './components/CoachSummary';
export { CoachNotifier } from './components/CoachNotifier';
