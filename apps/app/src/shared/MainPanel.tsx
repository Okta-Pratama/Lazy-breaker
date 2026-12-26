import { cn, Panel } from '@lazy-breaker/ui';
import type { CSSProperties, ReactNode } from 'react';

/**
 * Satu-satunya bidang gelap di sebuah halaman (gaya-desain §3): satu hal terpenting, keterangannya,
 * dan paling banyak dua tombol. Dengan `label` judulnya angka utama, tanpa itu judulnya kalimat.
 */
export function MainPanel({
  id,
  label,
  title,
  note,
  over = false,
  children,
}: {
  /** Awalan id judulnya. */
  id: string;
  label?: string | undefined;
  title: string;
  note: ReactNode;
  over?: boolean;
  /** Tombol (`size="lg"`), yang utama lebih dulu. */
  children?: ReactNode;
}) {
  // Di huruf besar judulnya mengecil secukupnya: angka tetap sebaris, kalimat turun per kata.
  const chars = label ? title.length : Math.max(...title.split(/\s+/).map((word) => word.length));
  return (
    <Panel
      aria-labelledby={label ? `${id}-label ${id}-now` : `${id}-now`}
      className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-6"
    >
      <div className="@container min-w-0">
        {label ? (
          <p id={`${id}-label`} className="text-sm font-medium text-muted-foreground">
            {label}
          </p>
        ) : null}
        <h2
          id={`${id}-now`}
          style={{ '--figure-chars': chars } as CSSProperties}
          className={cn(
            'main-figure my-1 leading-[1.2] font-semibold tracking-tight text-balance tabular-nums',
            over && 'text-destructive',
          )}
        >
          {title}
        </h2>
        <p className="max-w-[60ch] text-sm text-muted-foreground">{note}</p>
      </div>
      {children ? (
        <div className="mt-6 flex flex-wrap gap-4 max-lg:*:h-auto max-lg:*:min-h-12 max-lg:*:flex-[1_1_7.5rem] max-lg:*:px-2 max-lg:*:py-2 max-lg:*:whitespace-normal">
          {children}
        </div>
      ) : null}
    </Panel>
  );
}
