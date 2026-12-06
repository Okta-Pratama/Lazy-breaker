import { Button, EmptyState } from '@lazy-breaker/ui';
import { CloudOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet } from 'react-router';
import { ReminderSync } from '@/features/schedule';
import { useData } from './data/data-context';
import { useProfile, useSyncStatus } from './data/hooks';

/**
 * Pelindung rute utama (mirip middleware `auth` di Laravel):
 * belum masuk → selamat datang; belum onboarding → langkah onboarding berikutnya.
 */
export function RequireAuth() {
  const { session } = useData();
  const profile = useProfile();
  if (session === undefined) return null; // membaca sesi tersimpan (< 100 ms)
  if (session === null) return <Navigate to="/onboarding" replace />;
  if (profile === undefined) return null;
  if (profile === null) return <FirstSync />;
  if (!profile.onboarding_completed) return <Navigate to="/onboarding/continue" replace />;
  return (
    <>
      <ReminderSync />
      <Outlet />
    </>
  );
}

/** Baru masuk di perangkat ini dan profil belum tersinkron. */
function FirstSync() {
  const { t } = useTranslation();
  const { engine } = useData();
  const status = useSyncStatus();
  if (status.state !== 'offline' && status.state !== 'error') return null;
  return (
    <EmptyState
      icon={CloudOff}
      title={t('auth.firstSync.title')}
      description={t('auth.firstSync.description')}
    >
      <Button onClick={() => void engine.syncNow()}>{t('auth.firstSync.retry')}</Button>
    </EmptyState>
  );
}
