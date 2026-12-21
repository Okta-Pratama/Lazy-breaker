import type { RouteObject } from 'react-router';


/** Landing page promosi untuk versi web (di luar kerangka aplikasi). */
export const landingRoutes: RouteObject[] = [
  { path: '/welcome', lazy: () => import('./routes/LandingPage') },
];
