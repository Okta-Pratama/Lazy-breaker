import { cn } from '@lazy-breaker/ui';

const LETTERS = [
  [50, 42, -16],
  [44, 60, -6],
  [50, 74, 3],
] as const;

/**
 * Kotak surat di Pemberitahuan (About #269): suratnya menumpuk dan benderanya naik selama ada yang
 * belum dibaca. Murni gambar; jumlahnya sudah tertulis di sampingnya.
 */
export function Mailbox({ full }: { full: boolean }) {
  return (
    <svg
      viewBox="0 0 176 132"
      aria-hidden="true"
      className="h-auto w-44 min-w-32 shrink overflow-visible"
    >
      <path d="M18 126H164" className="stroke-mail-ground" strokeWidth="3" strokeLinecap="round" />
      <rect x="96" y="82" width="12" height="44" className="fill-mail-post" />
      <ellipse cx="102" cy="126" rx="19" ry="5" className="fill-mail-ground" />
      <path d="M62 86V52a24 24 0 0 1 24-24h50a24 24 0 0 1 24 24v34Z" className="fill-mail-box" />
      <path d="M48 86V52a24 24 0 0 1 48 0v34Z" className="fill-mail-mouth" />
      <g
        className={cn('transition-opacity duration-300 motion-reduce:transition-none', {
          'opacity-0': !full,
        })}
      >
        {LETTERS.map(([x, y, turn]) => (
          <g key={y} transform={`translate(${String(x)} ${String(y)}) rotate(${String(turn)})`}>
            <rect
              x="-21"
              y="-14"
              width="42"
              height="28"
              rx="3"
              className="fill-mail-letter stroke-mail-line"
              strokeWidth="2"
            />
            <path
              d="M-20 -12L0 3L20 -12"
              fill="none"
              className="stroke-mail-line"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </g>
      <path d="M48 80h48v6H48Z" className="fill-mail-box" />
      {/* Porosnya digeser sedikit, supaya bendera yang turun tidak keluar dari gambarnya. */}
      <g
        style={{ transformOrigin: '118px 58px' }}
        className={cn(
          'transition-transform duration-500 ease-out motion-reduce:transition-none',
          !full && 'rotate-90',
        )}
      >
        <path d="M118 58V12" className="stroke-mail-flag" strokeWidth="5" strokeLinecap="round" />
        <path d="M118 10h24v15h-24Z" className="fill-mail-flag" />
        <circle cx="118" cy="58" r="5" className="fill-mail-flag" />
      </g>
    </svg>
  );
}
