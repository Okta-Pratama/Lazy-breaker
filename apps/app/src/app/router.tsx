import { createBrowserRouter, type RouteObject } from 'react-router';
import { booksRoutes } from '@/features/books';
import { coachRoutes } from '@/features/coach';
import { guardRoutes } from '@/features/guard';
import { onboardingRoutes } from '@/features/onboarding';
import { productivityRoutes } from '@/features/productivity';
import { scheduleRoutes } from '@/features/schedule';
import { settingsRoutes } from '@/features/settings';
import { todayRoutes } from '@/features/today';
import { wakeupRoutes } from '@/features/wakeup';
import { workspaceRoutes } from '@/features/workspace';
import { RouteErrorFallback } from './RouteErrorFallback';
import { AppShell } from './layout/AppShell';

/**
 * Setiap fitur dibungkus rute tanpa path yang punya errorElement sendiri:
 * jika satu fitur error, navigasi tetap tampil dan fitur lain tetap bisa dibuka.
 */
const featureRoutes: RouteObject[] = [
  todayRoutes,
  scheduleRoutes,
  productivityRoutes,
  workspaceRoutes,
  booksRoutes,
  guardRoutes,
  wakeupRoutes,
  coachRoutes,
  settingsRoutes,
  onboardingRoutes,
].map((children) => ({ errorElement: <RouteErrorFallback />, children }));

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorFallback />,
    children: [...featureRoutes, { path: '*', lazy: () => import('./routes/NotFoundPage') }],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
