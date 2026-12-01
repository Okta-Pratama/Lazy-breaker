import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

export interface ChoiceOption<T extends string> {
  value: T;
  /** Kunci i18n, atau teks yang sudah diterjemahkan lewat `label`. */
  labelKey?: string;
  label?: string;
}

/** Grup pilihan berbentuk segmented control; tetap radio asli supaya bisa dipakai keyboard. */
export function ChoiceGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { t } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-11 cursor-pointer items-center rounded-md border px-4 text-sm font-medium transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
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
              className="sr-only"
            />
            {option.label ?? t(option.labelKey ?? '')}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
