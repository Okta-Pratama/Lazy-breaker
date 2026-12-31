import { redirect, type RouteObject } from 'react-router';

export { AddTaskButton } from './components/AddTaskButton';
export { TaskReminderActions } from './components/TaskReminderActions';
export { TimerHost } from './components/TimerHost';
export { TodayProgress } from './components/TodayProgress';
export { TodayTasks } from './components/TodayTasks';
export { TrackTime } from './components/TrackTime';
export { isTracked, useTrackSchedule } from './lib/use-track-schedule';

// Dipakai Lazy Guard (04 §2.7): sesi diakhiri saat aplikasi terbatas dibuka di tengah sesi.
export { finishSession } from './lib/timer-actions';
export { useTimerStore } from './lib/timer-store';
export { useNow } from './lib/use-now';
// Asisten: tugas dari percakapan masuk ke papan yang sama.
export { usePersonalTasks, type PersonalTasks } from './lib/use-personal-tasks';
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
  { path: 'settings/focus', lazy: () => import('./routes/FocusSettingsPage') },
  // Alamat lama (About #260).
  { path: 'settings/productivity', loader: () => redirect('/settings/focus') },
];
export { useFocusNote } from './lib/use-settings-note';
