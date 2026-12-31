import { hasPulledOnce, useLiveRows } from '@lazy-breaker/db';
import { useState } from 'react';
import { Navigate, Outlet } from 'react-router';
import { CoachNotifier } from '@/features/coach';
import { FinanceSync } from '@/features/finance';
import { GuardSync } from '@/features/guard';
import { NotebookSync } from '@/features/notebooks';
import { TaskReminderActions } from '@/features/productivity';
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
 * belum masuk → landing page (web) atau layar selamat datang (aplikasi Android/Windows);
 * belum onboarding → langkah onboarding berikutnya;
 * data akun belum lengkap di perangkat ini → tunggu dulu, supaya tidak ada angka yang salah (#199).
 */
export function RequireAuth() {
  const { session, db } = useData();
  const { kind } = usePlatform();
  const profile = useProfile();
  const complete = useLiveRows(() => hasPulledOnce(db), [db]);
  const [openAnyway, setOpenAnyway] = useState(false);
  if (session === undefined) return null; // membaca sesi tersimpan (< 100 ms)
  if (session === null) {
    // Web selalu membuka landing (pintu masuk + unduhan); layar selamat datang ala HP hanya
    // untuk aplikasi Android/Windows yang tidak perlu promosi (About #155).
    return <Navigate to={kind === 'web' ? '/welcome' : '/onboarding'} replace />;
  }
  if (profile === undefined || complete === undefined) return null;
  if (profile === null) return <FirstSync />;
  if (!profile.onboarding_completed) return <Navigate to="/onboarding/continue" replace />;
  if (!complete && !openAnyway) return <FirstSync onOpenAnyway={() => setOpenAnyway(true)} />;
  return (
    <>
      <ReminderSync />
      <TaskReminderActions />
      <GuardSync />
      <WakeSync />
      <FinanceSync />
      <NotebookSync />
      <SpaceEventsHost />
      <SpaceNotifier />
      <CoachNotifier />
      <SpaceLiveHost />
      <PersonalLiveHost />
      <PendingInviteRedirect />
      <Outlet />
    </>
  );
}
