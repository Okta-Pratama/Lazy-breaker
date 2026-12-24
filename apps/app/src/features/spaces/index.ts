import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';

/** Rute yang butuh login (di dalam RequireAuth). */
export const spacesRoutes: RouteObject[] = [
  // Daftar ruang kini ada di pemilih ruang Produktif (About #166); alamat lama tetap berlaku.
  { path: 'spaces', loader: () => redirect('/focus?spaces=1') },
  { path: 'spaces/:spaceId', lazy: () => import('./routes/SpacePage') },
  { path: 'spaces/:spaceId/settings', lazy: () => import('./routes/SpaceSettingsPage') },
  { path: 'spaces/:spaceId/members/:userId', lazy: () => import('./routes/MemberPage') },
  { path: 'spaces/:spaceId/tracking', lazy: () => import('./routes/TrackingPage') },
  { path: 'invite/by-id/:inviteId', lazy: () => import('./routes/InviteByIdPage') },
];

/** Tautan undangan bisa dibuka sebelum login: token disimpan lalu dilanjutkan setelah masuk. */
export const inviteRoutes: RouteObject[] = [
  { path: 'invite/:token', lazy: () => import('./routes/InvitePage') },
];

export { CardComments } from './components/CardComments';
export { MyInvites } from './components/MyInvites';
export { SpaceBadge } from './components/SpaceBadge';
export { SpaceSwitcher } from './components/SpaceSwitcher';
export { SpaceEventsHost } from './components/SpaceEventsHost';
export { SpaceNotifier } from './components/SpaceNotifier';
export { SpaceLiveHost } from './components/SpaceLiveHost';
/** Dimuat saat tabnya dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const TeamPanel = lazy(async () => ({
  default: (await import('./components/TeamPanel')).TeamPanel,
}));
export { TeamPresenceCards } from './components/TeamPresenceCards';
export { PendingInviteRedirect } from './components/PendingInviteRedirect';
export { useActiveSpaceStore } from './lib/active-space-store';
export {
  useActiveSpace,
  useMemberCounts,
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
