import { useTranslation } from 'react-i18next';
import { useGuardSettings } from '@/app/data/guard-settings';
import { formatMinutesLong } from '@/shared/format-minutes';

/** Waktu Santai sehari, untuk Pengaturan › Alarm & Kunci. */
export function useGuardNote(): string | undefined {
  const { t } = useTranslation();
  const settings = useGuardSettings();
  return settings
    ? t('settings.notes.leisure', { time: formatMinutesLong(settings.baseDailyMinutes, t) })
    : undefined;
}
