import type { RouteObject } from 'react-router';

export { WakeSync } from './components/WakeSync';

export const wakeupRoutes: RouteObject[] = [
  { path: 'wakeup', lazy: () => import('./routes/WakeUpPage') },
  { path: 'wakeup/new', lazy: () => import('./routes/AlarmEditPage') },
  { path: 'wakeup/setup', lazy: () => import('./routes/WakeSetupPage') },
  { path: 'wakeup/morning', lazy: () => import('./routes/MorningPage') },
  { path: 'wakeup/:id', lazy: () => import('./routes/AlarmEditPage') },
];
