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
        'mx-auto flex max-w-sm flex-col items-center gap-3 px-4 py-12 text-center',
        className,
      )}
    >
      {Icon ? (
        <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </div>
      ) : null}
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      {highlights && highlights.length > 0 ? (
        <ul className="my-1 flex w-full flex-col gap-2 rounded-lg border bg-card p-4 text-left text-sm">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-success"
                strokeWidth={2}
              />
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
