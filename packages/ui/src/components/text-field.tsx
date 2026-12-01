import { useId, type ComponentProps } from 'react';
import { cn } from '../lib/cn';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  /** Label selalu terlihat; placeholder hanya contoh format. */
  label: string;
  /** Pesan error (tampil di bawah, dihubungkan lewat aria-describedby). */
  error?: string | null;
  hint?: string;
};

export function TextField({ label, error, hint, className, ...props }: TextFieldProps) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(
          'h-11 rounded-md border border-input bg-background px-3 text-base outline-none transition-colors duration-150 placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring sm:text-sm',
          error && 'border-destructive focus-visible:ring-destructive',
        )}
        {...props}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
