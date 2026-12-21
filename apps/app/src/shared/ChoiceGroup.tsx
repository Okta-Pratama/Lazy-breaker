import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

export interface ChoiceOption<T extends string> {
  value: T;
  /** Kunci i18n, atau teks yang sudah diterjemahkan lewat `label`. */
  labelKey?: string;
  label?: string;
}

/**
 * Grup pilihan; tetap radio asli supaya bisa dipakai keyboard.
 * - `default`: tombol-tombol dengan judul grup (formulir & pengaturan).
 * - `tabs`: satu baris segmented control tanpa judul terlihat (pengganti tab tampilan di
 *   atas daftar), bisa digeser bila tidak muat. Judul tetap dibacakan pembaca layar.
 * - `list`: satu pilihan per baris selebar kolom, untuk label panjang (mis. zona waktu).
 */
export function ChoiceGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  variant = 'default',
}: {
  name: string;
  legend: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'default' | 'tabs' | 'list';
}) {
  const { t } = useTranslation();
  const tabs = variant === 'tabs';
  return (
    <fieldset className={cn('flex min-w-0 flex-col', !tabs && 'gap-2')}>
      <legend className={tabs ? 'sr-only' : 'mb-2 text-sm font-medium'}>{legend}</legend>
      <div
        className={
          tabs
            ? 'flex w-full gap-1 overflow-x-auto rounded-lg bg-secondary p-1 [scrollbar-width:none] sm:w-auto sm:self-start [&::-webkit-scrollbar]:hidden'
            : variant === 'list'
              ? 'flex flex-col gap-2'
              : 'flex flex-wrap gap-2'
        }
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex cursor-pointer items-center text-sm font-medium transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              tabs
                ? cn(
                    'min-h-10 flex-1 justify-center whitespace-nowrap rounded-md px-3 sm:flex-none sm:px-3.5',
                    value === option.value
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )
                : cn(
                    'min-h-11 rounded-md border px-4',
                    variant === 'list' && 'py-2.5 text-left',
                    value === option.value
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'hover:bg-secondary',
                  ),
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label ?? t(option.labelKey ?? '')}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
