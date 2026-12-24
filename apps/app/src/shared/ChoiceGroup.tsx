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
 * - `tabs`: satu bilah untuk tab tampilan di atas daftar; kapsulnya meluncur ke yang dipilih. Di HP
 *   selebar layar, dan bisa digeser bila tidak muat. Judul grupnya hanya untuk pembaca layar.
 * - `subtabs`: bilah yang sama dengan kapsul putih, untuk saringan di bawah `tabs`.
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
  variant?: 'default' | 'tabs' | 'subtabs' | 'list';
  /** Untuk baris pilihannya. */
  className?: string;
}) {
  const { t } = useTranslation();
  if (variant === 'tabs' || variant === 'subtabs') {
    const soft = variant === 'subtabs';
    return <Tabs {...{ name, legend, options, value, onChange, className, soft }} />;
  }
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className={cn('flex gap-2', variant === 'list' ? 'flex-col' : 'flex-wrap', className)}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-11 cursor-pointer items-center border border-input px-4 text-sm font-medium transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              // Label panjang bisa dua baris, dan kapsul setinggi itu terlihat seperti gelembung.
              variant === 'list' ? 'rounded-lg py-2.5 text-left' : 'rounded-full',
              value === option.value
                ? 'border-primary bg-accent font-semibold text-accent-foreground'
                : 'hover:bg-secondary',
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

/**
 * Ujung bilah membulat, sekat di dalamnya tegas. Lengkung kapsulnya ikut berubah selagi meluncur.
 * 18px = setengah tinggi kapsul; angka yang lebih besar membuat perubahannya terlihat melompat.
 */
function Tabs<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  className,
  soft,
}: {
  name: string;
  legend: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  soft: boolean;
}) {
  const { t } = useTranslation();
  const glide = useGlide<HTMLDivElement>(value);
  const index = options.findIndex((option) => option.value === value);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div
        ref={glide}
        className={cn(
          'group/glide relative flex h-11 overflow-x-auto rounded-full bg-secondary p-1 [scrollbar-width:none] sm:inline-flex sm:max-w-full [&::-webkit-scrollbar]:hidden',
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-1 left-0 h-9 w-(--glide-w) translate-x-(--glide-x) rounded-sm duration-350 ease-out group-data-glide-ready/glide:transition-[translate,width,border-radius]',
            soft ? 'bg-card shadow-xs dark:bg-selected' : 'bg-selected',
            index === 0 && 'rounded-l-[18px]',
            index === options.length - 1 && 'rounded-r-[18px]',
          )}
        />
        {options.map((option) => (
          <label
            key={option.value}
            data-glide-item
            data-glide={value === option.value ? '' : undefined}
            className={cn(
              // `before`: bidang sentuhnya setinggi bilah (44px).
              'relative flex h-9 min-w-fit flex-1 cursor-pointer items-center justify-center rounded-sm px-3 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 before:absolute before:inset-x-0 before:-inset-y-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-inset sm:flex-none sm:px-5',
              value !== option.value
                ? 'text-muted-foreground hover:text-foreground'
                : soft
                  ? 'text-foreground'
                  : 'text-selected-foreground',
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
