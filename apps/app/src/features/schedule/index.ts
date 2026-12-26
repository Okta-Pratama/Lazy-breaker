import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';
import { useActiveSpaceStore } from '@/features/spaces';
import { readCalendar, writeCalendar } from './lib/calendar-address';

export { ReminderSync } from './components/ReminderSync';
export { Note } from './components/Note';
export { TodayNext } from './components/TodayNext';
export { TodayNotes } from './components/TodayNotes';
export { TodayNow } from './components/TodayNow';
export { describeReplies, useMeetingReplies } from './lib/meetings';
export { useReminderStatus } from './lib/use-reminders';
export { useTodaySchedule } from './lib/use-today';

/** Dimuat saat tabnya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const SchedulePanel = lazy(async () => ({
  default: (await import('./components/SchedulePanel')).SchedulePanel,
}));

// Isi halaman pengaturan. Dimuat saat dibuka, seperti di atas.
export const PrayerSettings = lazy(async () => ({
  default: (await import('./components/PrayerSettings')).PrayerSettings,
}));
export const SleepSettings = lazy(async () => ({
  default: (await import('./components/SleepSettings')).SleepSettings,
}));
export const ReminderStatus = lazy(async () => ({
  default: (await import('./components/ReminderSettings')).ReminderStatus,
}));
export const ReminderTimes = lazy(async () => ({
  default: (await import('./components/ReminderSettings')).ReminderTimes,
}));

const subpages = () => import('./routes/ScheduleSubpages');

export const scheduleRoutes: RouteObject[] = [
  {
    // Kini tab pertama di Produktif (About #172). Alamat ini berarti jadwal milikku, jadi ruang tim
    // yang sedang dipilih dilepas dulu.
    path: 'schedule',
    loader: ({ request }) => {
      useActiveSpaceStore.getState().setActiveSpace(null);
      const params = new URL(request.url).searchParams;
      // Nama lamanya, masih ada di tautan yang tersimpan.
      const view = params.get('view');
      if (view) params.set('show', view);
      const query = writeCalendar(new URLSearchParams(), readCalendar(params)).toString();
      return redirect(query ? `/focus?${query}` : '/focus');
    },
  },
  {
    path: 'schedule/meeting/new',
    lazy: () => import('./routes/MeetingPages').then((m) => ({ Component: m.NewMeetingPage })),
  },
  {
    path: 'schedule/meeting/:id',
    lazy: () => import('./routes/MeetingPages').then((m) => ({ Component: m.MeetingPage })),
  },
  { path: 'schedule/new', lazy: () => subpages().then((m) => ({ Component: m.NewSchedulePage })) },
  {
    path: 'schedule/routine/:anchorId',
    lazy: () => subpages().then((m) => ({ Component: m.RoutinePage })),
  },
  {
    path: 'schedule/:id',
    lazy: () => subpages().then((m) => ({ Component: m.ScheduleDetailPage })),
  },
  // Kini satu halaman dengan pengaturan timer (About #234).
  { path: 'settings/schedule', loader: () => redirect('/settings/productivity') },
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
