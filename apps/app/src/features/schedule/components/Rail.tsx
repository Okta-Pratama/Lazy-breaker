import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';

const DOT = {
  now: 'size-3.5 bg-sky',
  plan: 'size-2.5 bg-foreground',
  quiet: 'size-1.5 bg-muted-foreground',
} as const;

/** Sepotong garis alur hari setinggi barisnya, dengan titik sejajar baris pertama judul. */
export function RailMark({
  dot = null,
  end = false,
  className,
}: {
  dot?: keyof typeof DOT | null;
  /** Baris terakhir: garisnya berhenti di titiknya. */
  end?: boolean;
  /** Untuk titiknya, bila judulnya tidak di tepi atas baris. */
  className?: string;
}) {
  return (
    <span aria-hidden="true" className="w-3.5 shrink-0 self-stretch">
      <span className={cn('absolute top-0 ml-1.5 w-0.5 bg-border', end ? 'h-6' : 'bottom-0')} />
      {dot ? (
        <span className={cn('relative flex h-[1.375rem] items-center justify-center', className)}>
          <span className={cn('shrink-0 rounded-full ring-4 ring-background', DOT[dot])} />
        </span>
      ) : null}
    </span>
  );
}

/** Baris alur yang bukan jadwal: panel sekarang, waktu luang, lipatan. Kolomnya sama dengan jadwal. */
export function RailRow({
  lead,
  mark,
  children,
  className,
}: {
  lead?: ReactNode;
  mark?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('relative flex gap-x-3 sm:gap-x-4', className)}>
      <span className="w-12 shrink-0 text-sm whitespace-nowrap tabular-nums">{lead}</span>
      {mark ?? <RailMark />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
