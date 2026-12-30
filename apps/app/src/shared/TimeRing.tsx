import { Pause, Play } from 'lucide-react';

const SIZES = { sm: { box: 42, stroke: 3.5 }, lg: { box: 72, stroke: 5 } } as const;

/**
 * Tombol pencatat waktu berbentuk lingkaran (About #261, #262). Garis tepinya terisi sesuai `value`
 * (0 sampai 1); angkanya wajib tertulis di dekatnya.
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
  const { box, stroke } = SIZES[size];
  const Icon = running ? Pause : Play;
  const filled = Math.min(1, Math.max(0, value));
  const circle = {
    cx: box / 2,
    cy: box / 2,
    r: (box - stroke) / 2,
    fill: 'none',
    strokeWidth: stroke,
  };
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="relative z-10 grid shrink-0 place-items-center rounded-full text-sky transition-colors outline-none before:absolute before:-inset-1 hover:bg-sky/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      style={{ width: box, height: box }}
    >
      <svg aria-hidden="true" viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 -rotate-90">
        <circle {...circle} className="stroke-tick-off" />
        {/* Ujung bulatnya tetap tampak sebagai titik walau panjangnya nol, jadi baru digambar bila terisi. */}
        {filled > 0 ? (
          <circle
            {...circle}
            pathLength={100}
            strokeDasharray={`${filled * 100} 100`}
            strokeLinecap="round"
            className="stroke-sky transition-[stroke-dasharray] duration-700"
          />
        ) : null}
      </svg>
      <Icon
        aria-hidden="true"
        className={
          size === 'lg' ? 'relative size-6 fill-current' : 'relative size-3.5 fill-current'
        }
        strokeWidth={1.75}
      />
    </button>
  );
}
