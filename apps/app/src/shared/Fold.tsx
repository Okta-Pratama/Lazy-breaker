import { cn } from '@lazy-breaker/ui';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

/** Baris yang membuka isi di bawahnya. Panahnya sama di semua halaman (T70). */
export function Fold({
  open,
  onToggle,
  controls,
  children,
  className,
}: {
  open: boolean;
  onToggle: () => void;
  /** Id isi yang dibuka, bila isinya selalu ada di halaman. */
  controls?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className={cn(
        'flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
        className,
      )}
    >
      <span className="min-w-0 flex-1">{children}</span>
      <ChevronDown
        aria-hidden="true"
        className={cn('size-[18px] shrink-0 transition-transform', open && 'rotate-180')}
        strokeWidth={1.75}
      />
    </button>
  );
}
