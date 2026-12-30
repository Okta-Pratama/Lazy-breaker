import { cn } from '@lazy-breaker/ui';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { SELECT_CLASS } from './SelectField';

interface RowText {
  label: string;
  note?: ReactNode;
  error?: string | null;
}

/** Yang menghubungkan isian dengan nama dan keterangannya. */
interface FieldProps {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
  className: string;
}

// `!`: kotak pilih di `theme.css` punya `max-width` sendiri di luar layer Tailwind.
const FIELD = 'min-w-0 flex-[1_1_17.5rem] sm:max-w-70!';

/**
 * Baris setelan di `<ul className="divide-y border-t">`: nama dan keterangan di kiri, isiannya di
 * kanan. Yang tidak muat turun ke bawah namanya. Untuk sakelar pakai `ListRow` dengan `control`.
 */
export function SettingRow({
  label,
  note,
  error = null,
  children,
}: RowText & { children: (field: FieldProps) => ReactNode }) {
  const id = useId();
  const described = [note ? `${id}-note` : null, error ? `${id}-error` : null].filter(Boolean);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 py-4 lg:py-3">
      <div className="min-w-0 flex-[1_1_14rem]">
        <label htmlFor={id} className="leading-snug font-medium">
          {label}
        </label>
        {note ? (
          <p id={`${id}-note`} className="mt-1 text-sm text-muted-foreground">
            {note}
          </p>
        ) : null}
        {error ? (
          <p id={`${id}-error`} className="mt-1 text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      {children({
        id,
        'aria-describedby': described.join(' ') || undefined,
        'aria-invalid': error ? true : undefined,
        className: cn(FIELD, error && 'border-destructive'),
      })}
    </li>
  );
}

/** Setelan yang dipilih dari daftar. */
export function SelectRow({
  value,
  onChange,
  children,
  ...text
}: RowText & { value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <SettingRow {...text}>
      {({ className, ...field }) => (
        <select
          {...field}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(SELECT_CLASS, className)}
        >
          {children}
        </select>
      )}
    </SettingRow>
  );
}

/** Setelan yang diketik. */
export function InputRow({
  label,
  note,
  error = null,
  ...props
}: RowText & Omit<ComponentProps<'input'>, 'id' | 'className'>) {
  return (
    <SettingRow {...{ label, note, error }}>
      {({ className, ...field }) => (
        <input {...props} {...field} className={cn(SELECT_CLASS, className)} />
      )}
    </SettingRow>
  );
}

/** Setelan jam. Isian yang sedang dikosongkan tidak disimpan. */
export function TimeRow({
  value,
  onChange,
  ...text
}: RowText & { value: string; onChange: (value: string) => void }) {
  return (
    <InputRow
      {...text}
      type="time"
      value={value}
      onChange={(e) => {
        if (/^\d{2}:\d{2}$/.test(e.target.value)) onChange(e.target.value);
      }}
    />
  );
}
