import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';
import { peopleHome } from './lib/team-link';

/** Rute yang butuh login (di dalam RequireAuth). */
export const spacesRoutes: RouteObject[] = [
  // Halaman timnya sendiri (`spaces/:spaceId`) ada di fitur `productivity`.
  { path: 'spaces', lazy: () => import('./routes/SpacesPage') },
  // Pengaturan kini di panel yang sama dengan anggota (About #248); alamat lama tetap berlaku.
  {
    path: 'spaces/:spaceId/settings',
    loader: ({ params }) => redirect(peopleHome(params.spaceId ?? '')),
  },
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
export { SpaceNotFound } from './components/SpaceNotFound';
export { SpaceEventsHost } from './components/SpaceEventsHost';
export { SpaceNotifier } from './components/SpaceNotifier';
export { SpaceLiveHost } from './components/SpaceLiveHost';
/** Dimuat saat halaman tim dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const TeamPanel = lazy(async () => ({
  default: (await import('./components/TeamPanel')).TeamPanel,
}));
export { TeamPresenceCards } from './components/TeamPresenceCards';
export { PendingInviteRedirect } from './components/PendingInviteRedirect';
export { booksHome, isTeamPanelOpen } from './lib/team-link';
export { useTeamNotices } from './lib/team-notices';
export { MemberFaces } from './components/MemberFaces';
export {
  useMemberCounts,
  useSpaceLive,
  useMemberNames,
  useMySpace,
  useMySpaces,
  useSpaceMembers,
  useTeamContext,
  type TeamContext,
  type MySpace,
} from './lib/hooks';
