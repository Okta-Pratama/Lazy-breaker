import { useLiveRows } from '@lazy-breaker/db';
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
  const { db, session } = useData();
  const profile = useProfile();
  const userId = session?.userId;
  const hasSettings = useLiveRows(
    async () => (userId ? (await db.rows('user_settings').get(userId)) !== undefined : false),
    [db, userId],
  );
  const location = useLocation();
  const state = location.state as { exitTo?: unknown } | null;
  const exitTo =
    typeof state?.exitTo === 'string' && state.exitTo.startsWith('/') ? state.exitTo : '/';
  if (session === undefined || (session && profile === undefined)) return null;
  if (!session) return <Navigate to="/onboarding" replace />;
  if (profile?.onboarding_completed) return <Navigate to={exitTo} replace />;
  if (hasSettings === undefined) return null;
  // Langkahnya menulis ke profil dan pengaturan akun. Keduanya dibuat server dan diunduh terpisah:
  // tanpa salah satunya, menyimpan gagal dan "Lanjut" mati selamanya. Jadi tunggu keduanya.
  if (profile === null || !hasSettings) return <FirstSync />;
  return <Outlet />;
}
