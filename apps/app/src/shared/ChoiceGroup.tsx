import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useGlide } from './use-glide';

export interface ChoiceOption<T extends string> {
  value: T;
  /** Kunci i18n, atau teks yang sudah diterjemahkan lewat `label`. */
  labelKey?: string;
  label?: string;
}

/**
 * Grup pilihan; tetap radio asli supaya bisa dipakai keyboard.
 * - `default`: tombol-tombol dengan judul grup (formulir & pengaturan).
 * - `tabs`: satu bilah untuk tab dan saringan di atas daftar; penandanya meluncur ke yang dipilih. Di
 *   HP selebar layar; yang tidak muat turun jadi dua baris dulu, baru bisa digeser. Judulnya hanya
 *   untuk pembaca layar.
 * - `row`: baris setelan: nama di kiri, tombolnya di kanan (lihat `SettingRow`).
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
  onClear,
}: {
  name: string;
  legend: string;
  options: ChoiceOption<T>[];
  /** `null` = belum ada yang dipilih. */
  value: T | null;
  onChange: (value: T) => void;
  variant?: 'default' | 'tabs' | 'list' | 'row';
  /** Untuk pilihan opsional: menekan yang sudah terpilih mengosongkannya. */
  onClear?: () => void;
  /** Untuk baris pilihannya. */
  className?: string;
}) {
  const { t } = useTranslation();
  if (variant === 'tabs' && value !== null) {
    return <Tabs {...{ name, legend, options, value, onChange, className }} />;
  }
  return (
    <fieldset
      className={cn(
        'flex min-w-0',
        variant === 'row'
          ? 'flex-wrap items-center justify-between gap-x-6 gap-y-2.5'
          : 'flex-col gap-2',
      )}
    >
      {/* `legend` tidak ikut tata letak flex, jadi di barisnya nama yang terlihat ditulis terpisah. */}
      <legend className={variant === 'row' ? 'sr-only' : 'mb-2 text-sm font-medium'}>
        {legend}
      </legend>
      {variant === 'row' ? (
        <span aria-hidden="true" className="leading-snug font-medium">
          {legend}
        </span>
      ) : null}
      <div className={cn('flex gap-2', variant === 'list' ? 'flex-col' : 'flex-wrap', className)}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-11 cursor-pointer items-center rounded-md border border-input px-4 text-sm font-medium transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              variant === 'list' && 'py-2.5 text-left',
              value === option.value
                ? 'border-primary bg-accent text-accent-foreground'
                : 'hover:bg-secondary',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              onClick={value === option.value ? onClear : undefined}
              className="sr-only"
            />
            {option.label ?? t(option.labelKey ?? '')}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Tabs<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  className,
}: {
  name: string;
  legend: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const glide = useGlide<HTMLDivElement>(value);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div
        ref={glide}
        className={cn(
          'group/glide relative flex h-11 overflow-x-auto rounded-md bg-secondary p-1 [scrollbar-width:none] sm:inline-flex sm:max-w-full [&::-webkit-scrollbar]:hidden',
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="absolute top-1 left-0 h-9 w-(--glide-w) translate-x-(--glide-x) rounded-[6px] bg-card shadow-xs duration-350 ease-out group-data-glide-ready/glide:transition-[translate,width] dark:bg-input"
        />
        {options.map((option) => (
          <label
            key={option.value}
            data-glide-item
            data-glide={value === option.value ? '' : undefined}
            className={cn(
              // `before`: bidang sentuhnya setinggi bilah (44px).
              'relative flex h-9 min-w-min flex-1 cursor-pointer items-center justify-center rounded-[6px] px-3 text-center text-sm leading-tight font-medium transition-colors duration-200 before:absolute before:inset-x-0 before:-inset-y-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-inset sm:flex-none sm:px-5',
              value === option.value
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground',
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
