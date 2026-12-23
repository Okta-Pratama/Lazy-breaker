import { cn } from '@lazy-breaker/ui';
import type { LucideIcon } from 'lucide-react';

/** Ikon nav dengan "pil" berwarna saat aktif: warna teks saja terlalu tipis bedanya di tema minimalis. */
export function NavIcon({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) {
  return (
    <span
      className={cn(
        'flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200',
        active && 'bg-accent text-accent-foreground',
      )}
    >
      <Icon aria-hidden="true" className="size-5" strokeWidth={active ? 2 : 1.75} />
    </span>
  );
}
