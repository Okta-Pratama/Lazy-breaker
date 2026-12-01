import type { RouteObject } from 'react-router';

export const onboardingRoutes: RouteObject[] = [
  { path: 'onboarding/*', lazy: () => import('./routes/onboarding-page') },
];
