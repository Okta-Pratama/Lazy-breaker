import { Navigate, Outlet } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';

/** Langkah onboarding butuh sesi; yang sudah selesai onboarding langsung ke beranda. */
export function Component() {
  const { session } = useData();
  const profile = useProfile();
  if (session === undefined || (session && profile === undefined)) return null;
  if (!session) return <Navigate to="/onboarding" replace />;
  if (profile?.onboarding_completed) return <Navigate to="/" replace />;
  return <Outlet />;
}
