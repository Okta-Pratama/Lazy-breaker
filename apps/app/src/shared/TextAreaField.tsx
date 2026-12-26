import { cn } from '@lazy-breaker/ui';
import { useId, type ComponentProps } from 'react';

/**
 * Isian beberapa baris, dengan label yang selalu terlihat seperti TextField. Kotaknya ikut memanjang
 * selama mengetik, jadi tulisannya tidak pernah tersembunyi di dalam kotak kecil.
 */
export function TextAreaField({
  label,
  hint,
  error,
  rows = 2,
  ...props
}: Omit<ComponentProps<'textarea'>, 'id' | 'className' | 'style'> & {
  label: string;
  hint?: string;
  error?: string | null;
}) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        // `rows` tidak berlaku bila tinggi mengikuti isinya, jadi tinggi awalnya ditulis sendiri.
        style={{ minHeight: `calc(${String(rows)}lh + 1.25rem + 2px)` }}
        className={cn(
          'field-sizing-content resize-none rounded-md border border-input bg-card px-3.5 py-2.5 text-base transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm',
          error &&
            'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15',
        )}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
