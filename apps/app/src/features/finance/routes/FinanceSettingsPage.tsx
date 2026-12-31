import { FINANCE_ROUND_OPTIONS } from '@lazy-breaker/core';
import { Section, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { SelectRow } from '@/shared/SettingRows';
import { SettingsPage } from '@/shared/SettingsPage';
import { useUndoableAction } from '@/shared/use-undoable';
import { CoverDaysField, IncomeTypeField } from '../components/IncomeTypeFields';
import { SalaryFields } from '../components/SalaryFields';
import { formatRupiah } from '../lib/format';
import { isActivePocket, sortPockets } from '../lib/pockets';
import { useFinanceSettings, useSaveFinance, type FinanceSettingsPatch } from '../lib/settings';
import { useFinanceRows } from '../lib/use-finance';
import { useFinanceNote } from '../lib/use-settings-note';

/** Pengaturan Keuangan (12 §6, §8, §12): cara uang masuk dan uang harian. */
export function Component() {
  const note = useFinanceNote();
  const { t } = useTranslation();
  const save = useSaveFinance();
  const undoable = useUndoableAction();
  const settings = useFinanceSettings();
  const rows = useFinanceRows();
  const fixed = settings?.incomeType === 'fixed';
  const pockets = sortPockets((rows?.pockets ?? []).filter(isActivePocket));
  const buffer = pockets.find((p) => p.id === settings?.bufferPocketId)?.id ?? '';
  const example = 47_380;

  return (
    <SettingsPage section="finance" status={note}>
      {settings ? (
        <>
          <Section id="finance-set-income" title={t('finance.home.in')}>
            <div className="mt-4">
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
                <div className="py-4">
                  <CoverDaysField
                    value={settings.coverDays}
                    onChange={(coverDays) => void save({ coverDays })}
                  />
                </div>
              )}
            </div>
          </Section>
          <Section id="finance-set-daily" title={t('finance.settings.daily')}>
            <ul className="divide-y border-t">
              <SelectRow
                label={t('finance.settings.roundTo')}
                note={t('finance.settings.roundNote', {
                  from: formatRupiah(example),
                  to: formatRupiah(example - (example % settings.dailyRoundTo)),
                })}
                value={String(settings.dailyRoundTo)}
                onChange={(v) =>
                  void save({ dailyRoundTo: Number(v) as FinanceSettingsPatch['dailyRoundTo'] })
                }
              >
                {FINANCE_ROUND_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {t('finance.settings.roundChoice', { amount: formatRupiah(n) })}
                  </option>
                ))}
              </SelectRow>
              {!fixed && pockets.length > 0 ? (
                <SelectRow
                  label={t('finance.settings.buffer')}
                  note={t('finance.settings.bufferHint')}
                  value={buffer}
                  onChange={(id) => void save({ bufferPocketId: id === '' ? null : id })}
                >
                  <option value="">{t('finance.settings.bufferNone')}</option>
                  {pockets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectRow>
              ) : null}
            </ul>
          </Section>
          <p className="max-w-[70ch] text-sm text-muted-foreground">{t('finance.disclaimer')}</p>
        </>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </SettingsPage>
  );
}
