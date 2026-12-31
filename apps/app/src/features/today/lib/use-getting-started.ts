import { useLiveRows } from '@lazy-breaker/db';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { useUiSettings, useUpdateUiSettings } from '@/app/data/ui-settings';

/** Yang dihitung sebagai kemajuan: tiga modul utama. */
const STEPS = [
  { key: 'schedule', to: '/schedule/new' },
  { key: 'focus', to: '/focus?view=boards' },
  { key: 'finance', to: '/finance' },
] as const;
const PRAYER = { key: 'prayer', to: '/settings/prayer' } as const;

export interface GettingStartedGuide {
  /** Yang belum dikerjakan. */
  steps: readonly ((typeof STEPS)[number] | typeof PRAYER)[];
  /** Belum memakai apa pun: halamannya cukup berisi panduan ini. */
  fresh: boolean;
  done: number;
  total: number;
  dismiss: () => void;
}

/**
 * Tiga langkah pertama, tercentang sendiri dari data. `null` = masih memuat, sudah selesai semua,
 * atau panduannya ditutup.
 */
export function useGettingStarted(): GettingStartedGuide | null {
  const { db, session } = useData();
  const userId = session?.userId;
  const { ui, row } = useUiSettings();
  const update = useUpdateUiSettings();
  const profile = useProfile();
  const located = profile ? profile.latitude !== null : undefined;
  const finance = (row?.finance ?? {}) as { enabled?: unknown };

  const started = useLiveRows(async () => {
    if (!userId) return null;
    // Jadwal tidur dibuat otomatis di onboarding, jadi tidak dihitung sebagai "jadwal pertama".
    const event = await db
      .rows('events')
      .filter((e) => e.user_id === userId && e.deleted_at === null && e.kind !== 'sleep')
      .first();
    const focus = await db
      .rows('activity_sessions')
      .filter((s) => s.user_id === userId && s.deleted_at === null)
      .first();
    return { schedule: event !== undefined, focus: focus !== undefined };
  }, [db, userId]);

  if (!started || !row || ui.gettingStartedDismissed) return null;
  const done = { ...started, finance: finance.enabled === true };
  const steps = STEPS.filter((s) => !done[s.key]);
  if (steps.length === 0) return null;
  const fresh = steps.length === STEPS.length;
  return {
    // Sholat hanya ajakan, bukan syarat selesai; sesudahnya ada petunjuknya sendiri di alur hari.
    steps: fresh && located === false ? [...steps, PRAYER] : steps,
    fresh,
    done: STEPS.length - steps.length,
    total: STEPS.length,
    dismiss: () => update(() => ({ gettingStartedDismissed: true })),
  };
}
