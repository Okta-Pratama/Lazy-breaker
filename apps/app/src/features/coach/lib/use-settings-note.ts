import { useTranslation } from 'react-i18next';
import { useCoachSettings } from './data';

/** Hari sarannya datang, untuk Pengaturan › Saran mingguan. */
export function useCoachNote(): string | undefined {
  const { t } = useTranslation();
  const coach = useCoachSettings()?.coach;
  if (!coach) return undefined;
  return coach.enabled
    ? t('settings.notes.weekly', { day: t(`coach.days.${String(coach.weeklyDay)}`) })
    : t('settings.notes.off');
}
