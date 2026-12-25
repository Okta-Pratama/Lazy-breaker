import { FINANCE_ROUND_OPTIONS } from '@lazy-breaker/core';
import { ListRow, Section, Skeleton, Switch, TextField } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { SelectField } from '@/shared/SelectField';
import { useBackTo } from '@/shared/use-back-to';
import { useUndoableAction } from '@/shared/use-undoable';
import { CoverDaysField, IncomeTypeField } from '../components/IncomeTypeFields';
import { SalaryFields } from '../components/SalaryFields';
import { formatRupiah } from '../lib/format';
import { isActivePocket, sortPockets } from '../lib/pockets';
import {
  updateFinanceSettings,
  useFinanceSettings,
  type FinanceSettingsPatch,
} from '../lib/settings';
import { useFinanceRows } from '../lib/use-finance';

/** Pengaturan Keuangan (12 §6, §8, §12): cara uang masuk, uang harian, dan pengingat. */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/settings');
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const undoable = useUndoableAction();
  const settings = useFinanceSettings();
  const rows = useFinanceRows();
  const fixed = settings?.incomeType === 'fixed';
  const pockets = sortPockets((rows?.pockets ?? []).filter(isActivePocket));
  const buffer = pockets.find((p) => p.id === settings?.bufferPocketId)?.id ?? '';
  const save = (patch: FinanceSettingsPatch) =>
    repo && session ? updateFinanceSettings(db, repo, session.userId, patch) : Promise.resolve();
  const toggle = (
    key: 'paydayReminder' | 'billReminders' | 'evening',
    checked: boolean,
    note: ReactNode,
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
    <Page title={t('finance.settings.title')} backTo={backTo}>
      {settings ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
          <Section id="finance-set-income" title={t('finance.home.in')}>
            <div className="mt-4 flex flex-col gap-6">
              <IncomeTypeField
                value={settings.incomeType}
                onChange={(incomeType) => void save({ incomeType })}
              />
              {fixed ? (
                <SalaryFields
                  settings={settings}
                  onSave={(patch) =>
                    void undoable(t('finance.settings.saved'), ['user_settings'], () => save(patch))
                  }
                />
              ) : (
                <CoverDaysField
                  value={settings.coverDays}
                  onChange={(coverDays) => void save({ coverDays })}
                />
              )}
            </div>
          </Section>
          <div className="flex min-w-0 flex-col gap-10">
            <Section id="finance-set-daily" title={t('finance.settings.daily')}>
              <div className="mt-4 flex flex-col gap-6">
                <SelectField
                  label={t('finance.settings.roundTo')}
                  value={String(settings.dailyRoundTo)}
                  onChange={(v) =>
                    void save({ dailyRoundTo: Number(v) as FinanceSettingsPatch['dailyRoundTo'] })
                  }
                >
                  {FINANCE_ROUND_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {formatRupiah(n)}
                    </option>
                  ))}
                </SelectField>
                {!fixed && pockets.length > 0 ? (
                  <div>
                    <SelectField
                      label={t('finance.settings.buffer')}
                      value={buffer}
                      onChange={(id) => void save({ bufferPocketId: id === '' ? null : id })}
                    >
                      <option value="">{t('finance.settings.bufferNone')}</option>
                      {pockets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </SelectField>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t('finance.settings.bufferHint')}
                    </p>
                  </div>
                ) : null}
              </div>
            </Section>
            <Section id="finance-set-reminders" title={t('finance.settings.reminders')}>
              <ul className="divide-y border-t">
                {fixed
                  ? toggle(
                      'paydayReminder',
                      settings.paydayReminder,
                      t('finance.settings.paydayReminderNote', { day: settings.payday }),
                    )
                  : null}
                {toggle(
                  'billReminders',
                  settings.billReminders,
                  t('finance.settings.billRemindersNote'),
                )}
                {toggle(
                  'evening',
                  settings.eveningReminder.enabled,
                  t('finance.settings.eveningNote'),
                )}
              </ul>
              {settings.eveningReminder.enabled ? (
                <TextField
                  className="mb-4"
                  inputClassName="max-w-40"
                  label={t('finance.settings.eveningTime')}
                  type="time"
                  value={settings.eveningReminder.time}
                  onChange={(e) => {
                    if (/^\d{2}:\d{2}$/.test(e.target.value))
                      void save({ eveningReminder: { time: e.target.value } });
                  }}
                />
              ) : null}
            </Section>
          </div>
          <p className="max-w-[70ch] text-sm text-muted-foreground lg:col-span-2">
            {t('finance.disclaimer')}
          </p>
        </div>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </Page>
  );
}
