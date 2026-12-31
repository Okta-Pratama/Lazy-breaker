import { cn } from '@lazy-breaker/ui';
import { useId, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PictureHead } from '@/shared/PictureHead';
import { useMediaQuery } from '@/shared/use-media-query';
import { formatRupiah, parseRupiah } from '../lib/format';

/**
 * Kepala halaman catat uang: nominalnya isian besar di samping gambar (About #275). Di layar sentuh
 * diisi lewat `Keypad` di bawah, jadi papan ketik HP tidak menutupi separuh layar. Di PC langsung
 * bisa diketik begitu halamannya terbuka.
 */
export function AmountHead({
  title,
  picture,
  description,
  value,
  onChange,
  error,
}: {
  title: string;
  picture: ReactNode;
  description?: ReactNode;
  value: number;
  onChange: (value: number) => void;
  error: string | null;
}) {
  const { t } = useTranslation();
  const typing = useMediaQuery('(pointer: fine)');
  const id = useId();
  const text = value === 0 ? '' : formatRupiah(value);
  return (
    <div>
      <PictureHead
        title={title}
        picture={picture}
        description={description}
        figure={
          <input
            id={id}
            aria-label={t('finance.amount')}
            inputMode={typing ? 'numeric' : 'none'}
            autoComplete="off"
            autoFocus={typing}
            value={text}
            placeholder="Rp0"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => onChange(parseRupiah(e.target.value) ?? 0)}
            // Nominal panjang mengecil secukupnya, supaya tidak pernah terpotong.
            style={{ '--chars': Math.max(text.length, 6) } as CSSProperties}
            className={cn(
              'block w-full rounded-md bg-transparent py-0.5 text-[length:min(2.75rem,calc(100cqi/var(--chars)/0.6))] leading-[1.2] font-semibold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground focus-visible:underline focus-visible:decoration-ring focus-visible:decoration-2 focus-visible:underline-offset-8',
              error && 'text-destructive placeholder:text-destructive',
            )}
          />
        }
      />
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
