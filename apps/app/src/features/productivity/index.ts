import { lazy } from 'react';
import type { RouteObject } from 'react-router';

export { AssignedCards } from './components/AssignedCards';
export { DueCards } from './components/DueCards';
export { StartFocusButton } from './components/StartFocusButton';
export { TimerHost } from './components/TimerHost';
export { TodayProgress } from './components/TodayProgress';

/** Dimuat saat halamannya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const TargetSettings = lazy(async () => ({
  default: (await import('./components/TargetSettings')).TargetSettings,
}));

// Dipakai Lazy Guard (04 §2.7): sesi diakhiri saat aplikasi terbatas dibuka di tengah sesi.
export { finishSession } from './lib/timer-actions';
export { useTimerStore } from './lib/timer-store';
export { useNow } from './lib/use-now';

export const productivityRoutes: RouteObject[] = [
  { path: 'focus', lazy: () => import('./routes/FocusPage') },
  { path: 'focus/boards/:id', lazy: () => import('./routes/BoardPage') },
  { path: 'focus/stats', lazy: () => import('./routes/StatsPage') },
  { path: 'settings/productivity', lazy: () => import('./routes/ProductivitySettingsPage') },
];
