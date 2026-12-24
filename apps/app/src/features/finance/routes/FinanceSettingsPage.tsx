import { FINANCE_ROUND_OPTIONS } from '@lazy-breaker/core';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
  TextField,
} from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { useBackTo } from '@/shared/use-back-to';
import { CheckField, SelectField } from '../components/Fields';
import { formatRupiah } from '../lib/format';
import {
  updateFinanceSettings,
  useFinanceSettings,
  type FinanceSettingsPatch,
} from '../lib/settings';

/** Pengaturan Keuangan: pengingat gajian/tagihan/malam dan pembulatan jatah harian (12 §6, §8). */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/settings');
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const settings = useFinanceSettings();
  const save = (patch: FinanceSettingsPatch) => {
    if (repo && session) void updateFinanceSettings(db, repo, session.userId, patch);
  };

  return (
    <Page
      title={t('finance.settings.title')}
      description={t('finance.settings.description')}
      backTo={backTo}
    >
      {settings ? (
        <div className="flex max-w-2xl flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('finance.settings.reminders')}</CardTitle>
              <CardDescription>{t('finance.settings.remindersHint')}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <CheckField
                label={t('finance.settings.payday', { day: settings.payday })}
                checked={settings.paydayReminder}
                onChange={(v) => save({ paydayReminder: v })}
              />
              <CheckField
                label={t('finance.settings.bills')}
                hint={t('finance.settings.billsHint')}
                checked={settings.billReminders}
                onChange={(v) => save({ billReminders: v })}
              />
              <CheckField
                label={t('finance.settings.evening')}
                checked={settings.eveningReminder.enabled}
                onChange={(v) => save({ eveningReminder: { enabled: v } })}
              />
              {settings.eveningReminder.enabled ? (
                <TextField
                  label={t('finance.settings.eveningTime')}
                  type="time"
                  className="max-w-40"
                  value={settings.eveningReminder.time}
                  onChange={(e) => {
                    if (/^\d{2}:\d{2}$/.test(e.target.value))
                      save({ eveningReminder: { time: e.target.value } });
                  }}
                />
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('finance.settings.daily')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <SelectField
                label={t('finance.settings.roundTo')}
                value={String(settings.dailyRoundTo)}
                className="max-w-56"
                onChange={(v) =>
                  save({ dailyRoundTo: Number(v) as FinanceSettingsPatch['dailyRoundTo'] })
                }
              >
                {FINANCE_ROUND_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {formatRupiah(n)}
                  </option>
                ))}
              </SelectField>
              <p className="text-sm text-muted-foreground">
                {t('finance.settings.salaryLink')}{' '}
                <Link
                  to="/finance/income"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t('finance.nav.income')}
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </Page>
  );
}
