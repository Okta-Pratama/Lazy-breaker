import { Navigate, Outlet } from 'react-router';
import { hasStartedWebTrial } from '@/features/landing';
import { FinanceSync } from '@/features/finance';
import { GuardSync } from '@/features/guard';
import { WakeSync } from '@/features/wakeup';
import { ReminderSync } from '@/features/schedule';
import {
  PendingInviteRedirect,
  SpaceEventsHost,
  SpaceLiveHost,
  SpaceNotifier,
} from '@/features/spaces';
import { useData } from './data/data-context';
import { useProfile } from './data/hooks';
import { FirstSync } from './FirstSync';
import { PersonalLiveHost } from './PersonalLiveHost';
import { usePlatform } from './use-platform';

/**
 * Pelindung rute utama (mirip middleware `auth` di Laravel):
 * belum masuk → landing page (web, kunjungan pertama) atau selamat datang;
 * belum onboarding → langkah onboarding berikutnya.
 */
export function RequireAuth() {
  const { session } = useData();
  const { kind } = usePlatform();
  const profile = useProfile();
  if (session === undefined) return null; // membaca sesi tersimpan (< 100 ms)
  if (session === null) {
    // Aplikasi Android/Windows tidak perlu promosi; di web landing muncul sampai "Coba via web".
    const firstWebVisit = kind === 'web' && !hasStartedWebTrial();
    return <Navigate to={firstWebVisit ? '/welcome' : '/onboarding'} replace />;
  }
  if (profile === undefined) return null;
  if (profile === null) return <FirstSync />;
  if (!profile.onboarding_completed) return <Navigate to="/onboarding/continue" replace />;
  return (
    <>
      <ReminderSync />
      <GuardSync />
      <WakeSync />
      <FinanceSync />
      <SpaceEventsHost />
      <SpaceNotifier />
      <SpaceLiveHost />
      <PersonalLiveHost />
      <PendingInviteRedirect />
      <Outlet />
    </>
  );
}
