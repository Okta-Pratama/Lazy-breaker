import { createBrowserRouter, type RouteObject } from 'react-router';
import { assistantRoutes } from '@/features/assistant';
import { usersRoutes } from '@/features/users';
import { authRoutes } from '@/features/auth';
import { booksRoutes } from '@/features/books';
import { coachRoutes } from '@/features/coach';
import { financeRoutes } from '@/features/finance';
import { guardRoutes } from '@/features/guard';
import { landingRoutes } from '@/features/landing';
import { notebooksRoutes } from '@/features/notebooks';
import { noticesRoutes } from '@/features/notices';
import { onboardingRoutes } from '@/features/onboarding';
import { productivityRoutes } from '@/features/productivity';
import { profileRoutes } from '@/features/profile';
import { scheduleRoutes } from '@/features/schedule';
import { searchRoutes } from '@/features/search';
import { settingsRoutes } from '@/features/settings';
import { inviteRoutes, spacesRoutes } from '@/features/spaces';
import { todayRoutes } from '@/features/today';
import { wakeupRoutes } from '@/features/wakeup';
import { workspaceRoutes } from '@/features/workspace';
import { AppShell } from './layout/AppShell';
import { RequireAuth } from './RequireAuth';
import { RouteErrorFallback } from './RouteErrorFallback';

/**
 * Setiap fitur dibungkus rute tanpa path yang punya errorElement sendiri:
 * jika satu fitur error, navigasi tetap tampil dan fitur lain tetap bisa dibuka.
 */
const withErrorBoundary = (groups: RouteObject[][]): RouteObject[] =>
  groups.map((children) => ({ errorElement: <RouteErrorFallback />, children }));

/** Fitur utama: hanya untuk pengguna yang sudah masuk dan selesai onboarding. */
const protectedRoutes = withErrorBoundary([
  todayRoutes,
  scheduleRoutes,
  productivityRoutes,
  workspaceRoutes,
  spacesRoutes,
  financeRoutes,
  assistantRoutes,
  usersRoutes,
  booksRoutes,
  notebooksRoutes,
  guardRoutes,
  wakeupRoutes,
  coachRoutes,
  searchRoutes,
  noticesRoutes,
  settingsRoutes,
  profileRoutes,
]);

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorFallback />,
    children: [
      { element: <RequireAuth />, children: protectedRoutes },
      ...withErrorBoundary([authRoutes, onboardingRoutes, inviteRoutes]),
      { path: '*', lazy: () => import('./routes/NotFoundPage') },
    ],
  },
  // Landing page web: di luar kerangka aplikasi (tanpa sidebar/bottom nav).
  ...landingRoutes.map((route) => ({ ...route, errorElement: <RouteErrorFallback /> })),
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
