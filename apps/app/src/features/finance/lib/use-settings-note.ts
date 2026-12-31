import { useTranslation } from 'react-i18next';
import { useFinanceSettings } from './settings';

/** Tanggal gajian, untuk Pengaturan › Keuangan. */
export function useFinanceNote(): string | undefined {
  const { t } = useTranslation();
  const settings = useFinanceSettings();
  if (!settings) return undefined;
  return settings.incomeType === 'fixed'
    ? t('settings.notes.payday', { day: settings.payday })
    : t('settings.notes.irregular');
}
