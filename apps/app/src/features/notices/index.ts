import type { RouteObject } from 'react-router';

export { NoticeBadge } from './components/NoticeBadge';
export { NoticeBell } from './components/NoticeBell';
export { NoticeHost } from './components/NoticeHost';
export { useNoticePanel } from './lib/notice-panel';
export { useUnreadCount } from './lib/use-notices';

export const noticesRoutes: RouteObject[] = [
  { path: 'notices', lazy: () => import('./routes/NoticesPage') },
];
