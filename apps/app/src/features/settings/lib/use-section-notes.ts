import { useTranslation } from 'react-i18next';
import { useUiStore } from '@/app/stores/ui-store';
import { useAssistantNote } from '@/features/assistant';
import { useCoachNote } from '@/features/coach';
import { useFinanceNote } from '@/features/finance';
import { useGuardNote } from '@/features/guard';
import { useFocusNote } from '@/features/productivity';
import { usePrayerNote, useReminderNote } from '@/features/schedule';
import type { SettingsSection } from '@/shared/settings-sections';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from './appearance';
import { useSaveState } from './use-save-state';

/** Tema dan bahasa yang sedang dipakai. */
export function useGeneralNote(): string {
  const { t } = useTranslation();
  const theme = useUiStore((s) => s.theme);
  const language = useUiStore((s) => s.language);
  const nameOf = (options: readonly { value: string; labelKey?: string }[], value: string) => {
    const key = options.find((option) => option.value === value)?.labelKey;
    return key ? t(key) : '';
  };
  return `${nameOf(THEME_OPTIONS, theme)}, ${nameOf(LANGUAGE_OPTIONS, language)}`;
}

/** Sudah tersimpan atau belum. Yang ditolak server didahulukan karena perlu ditangani sendiri. */
export function useAccountNote(): string {
  const { t } = useTranslation();
  const saved = useSaveState();
  return saved.rejected > 0
    ? t('settings.sync.rejected', { count: saved.rejected })
    : t(`settings.sync.${saved.state}`, { when: saved.when });
}

/** Pilihan yang sedang berlaku di tiap bagian, supaya terbaca tanpa membuka halamannya. */
export function useSectionNotes(): Record<SettingsSection, string | undefined> {
  const { t } = useTranslation();
  return {
    general: useGeneralNote(),
    reminders: useReminderNote(),
    prayer: usePrayerNote(),
    focus: useFocusNote(),
    finance: useFinanceNote(),
    guard: useGuardNote(),
    assistant: useAssistantNote(),
    coach: useCoachNote(),
    account: useAccountNote(),
    help: t('help.note'),
    users: t('settings.sections.adminOnly'),
    limits: t('settings.sections.adminOnly'),
  };
}
