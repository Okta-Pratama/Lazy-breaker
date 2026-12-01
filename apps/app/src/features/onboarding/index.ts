import type { RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

const fullscreen: RouteHandle = { fullscreen: true };

export const onboardingRoutes: RouteObject[] = [
  {
    path: 'onboarding',
    handle: fullscreen,
    children: [
      { index: true, lazy: () => import('./routes/WelcomePage') },
      {
        lazy: () => import('./routes/StepsGate'),
        children: [
          { path: 'continue', lazy: () => import('./routes/ContinuePage') },
          { path: 'timezone', lazy: () => import('./routes/TimezoneStep') },
          { path: 'schedule', lazy: () => import('./routes/ScheduleStep') },
          { path: 'target', lazy: () => import('./routes/TargetStep') },
          { path: 'done', lazy: () => import('./routes/DoneStep') },
        ],
      },
    ],
  },
];
