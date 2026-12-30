import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';

export { StartFocusButton } from './components/StartFocusButton';
export { TimerHost } from './components/TimerHost';
export { TodayProgress } from './components/TodayProgress';
export { TodayTasks } from './components/TodayTasks';

/** Dimuat saat halamannya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const TargetSettings = lazy(async () => ({
  default: (await import('./components/TargetSettings')).TargetSettings,
}));

// Dipakai Lazy Guard (04 §2.7): sesi diakhiri saat aplikasi terbatas dibuka di tengah sesi.
export { finishSession } from './lib/timer-actions';
export { useTimerStore } from './lib/timer-store';
export { useNow } from './lib/use-now';
export {
  FOCUS_VIEWS,
  focusViewOf,
  focusViewPath,
  TEAM_VIEWS,
  teamViewOf,
  teamViewPath,
} from './lib/views';

const isOldTeamAddress = ({ searchParams }: URL) =>
  searchParams.get('view') === 'team' || searchParams.has('spaces');

export const productivityRoutes: RouteObject[] = [
  {
    path: 'focus',
    // Alamat lama tab Tim dan pemilih ruang (About #166): timnya kini punya halaman sendiri.
    loader: ({ request }) => (isOldTeamAddress(new URL(request.url)) ? redirect('/spaces') : null),
    // Berpindah tab atau tanggal hanya mengganti parameternya; tidak perlu lewat loader lagi.
    shouldRevalidate: ({ nextUrl }) => isOldTeamAddress(nextUrl),
    lazy: () => import('./routes/FocusPage'),
  },
  // Isinya papan, rapat, dan buku, jadi halamannya disusun di sini, bukan di fitur `spaces`.
  { path: 'spaces/:spaceId', lazy: () => import('./routes/TeamPage') },
  { path: 'focus/log', lazy: () => import('./routes/LogPage') },
  { path: 'focus/boards/:id', lazy: () => import('./routes/BoardPage') },
  { path: 'focus/stats', lazy: () => import('./routes/StatsPage') },
  { path: 'settings/productivity', lazy: () => import('./routes/ProductivitySettingsPage') },
];
