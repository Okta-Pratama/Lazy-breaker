import { cn, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Satu angka di Ringkasan Hari Ini: namanya, keterangan kecil, dan angkanya di kanan. */
export function SummaryRow({
  to,
  label,
  note,
  value,
  over = false,
}: {
  to: string;
  label: string;
  note?: ReactNode;
  value: string;
  /** Lewat batas: angkanya merah. */
  over?: boolean;
}) {
  return (
    <li className="relative flex flex-wrap items-baseline justify-between gap-x-4 py-3">
      <div className="min-w-0 flex-[1_1_9rem]">
        <Link to={to} className={cn('font-medium', ROW_LINK_CLASS)}>
          {label}
        </Link>
        {note ? <p className="mt-0.5 text-sm text-muted-foreground">{note}</p> : null}
      </div>
      <span className={cn('font-medium tabular-nums', over && 'text-destructive')}>{value}</span>
    </li>
  );
}
