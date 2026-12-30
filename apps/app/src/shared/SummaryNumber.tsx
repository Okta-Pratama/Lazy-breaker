import { cn, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { Link } from 'react-router';

/** Satu angka besar di Ringkasan Hari Ini, dengan bilah dan keterangan di bawahnya. Semuanya tautan. */
export function SummaryNumber({
  to,
  label,
  place,
  value,
  part,
  left,
  right,
  over = false,
}: {
  to: string;
  label: string;
  /** Nama halaman yang dibuka. */
  place: string;
  value: string;
  /** Isi bilahnya, 0 sampai 1. */
  part: number;
  left: string;
  right?: string;
  /** Lewat batas: angkanya merah. */
  over?: boolean;
}) {
  return (
    <li className="relative py-5 first:pt-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Link to={to} className={cn('font-semibold', ROW_LINK_CLASS)}>
          {label}
        </Link>
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          {place}
        </span>
      </div>
      <p
        className={cn(
          'mt-1 text-[1.75rem] leading-tight font-semibold tracking-tight tabular-nums',
          over && 'text-destructive',
        )}
      >
        {value}
      </p>
      {/* Pelengkap: angkanya sudah tertulis di atas dan di bawahnya. */}
      <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-sm bg-tick-off">
        <div
          className={cn('h-full rounded-sm', over ? 'bg-destructive' : 'bg-sky')}
          style={{ width: `${Math.min(1, Math.max(0, part)) * 100}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-muted-foreground tabular-nums">
        <span>{left}</span>
        {right ? <span>{right}</span> : null}
      </div>
    </li>
  );
}
