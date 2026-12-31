import { cn } from '@lazy-breaker/ui';
import { Pencil, type LucideIcon } from 'lucide-react';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { ROW_DATE_CLASS, ROW_SELECT_CLASS, SELECT_CLASS } from './SelectField';

interface RowText {
  label: string;
  icon?: LucideIcon;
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
/** Selebar pilihannya saja, dan turun ke bawah namanya hanya bila tidak muat. */
const PLAIN = 'ml-auto shrink-0';

/**
 * Baris setelan di `<ul className="divide-y border-t">`: nama dan keterangan di kiri, isiannya di
 * kanan. Yang tidak muat turun ke bawah namanya. Untuk sakelar pakai `ListRow` dengan `control`.
 */
export function SettingRow({
  label,
  icon: Icon,
  note,
  error = null,
  plain = false,
  children,
}: RowText & {
  /** Isiannya tanpa kotak: nilainya langsung di ujung baris (About #275). */
  plain?: boolean;
  children: (field: FieldProps) => ReactNode;
}) {
  const id = useId();
  const described = [note ? `${id}-note` : null, error ? `${id}-error` : null].filter(Boolean);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 py-4 lg:py-3">
      {Icon ? (
        <Icon
          aria-hidden="true"
          className="-mr-2.5 size-5 shrink-0 text-muted-foreground"
          strokeWidth={1.75}
        />
      ) : null}
      <div
        className={cn(
          'min-w-0',
          plain ? (Icon ? 'flex-[1_1_4.5rem]' : 'flex-[1_1_7rem]') : 'flex-[1_1_14rem]',
        )}
      >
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
        className: cn(plain ? PLAIN : FIELD, error && 'border-destructive'),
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
    <SettingRow {...text} plain>
      {({ className, ...field }) => (
        <select
          {...field}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(ROW_DATE_CLASS, ROW_SELECT_CLASS, className)}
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
  icon,
  note,
  error = null,
  ...props
}: RowText & Omit<ComponentProps<'input'>, 'id' | 'className'>) {
  return (
    <SettingRow {...{ label, note, error }} {...(icon ? { icon } : {})}>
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
    <SettingRow {...text} plain>
      {({ className, ...field }) => (
        <input
          {...field}
          type="time"
          value={value}
          onChange={(e) => {
            if (/^\d{2}:\d{2}$/.test(e.target.value)) onChange(e.target.value);
          }}
          className={cn(ROW_DATE_CLASS, ROW_SELECT_CLASS, ROW_DATE_CLASS, className)}
        />
      )}
    </SettingRow>
  );
}

/** Tanggal di ujung baris. */
export function DateRow({
  value,
  onChange,
  min,
  max,
  ...text
}: RowText & {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
}) {
  return (
    <SettingRow {...text} plain>
      {({ className, ...field }) => (
        <input
          {...field}
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          className={cn(ROW_DATE_CLASS, ROW_SELECT_CLASS, ROW_DATE_CLASS, className)}
        />
      )}
    </SettingRow>
  );
}

/** Tulisan pendek di ujung baris, mis. nama atau catatan. */
export function TextRow({
  value,
  onChange,
  placeholder,
  maxLength,
  ...text
}: RowText & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <SettingRow {...text} plain>
      {({ id, 'aria-describedby': describedBy, 'aria-invalid': invalid }) => (
        <span className="-my-2 -mr-2 flex min-w-0 flex-[2_1_9rem] items-center rounded-md border border-transparent text-muted-foreground focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15 hover:text-foreground">
          <input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            value={value}
            placeholder={placeholder}
            maxLength={maxLength}
            onChange={(e) => onChange(e.target.value)}
            className="h-11 min-w-0 flex-1 bg-transparent px-2 text-right text-base text-ellipsis outline-none placeholder:text-muted-foreground sm:text-[0.9375rem]"
          />
          <Pencil aria-hidden="true" className="mr-2 size-4 shrink-0" strokeWidth={1.75} />
        </span>
      )}
    </SettingRow>
  );
}
