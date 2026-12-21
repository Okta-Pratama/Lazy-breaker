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
        'mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-14 text-center',
        className,
      )}
    >
      {Icon ? (
        // Cincin putus-putus = motif "fokus" yang sama dengan kartu sorotan.
        <div className="relative mb-4 mt-2 flex size-16 items-center justify-center rounded-full bg-sand-soft text-foreground before:absolute before:-inset-3 before:rounded-full before:border before:border-dashed before:border-input">
          <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </div>
      ) : null}
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {description ? (
        <p className="text-[15px] text-muted-foreground text-pretty">{description}</p>
      ) : null}
      {highlights && highlights.length > 0 ? (
        <ul className="motif-dots my-2 flex w-full flex-col gap-2.5 rounded-lg border bg-card p-5 text-left text-sm">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-sky"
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
