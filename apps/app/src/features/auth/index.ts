import type { RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

const fullscreen: RouteHandle = { fullscreen: true };

export const authRoutes: RouteObject[] = [
  { path: 'auth/sign-in', handle: fullscreen, lazy: () => import('./routes/SignInPage') },
  { path: 'auth/sign-up', handle: fullscreen, lazy: () => import('./routes/SignUpPage') },
  { path: 'auth/forgot', handle: fullscreen, lazy: () => import('./routes/ForgotPasswordPage') },
  { path: 'auth/reset', handle: fullscreen, lazy: () => import('./routes/ResetPasswordPage') },
];

export { authErrorMessage } from './lib/error-message';
