import type { RouteObject } from 'react-router';

export { useAssistantNote } from './lib/settings';

export const assistantRoutes: RouteObject[] = [
  { path: 'assistant', lazy: () => import('./routes/AssistantPage') },
  { path: 'settings/assistant', lazy: () => import('./routes/AssistantSettingsPage') },
  { path: 'settings/limits', lazy: () => import('./routes/LimitsPage') },
];
