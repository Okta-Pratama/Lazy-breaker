import { Check, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';

export interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  /** 2–3 hal yang bisa dilakukan di fitur ini, supaya pengguna baru langsung paham manfaatnya. */
  highlights?: readonly string[];
  /** Konten tambahan di bawah aksi (mis. badge fase). */
  children?: ReactNode;
  className?: string;
}

/** Keadaan kosong: satu pesan jelas + satu aksi (09 §7). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  highlights,
  children,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-14 text-center',
        className,
      )}
    >
      {Icon ? (
        <div className="flex size-14 items-center justify-center rounded-full bg-secondary">
          <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </div>
      ) : null}
      <div>
        <h2 className="text-lg font-bold tracking-tight text-balance">{title}</h2>
        {description ? (
          <p className="mt-1 text-[15px] text-pretty text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {highlights && highlights.length > 0 ? (
        <ul className="w-full divide-y border-y text-left text-sm">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2 py-4">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {action ? (
        action.href ? (
          <Button asChild>
            <a href={action.href}>{action.label}</a>
          </Button>
        ) : (
          <Button onClick={action.onClick} disabled={action.disabled}>
            {action.label}
          </Button>
        )
      ) : null}
      {children}
    </div>
  );
}
