import { cn } from '@lazy-breaker/ui';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '@/shared/use-media-query';
import { formatRupiah, parseRupiah } from '../lib/format';
import { Keypad } from './Keypad';

/**
 * Nominal sebuah catatan uang. Di layar sentuh diisi lewat tombol angka di bawahnya, jadi papan
 * ketik HP tidak ikut menutupi separuh layar. Di PC langsung bisa diketik begitu halamannya terbuka.
 */
export function AmountField({
  value,
  onChange,
  error,
}: {
  value: number;
  onChange: (value: number) => void;
  error: string | null;
}) {
  const { t } = useTranslation();
  const typing = useMediaQuery('(pointer: fine)');
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {t('finance.amount')}
      </label>
      <input
        id={id}
        inputMode={typing ? 'numeric' : 'none'}
        autoComplete="off"
        autoFocus={typing}
        value={value === 0 ? '' : formatRupiah(value)}
        placeholder="Rp0"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(parseRupiah(e.target.value) ?? 0)}
        className={cn(
          'h-14 w-full rounded-md border border-input bg-card px-3.5 text-2xl font-semibold tabular-nums outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15',
          error &&
            'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15',
        )}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      {typing ? null : <Keypad value={value} onChange={onChange} />}
    </div>
  );
}
