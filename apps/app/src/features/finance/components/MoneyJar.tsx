import { jarRows } from '@lazy-breaker/core';
import { useId } from 'react';

const ROWS = 6;
const GLASS =
  'M28 27H82C95 31 101 40 101 51V104Q101 118 87 118H23Q9 118 9 104V51C9 40 15 31 28 27Z';

/** Toples sebuah pos: tinggi koinnya sisa uangnya. Murni gambar, nominalnya tertulis di bawahnya. */
export function MoneyJar({
  remaining,
  plan,
  className,
}: {
  remaining: number;
  plan: number;
  className?: string;
}) {
  const clip = useId();
  const rows = Array.from({ length: jarRows(remaining, plan, ROWS) }, (_, row) => row);
  return (
    <svg aria-hidden="true" viewBox="0 0 110 121" className={className}>
      <clipPath id={clip}>
        <path d={GLASS} />
      </clipPath>
      <path d={GLASS} fill="var(--jar-glass)" />
      <g
        clipPath={`url(#${clip})`}
        fill="var(--jar-coin)"
        stroke="var(--jar-coin-line)"
        strokeWidth="2"
      >
        {rows.flatMap((row) => {
          // Baris ganjil duduk di sela-sela baris di bawahnya.
          const [count, start] = row % 2 === 0 ? [6, 18.5] : [5, 26];
          return Array.from({ length: count }, (_, i) => (
            <circle
              key={`${String(row)}-${String(i)}`}
              cx={start + i * 14.6}
              cy={109 - row * 12.5}
              r="7.6"
            />
          ));
        })}
      </g>
      <path d={GLASS} fill="none" stroke="var(--jar-line)" strokeWidth="4" />
      <path d="M19 56V84" stroke="var(--jar-shine)" strokeWidth="5" strokeLinecap="round" />
      <rect x="23" y="9" width="64" height="15" rx="4" fill="var(--jar-line)" />
    </svg>
  );
}
