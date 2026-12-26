import { redirect, type RouteObject } from 'react-router';

export { AlarmOverview } from './components/AlarmOverview';
export { AlarmSettings } from './components/AlarmSettings';
export { TodayAlarm } from './components/TodayAlarm';
export { TodayMuted } from './components/TodayMuted';
export { WakeSync } from './components/WakeSync';

export const wakeupRoutes: RouteObject[] = [
  // Daftar alarm kini di Alarm & Kunci (About #167); alamat lama tetap jalan.
  { path: 'wakeup', loader: () => redirect('/guard') },
  { path: 'wakeup/new', lazy: () => import('./routes/AlarmEditPage') },
  { path: 'wakeup/setup', lazy: () => import('./routes/WakeSetupPage') },
  { path: 'wakeup/morning', lazy: () => import('./routes/MorningPage') },
  { path: 'wakeup/:id', lazy: () => import('./routes/AlarmEditPage') },
];
