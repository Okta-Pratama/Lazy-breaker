import { Navigate, Outlet, useLocation } from 'react-router';
import { useData } from '@/app/data/data-context';
import { FirstSync } from '@/app/FirstSync';
import { useProfile } from '@/app/data/hooks';

/**
 * Langkah onboarding butuh sesi; yang sudah selesai onboarding langsung ke beranda, atau ke
 * `state.exitTo` yang dititipkan langkah Selesai (mis. `/guard/setup`). Satu-satunya pengalihan di
 * sini, supaya tidak balapan dengan navigasi dari langkah Selesai.
 */
export function Component() {
  const { session } = useData();
  const profile = useProfile();
  const location = useLocation();
  const state = location.state as { exitTo?: unknown } | null;
  const exitTo =
    typeof state?.exitTo === 'string' && state.exitTo.startsWith('/') ? state.exitTo : '/';
  if (session === undefined || (session && profile === undefined)) return null;
  if (!session) return <Navigate to="/onboarding" replace />;
  // Langkah onboarding menyimpan ke profil: tanpa profil lokal (belum tersinkron) tunggu dulu.
  if (profile === null) return <FirstSync />;
  if (profile?.onboarding_completed) return <Navigate to={exitTo} replace />;
  return <Outlet />;
}
