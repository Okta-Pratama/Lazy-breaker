import { cn } from '@lazy-breaker/ui';
import { Pause, Play } from 'lucide-react';

/** Banyaknya garis: rapat di lingkaran besar, tetap terbaca di yang kecil. */
const SIZES = { sm: { box: 44, ticks: 30 }, lg: { box: 72, ticks: 40 } } as const;

/**
 * Garis ukur yang dilingkarkan jadi tombol pencatat waktu (About #261). Garisnya terisi sesuai
 * `value` (0 sampai 1); angkanya wajib tertulis di dekatnya.
 */
export function TimeRing({
  size,
  value,
  running,
  label,
  onClick,
  disabled = false,
}: {
  size: keyof typeof SIZES;
  value: number;
  running: boolean;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const { box, ticks } = SIZES[size];
  const Icon = running ? Pause : Play;
  const filled = Math.round(Math.min(1, Math.max(0, value)) * ticks);
  const center = box / 2;
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="group relative z-10 grid shrink-0 place-items-center rounded-full transition-colors outline-none hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring"
      style={{ width: box, height: box }}
    >
      <svg aria-hidden="true" viewBox={`0 0 ${box} ${box}`} className="absolute inset-0">
        {Array.from({ length: ticks }, (_, i) => (
          <line
            key={i}
            x1={center}
            x2={center}
            y1={2}
            y2={box * 0.13}
            transform={`rotate(${(i * 360) / ticks} ${center} ${center})`}
            strokeWidth={size === 'lg' ? 2 : 1.5}
            strokeLinecap="round"
            className={cn(
              'transition-colors duration-300',
              i < filled ? 'stroke-sky' : 'stroke-tick-off',
            )}
          />
        ))}
      </svg>
      <Icon
        aria-hidden="true"
        className={cn('relative fill-current', size === 'lg' ? 'size-6' : 'size-3.5')}
        strokeWidth={1.75}
      />
    </button>
  );
}
