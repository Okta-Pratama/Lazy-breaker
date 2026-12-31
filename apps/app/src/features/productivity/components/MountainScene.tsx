import { cn } from '@lazy-breaker/ui';
import { TRAIL_PATH, trailOf } from '../lib/trail';

const PINES = [
  { x: 112, y: 214, scale: 1, soft: false },
  { x: 138, y: 215, scale: 0.75, soft: true },
  { x: 470, y: 212, scale: 0.95, soft: false },
  { x: 497, y: 214, scale: 1.15, soft: true },
];

/**
 * Pendakian di Produktif (About #273): satu titik per tugas hari ini, jalurnya menguning sampai yang
 * terakhir selesai, dan api unggunnya menyala selama timer berjalan. Murni gambar; angkanya sudah
 * tertulis di sampingnya.
 */
export function MountainScene({
  done,
  total,
  camping,
  className,
}: {
  done: number;
  total: number;
  /** Timernya sedang berjalan. */
  camping: boolean;
  className?: string;
}) {
  const { walked, stops } = trailOf(done, total);
  return (
    <svg
      viewBox="60 0 480 226"
      aria-hidden="true"
      className={cn('block h-auto overflow-visible', className)}
    >
      <g className="fill-peak-cloud">
        <path d="M92 62c-9 0-10-12 0-13 1-11 17-13 21-4 9-4 17 1 16 9 8 0 8 8 0 8z" />
        <path d="M448 44c-7 0-8-9 0-10 1-9 14-10 17-3 7-3 14 1 13 7 6 0 6 6 0 6z" />
      </g>
      <path d="M70 210L178 82L300 210Z M372 210L462 96L540 210Z" className="fill-peak-far" />
      <path d="M178 82L152 113l14 8 12-9 13 10 13-9Z" className="fill-peak-snow" opacity="0.8" />
      <path d="M150 210L322 14Q330 6 338 14L512 210Z" className="fill-peak" />
      <path
        d="M322 14Q330 6 338 14L384 66L362 78 346 62 330 80 312 64 292 80 277 65Z"
        className="fill-peak-snow stroke-peak-far"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M60 224C120 176 210 196 270 204S430 180 540 224Z" className="fill-peak-hill" />
      <g fill="none" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
        <path d={TRAIL_PATH} className="stroke-trail" />
        <path
          d={TRAIL_PATH}
          pathLength={1}
          strokeDasharray={`${String(walked)} 1`}
          className={cn(
            'stroke-trail-done transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none',
            // Garis sepanjang nol tetap digambar sebagai titik karena ujungnya bulat.
            walked === 0 && 'opacity-0',
          )}
        />
      </g>
      {stops.map((stop, i) => (
        <circle
          key={i}
          cx={stop.x}
          cy={stop.y}
          r={stop.done ? 8 : 7}
          strokeWidth="2.5"
          className={
            stop.done ? 'fill-trail-done stroke-white' : 'fill-trail-dot stroke-trail-ring'
          }
        />
      ))}
      <path d="M330 32V0" className="stroke-peak-trunk" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M331 1L356 9 331 17Z" className="fill-peak-flag" />
      <path d="M60 226C130 196 250 214 340 212S490 198 540 226Z" className="fill-peak-ground" />
      {PINES.map(({ x, y, scale, soft }) => (
        <g key={x} transform={`translate(${String(x)} ${String(y)}) scale(${String(scale)})`}>
          <path d="M0 0V-9" className="stroke-peak-trunk" strokeWidth="4" />
          <path
            d="M0 -44L14 -20H-14Z M0 -32L17 -7H-17Z"
            className={soft ? 'fill-peak-pine-soft' : 'fill-peak-pine'}
          />
        </g>
      ))}
      <g transform="translate(412 214)">
        <path d="M0 -26L24 0H-24Z" className="fill-peak-tent" />
        <path d="M0 -26L8 0H-8Z" className="fill-peak-tent-dark" />
      </g>
      <g
        className={cn(
          'transition-opacity duration-500 motion-reduce:transition-none',
          !camping && 'opacity-0',
        )}
      >
        <circle cx="372" cy="207" r="15" className="fill-trail-done" opacity="0.28" />
        <path d="M372 192c7 8 8 12 6 16-2 5-10 5-12 0-2-4 2-7 6-16z" className="fill-peak-flag" />
        <path d="M372 201c3 4 4 6 3 8-1 3-5 3-6 0-1-2 1-4 3-8z" className="fill-trail-done" />
        <path
          d="M362 215l20-3M362 212l20 3"
          className="stroke-peak-trunk"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
