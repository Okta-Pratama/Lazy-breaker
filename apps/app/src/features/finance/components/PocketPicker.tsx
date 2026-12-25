import { cn } from '@lazy-breaker/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRupiah } from '../lib/format';
import type { SpendOption } from '../lib/pockets';

/** Pilih pos: satu kotak per pos dengan sisanya, dua kolom di HP supaya semuanya terlihat. */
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
      <legend className="mb-2 text-sm font-medium">{t('finance.expense.pocket')}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] gap-2">
        {options.map(({ pocket, own, rest }) => (
          <label
            key={pocket.id}
            className={cn(
              'flex min-h-14 cursor-pointer flex-col justify-center rounded-md border border-input px-3.5 py-2 text-sm transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              value === pocket.id ? 'border-primary bg-accent' : 'hover:bg-secondary',
              error && 'border-destructive',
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
            <span className="font-medium wrap-break-word">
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
