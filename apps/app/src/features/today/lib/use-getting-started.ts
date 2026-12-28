import { useLiveRows } from '@lazy-breaker/db';
import { useData } from '@/app/data/data-context';
import { useUiSettings, useUpdateUiSettings } from '@/app/data/ui-settings';

const STEPS = [
  { key: 'schedule', to: '/schedule/new' },
  { key: 'focus', to: '/focus?view=boards' },
  { key: 'finance', to: '/finance' },
] as const;

export interface GettingStartedGuide {
  /** Yang belum dikerjakan. */
  steps: readonly (typeof STEPS)[number][];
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
  return {
    steps,
    done: STEPS.length - steps.length,
    total: STEPS.length,
    dismiss: () => update(() => ({ gettingStartedDismissed: true })),
  };
}
