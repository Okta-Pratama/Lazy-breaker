import { cn } from '@lazy-breaker/ui';
import { Pause, Play } from 'lucide-react';

/** Lingkaran yang garis tepinya terisi sesuai `value` (0 sampai 1), dengan ikon mulai atau jeda. */
export function RingMark({
  box,
  stroke,
  value,
  running,
  className,
}: {
  box: number;
  stroke: number;
  value: number;
  running: boolean;
  className?: string;
}) {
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
    <span
      aria-hidden="true"
      className={cn('relative grid shrink-0 place-items-center text-sky', className)}
      style={{ width: box, height: box }}
    >
      <svg viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 size-full -rotate-90">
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
        className="relative fill-current"
        style={{ width: box / 3, height: box / 3 }}
        strokeWidth={1.75}
      />
    </span>
  );
}

/** Tombol pencatat waktu di baris tugas (About #261, #262). Angkanya wajib tertulis di dekatnya. */
export function TimeRing({
  value,
  running,
  label,
  onClick,
  disabled = false,
}: {
  value: number;
  running: boolean;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="relative z-10 grid shrink-0 place-items-center rounded-full transition-colors outline-none before:absolute before:-inset-1.5 hover:bg-sky/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <RingMark box={32} stroke={3} value={value} running={running} />
    </button>
  );
}
