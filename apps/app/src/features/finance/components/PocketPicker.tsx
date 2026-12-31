import { cn } from '@lazy-breaker/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRupiah } from '../lib/format';
import type { SpendOption } from '../lib/pockets';
import { MoneyJar } from './MoneyJar';

/** Pilih pos dengan mengetuk toplesnya; tinggi koinnya sisa uangnya (About #275). */
export function PocketPicker({
  options,
  value,
  onChange,
  error,
}: {
  options: readonly SpendOption[];
  value: string | null;
  onChange: (id: string) => void;
  error: string | null;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <fieldset className="min-w-0" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 font-semibold">{t('finance.expense.pocket')}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.5rem),1fr))] gap-1">
        {options.map(({ pocket, own, plan, rest }) => (
          <label
            key={pocket.id}
            className={cn(
              'flex cursor-pointer flex-col items-center rounded-lg border px-1 pt-2 pb-2.5 text-center text-sm transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              value === pocket.id
                ? 'border-primary bg-accent text-accent-foreground'
                : error
                  ? 'border-destructive/50'
                  : 'border-transparent hover:bg-secondary',
            )}
          >
            <input
              type="radio"
              name={`${id}-pocket`}
              value={pocket.id}
              checked={value === pocket.id}
              onChange={() => onChange(pocket.id)}
              className="sr-only"
            />
            <MoneyJar remaining={own} plan={plan} className="block w-16" />
            <span className="mt-1.5 max-w-full font-medium wrap-break-word">
              {rest ? t('finance.pocket.rest', { name: pocket.name }) : pocket.name}
            </span>
            <span
              className={cn('tabular-nums', own < 0 ? 'text-destructive' : 'text-muted-foreground')}
            >
              {formatRupiah(own)}
            </span>
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
