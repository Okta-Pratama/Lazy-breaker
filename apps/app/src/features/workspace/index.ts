import type { RouteObject } from 'react-router';
import type { RouteHandle } from '@/app/layout/app-shell';

const fullscreen: RouteHandle = { fullscreen: true };

export const workspaceRoutes: RouteObject[] = [
  { path: 'workspace', lazy: () => import('./routes/workspace-page') },
  { path: 'workspace/:id', handle: fullscreen, lazy: () => import('./routes/editor-page') },
];
