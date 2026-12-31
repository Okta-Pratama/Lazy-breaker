import { useTranslation } from 'react-i18next';
import { formatMinutesLong } from '@/shared/format-minutes';
import { useProductivitySettings } from './settings';

/** Lama sekali fokus dan target sehari, untuk Pengaturan › Fokus. */
export function useFocusNote(): string | undefined {
  const { t } = useTranslation();
  const settings = useProductivitySettings();
  return settings
    ? t('settings.notes.focus', {
        focus: formatMinutesLong(settings.pomodoro.focus, t),
        target: formatMinutesLong(settings.dailyTargetMinutes, t),
      })
    : undefined;
}
