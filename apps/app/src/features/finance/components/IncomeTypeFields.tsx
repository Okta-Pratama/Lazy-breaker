import { FINANCE_COVER_DAYS, type FinanceSettings } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';

type IncomeType = FinanceSettings['incomeType'];
type CoverDays = FinanceSettings['coverDays'];
const TYPES: readonly IncomeType[] = ['fixed', 'irregular'];

/** "Uangmu masuk seperti apa?" (12 §12): dipakai di pengaturan awal dan di Pengaturan. */
export function IncomeTypeField({
  value,
  onChange,
}: {
  value: IncomeType;
  onChange: (value: IncomeType) => void;
}) {
  const { t } = useTranslation();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{t('finance.incomeType.legend')}</legend>
      <div className="divide-y overflow-hidden rounded-lg border bg-card">
        {TYPES.map((type) => (
          <label
            key={type}
            className={cn(
              'flex cursor-pointer items-center gap-3.5 px-4 py-3.5 transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-inset',
              value === type ? 'bg-accent' : 'hover:bg-secondary',
            )}
          >
            <input
              type="radio"
              name="income-type"
              value={type}
              checked={value === type}
              onChange={() => onChange(type)}
              className="size-5 shrink-0 accent-[var(--primary)]"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{t(`finance.incomeType.${type}`)}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">
                {t(`finance.incomeType.${type}Hint`)}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CoverDaysField({
  value,
  onChange,
}: {
  value: CoverDays;
  onChange: (value: CoverDays) => void;
}) {
  const { t } = useTranslation();
  return (
    <ChoiceGroup
      name="cover-days"
      legend={t('finance.incomeType.cover')}
      value={String(value)}
      className="grid grid-cols-3 [&>*]:justify-center [&>*]:px-2"
      options={FINANCE_COVER_DAYS.map((n) => ({
        value: String(n),
        labelKey: `finance.incomeType.days.${n}`,
      }))}
      onChange={(next) => {
        const days = FINANCE_COVER_DAYS.find((n) => String(n) === next);
        if (days) onChange(days);
      }}
    />
  );
}
