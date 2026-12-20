import type { RouteObject } from 'react-router';

export { WakeSync } from './components/WakeSync';

export const wakeupRoutes: RouteObject[] = [
  { path: 'wakeup', lazy: () => import('./routes/WakeUpPage') },
  { path: 'wakeup/morning', lazy: () => import('./routes/MorningPage') },
];
