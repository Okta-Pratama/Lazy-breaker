import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  /** Label selalu terlihat; placeholder hanya contoh format. */
  label: string;
  /** Pesan error (tampil di bawah, dihubungkan lewat aria-describedby). */
  error?: string | null;
  hint?: string;
  /** Untuk kotak isiannya saja, mis. lebar pendek dengan penjelasan yang tetap selebar kolom. */
  inputClassName?: string;
  /** Tombol di dalam kolom, sisi kanan (mis. lihat kata sandi). */
  trailing?: ReactNode;
};

export function TextField({
  label,
  error,
  hint,
  trailing,
  className,
  inputClassName,
  ...props
}: TextFieldProps) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative flex flex-col">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            // `w-full`: tanpa ini lebar bawaan isian mendorong baris melebihi layar sempit (T6).
            'h-11 w-full rounded-md border border-input bg-card px-3.5 text-base outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-[15px]',
            trailing ? 'pr-12' : null,
            error &&
              'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15',
            inputClassName,
          )}
          {...props}
        />
        {trailing ? <div className="absolute inset-y-0 right-0">{trailing}</div> : null}
      </div>
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-[13px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-[13px] font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
