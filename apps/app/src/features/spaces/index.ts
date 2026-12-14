import type { RouteObject } from 'react-router';

/** Rute yang butuh login (di dalam RequireAuth). */
export const spacesRoutes: RouteObject[] = [
  { path: 'spaces', lazy: () => import('./routes/SpacesPage') },
  { path: 'spaces/:spaceId', lazy: () => import('./routes/SpacePage') },
  { path: 'spaces/:spaceId/tracking', lazy: () => import('./routes/TrackingPage') },
  { path: 'invite/by-id/:inviteId', lazy: () => import('./routes/InviteByIdPage') },
];

/** Tautan undangan bisa dibuka sebelum login: token disimpan lalu dilanjutkan setelah masuk. */
export const inviteRoutes: RouteObject[] = [
  { path: 'invite/:token', lazy: () => import('./routes/InvitePage') },
];

export { CardComments } from './components/CardComments';
export { SpaceBadge } from './components/SpaceBadge';
export { SpaceSwitcher } from './components/SpaceSwitcher';
export { SpaceEventsHost } from './components/SpaceEventsHost';
export { SpaceNotifier } from './components/SpaceNotifier';
export { SpaceLiveHost } from './components/SpaceLiveHost';
export { TeamPresenceCards } from './components/TeamPresenceCards';
export { PendingInviteRedirect } from './components/PendingInviteRedirect';
export { useActiveSpaceStore } from './lib/active-space-store';
export {
  useActiveSpace,
  useSpaceLive,
  useMemberNames,
  useMySpace,
  useMySpaces,
  useSpaceMembers,
  useTeamContext,
  type TeamContext,
  type ActiveSpace,
  type MySpace,
} from './lib/hooks';
