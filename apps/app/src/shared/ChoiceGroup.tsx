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
 * - `tabs`: satu baris tulisan, yang aktif bergaris biru di bawahnya (tab tampilan di atas
 *   daftar), bisa digeser bila tidak muat. Judul grupnya hanya untuk pembaca layar.
 * - `list`: satu pilihan per baris selebar kolom, untuk label panjang (mis. zona waktu).
 */
export function ChoiceGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  variant = 'default',
  className,
}: {
  name: string;
  legend: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'default' | 'tabs' | 'list';
  /** Untuk baris pilihannya. */
  className?: string;
}) {
  const { t } = useTranslation();
  const tabs = variant === 'tabs';
  return (
    <fieldset className={cn('flex min-w-0 flex-col', !tabs && 'gap-2')}>
      <legend className={tabs ? 'sr-only' : 'mb-2 text-sm font-medium'}>{legend}</legend>
      <div
        className={cn(
          'flex',
          tabs
            ? 'gap-6 overflow-x-auto border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            : variant === 'list'
              ? 'flex-col gap-2'
              : 'flex-wrap gap-2',
          className,
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-11 cursor-pointer items-center transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              tabs
                ? cn(
                    // `before`: kata pendek seperti "Hari" tetap punya bidang sentuh selebar jari.
                    'relative shrink-0 rounded-sm font-semibold whitespace-nowrap before:absolute before:-inset-x-3 before:inset-y-0 has-[:focus-visible]:ring-inset',
                    value === option.value
                      ? 'after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-sky'
                      : 'text-muted-foreground hover:text-foreground',
                  )
                : cn(
                    'rounded-md border px-4 text-sm font-medium',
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
