import type { RouteObject } from 'react-router';

const subpages = () => import('./routes/schedule-subpages');

export const scheduleRoutes: RouteObject[] = [
  { path: 'schedule', lazy: () => import('./routes/schedule-page') },
  { path: 'schedule/new', lazy: () => subpages().then((m) => ({ Component: m.NewSchedulePage })) },
  {
    path: 'schedule/routine/:anchorId',
    lazy: () => subpages().then((m) => ({ Component: m.RoutinePage })),
  },
  { path: 'schedule/:id', lazy: () => subpages().then((m) => ({ Component: m.ScheduleDetailPage })) },
];
