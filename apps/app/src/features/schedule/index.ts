import type { RouteObject } from 'react-router';

export { ReminderSync } from './components/ReminderSync';
export { Note } from './components/Note';
export { TodayNext } from './components/TodayNext';
export { TodayNotes } from './components/TodayNotes';
export { TodayNow } from './components/TodayNow';
export { useTodaySchedule } from './lib/use-today';

const subpages = () => import('./routes/ScheduleSubpages');

export const scheduleRoutes: RouteObject[] = [
  { path: 'schedule', lazy: () => import('./routes/SchedulePage') },
  { path: 'schedule/new', lazy: () => subpages().then((m) => ({ Component: m.NewSchedulePage })) },
  {
    path: 'schedule/routine/:anchorId',
    lazy: () => subpages().then((m) => ({ Component: m.RoutinePage })),
  },
  {
    path: 'schedule/:id',
    lazy: () => subpages().then((m) => ({ Component: m.ScheduleDetailPage })),
  },
  { path: 'settings/schedule', lazy: () => import('./routes/ScheduleSettingsPage') },
];

// Dipakai skor harian di Produktif (05 §5): kejadian & check-in per hari.
export {
  checkinIndex,
  computeAll,
  useNow,
  useScheduleContext,
  useScheduleRows,
  type ScheduleContext,
} from './lib/hooks';
export { currentLocalDay, dayRange, formatClock, formatDay, formatWallClock } from './lib/time';
// Alarm & Kunci: memilih jadwal yang disenyapkan. Cari: keterangan di bawah judulnya.
export { describeWhen } from './lib/describe';
export { CATEGORIES } from './lib/draft';
// Onboarding: jam tidur langsung menjadi jadwal tidur.
export { sleepEventFields } from './lib/draft';
// AI Coach: saran "tambah jadwal" membuka form jadwal baru yang sudah terisi.
export { newScheduleLink } from './lib/prefill';
