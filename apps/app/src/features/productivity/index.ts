import type { RouteObject } from 'react-router';

export { AssignedCards } from './components/AssignedCards';
export { DueCards } from './components/DueCards';
export { TimerHost } from './components/TimerHost';
export { TodayProgress } from './components/TodayProgress';

export const productivityRoutes: RouteObject[] = [
  { path: 'focus', lazy: () => import('./routes/FocusPage') },
  { path: 'focus/boards/:id', lazy: () => import('./routes/BoardPage') },
  { path: 'focus/stats', lazy: () => import('./routes/StatsPage') },
  { path: 'settings/productivity', lazy: () => import('./routes/ProductivitySettingsPage') },
];
