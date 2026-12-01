import type { RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/AppShell';

const fullscreen: RouteHandle = { fullscreen: true };

export const workspaceRoutes: RouteObject[] = [
  { path: 'workspace', lazy: () => import('./routes/WorkspacePage') },
  { path: 'workspace/:id', handle: fullscreen, lazy: () => import('./routes/EditorPage') },
];
