import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { saveStep, type OnboardingStep } from './steps';

type SettingsSection = 'schedule' | 'guard' | 'productivity' | 'wakeup' | 'coach' | 'ui';

/** Simpan langkah onboarding ke data lokal (offline-first) lalu pindah ke langkah berikutnya. */
export function useOnboarding() {
  const { db, session } = useData();
  const profiles = useRepository('profiles');
  const settings = useRepository('user_settings');
  const navigate = useNavigate();
  const userId = session?.userId ?? '';

  return {
    userId,
    async updateProfile(patch: Parameters<NonNullable<typeof profiles>['update']>[1]) {
      if (!profiles) return;
      await profiles.update(userId, patch);
    },
    /** Gabungkan sebagian JSON ke satu kolom user_settings tanpa menghapus isi lain. */
    async mergeSettings(section: SettingsSection, patch: Record<string, unknown>) {
      if (!settings) return;
      const row = await settings.get(userId);
      const current = row?.[section] ?? {};
      await settings.update(userId, { [section]: deepMerge(current, patch) });
    },
    /** Jadwal tidur yang dibuat langkah jam tidur (kalau pengguna kembali ke langkah itu). */
    async sleepEventId(): Promise<string | null> {
      const row = settings ? await settings.get(userId) : undefined;
      const draft = (row?.ui as { onboardingDraft?: { sleepEventId?: unknown } } | undefined)
        ?.onboardingDraft;
      return typeof draft?.sleepEventId === 'string' ? draft.sleepEventId : null;
    },
    async goTo(step: OnboardingStep) {
      await saveStep(db, step);
      void navigate(`/onboarding/${step}`);
    },
  };
}

function deepMerge(base: Record<string, unknown>, patch: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    const prev = out[key];
    out[key] = isPlainObject(prev) && isPlainObject(value) ? deepMerge(prev, value) : value;
  }
  return out;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
