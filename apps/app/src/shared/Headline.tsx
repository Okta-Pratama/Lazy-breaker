import { cn } from '@lazy-breaker/ui';
import type { CSSProperties, ReactNode } from 'react';

/**
 * Isi utama sebuah halaman, langsung di latar tanpa kotak (About #266). Dengan `label` judulnya
 * angka besar, tanpa itu judulnya pertanyaan.
 */
export function Headline({
  id,
  label,
  title,
  note,
  over = false,
  children,
}: {
  id: string;
  label?: string;
  title: string;
  note: string;
  over?: boolean;
  /** Tombol, yang utama lebih dulu. */
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={label ? `${id}-label ${id}` : id}
      className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5"
    >
      <div className="@container min-w-0 flex-[1_1_18rem]">
        {label ? (
          <p id={`${id}-label`} className="text-sm text-muted-foreground">
            {label}
          </p>
        ) : null}
        <h2
          id={id}
          // Angka panjang mengecil secukupnya, supaya selalu sebaris.
          style={{ '--chars': title.length } as CSSProperties}
          className={cn(
            'font-semibold tracking-tight',
            label
              ? 'text-[length:min(3.25rem,calc(100cqi/var(--chars)/0.62))] leading-[1.2] tabular-nums'
              : 'mb-1 text-2xl leading-tight text-balance',
            over && 'text-destructive',
          )}
        >
          {title}
        </h2>
        <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">{note}</p>
      </div>
      {children ? (
        <div className="flex flex-wrap gap-2.5 max-sm:w-full max-sm:*:flex-[1_1_7.5rem] max-sm:*:px-2">
          {children}
        </div>
      ) : null}
    </section>
  );
}
