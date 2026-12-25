import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';

/** Kotak centang berbentuk tombol, untuk pilihan yang boleh lebih dari satu. */
export function ToggleChip({
  checked,
  onChange,
  className,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-input px-4 text-sm font-medium transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
        checked ? 'border-primary bg-accent text-accent-foreground' : 'hover:bg-secondary',
        className,
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {children}
    </label>
  );
}
