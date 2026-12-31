import { ListRow, Section, Skeleton, Switch } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { TimeRow } from '@/shared/SettingRows';
import { useFinanceSettings, useSaveFinance } from '../lib/settings';

/** Pengingat gajian, tagihan, dan mencatat uang keluar (12 §8), di Pengaturan › Pengingat. */
export function FinanceReminders() {
  const { t } = useTranslation();
  const settings = useFinanceSettings();
  const save = useSaveFinance();
  if (!settings) return <Skeleton className="h-48 w-full" />;
  const evening = settings.eveningReminder;
  const toggle = (
    key: 'paydayReminder' | 'billReminders' | 'evening',
    checked: boolean,
    note: string,
  ) => (
    <ListRow
      title={t(`finance.settings.${key}`)}
      note={note}
      control={
        <Switch
          aria-label={t(`finance.settings.${key}`)}
          checked={checked}
          onCheckedChange={(on) =>
            void save(key === 'evening' ? { eveningReminder: { enabled: on } } : { [key]: on })
          }
        />
      }
    />
  );
  return (
    <Section id="finance-reminders" title={t('nav.finance')}>
      <ul className="divide-y border-t">
        {settings.incomeType === 'fixed'
          ? toggle(
              'paydayReminder',
              settings.paydayReminder,
              t('finance.settings.paydayReminderNote', { day: settings.payday }),
            )
          : null}
        {toggle('billReminders', settings.billReminders, t('finance.settings.billRemindersNote'))}
        {toggle('evening', evening.enabled, t('finance.settings.eveningNote'))}
        {evening.enabled ? (
          <TimeRow
            label={t('finance.settings.eveningTime')}
            value={evening.time}
            onChange={(time) => void save({ eveningReminder: { time } })}
          />
        ) : null}
      </ul>
    </Section>
  );
}
