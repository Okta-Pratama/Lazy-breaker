import { localTimeOf } from '@lazy-breaker/core';

const FULL = 12 * 60;
const [CX, CY] = [100, 112];

function point(degrees: number, radius: number): string {
  const angle = (degrees * Math.PI) / 180;
  const x = CX + radius * Math.sin(angle);
  const y = CY - radius * Math.cos(angle);
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

/**
 * Jam beker di kartu alarm (About #265): jarumnya menunjuk [at], dan lengkung di muka jamnya adalah
 * tidur [sleepMinutes] menit yang berakhir di situ. Murni gambar, semua angkanya tertulis di kartu.
 */
export function AlarmDial({
  at,
  timeZone,
  sleepMinutes = 0,
  className,
}: {
  at: Date;
  timeZone: string;
  sleepMinutes?: number;
  className?: string;
}) {
  const { minutes } = localTimeOf(at, timeZone);
  const hour = ((minutes % FULL) / FULL) * 360;
  const from = hour - (sleepMinutes / FULL) * 360;
  const asleep = sleepMinutes > 0;
  // Lengkung tidur memakai tepi muka jam, jadi jarum dan tandanya masuk sedikit.
  const [mark, minuteHand, hourHand] = asleep ? [44, 36, 27] : [60, 46, 32];
  return (
    <svg aria-hidden="true" viewBox="0 0 200 212" className={className}>
      <g fill="none" stroke="var(--clock-body)" strokeLinecap="round">
        <path d="M56 184 42 204M144 184l14 20" strokeWidth="10" />
        <path d="M100 28V14M88 12h24" strokeWidth="7" />
      </g>
      <g fill="var(--clock-bell)">
        <path d="M22 62A34 34 0 0 1 74 22Z" />
        <path d="M178 62A34 34 0 0 0 126 22Z" />
      </g>
      <circle cx={CX} cy={CY} r="84" fill="var(--clock-body)" />
      <circle cx={CX} cy={CY} r="70" fill="var(--clock-face)" />
      {asleep ? (
        <path
          d={`M${point(from, 58)}A58 58 0 ${sleepMinutes > FULL / 2 ? '1' : '0'} 1 ${point(hour, 58)}`}
          fill="none"
          stroke="var(--clock-sleep)"
          strokeWidth="13"
          strokeLinecap="round"
        />
      ) : null}
      <g strokeLinecap="round" className="stroke-muted-foreground" strokeWidth="3">
        {[0, 90, 180, 270].map((degrees) => (
          <path key={degrees} d={`M${point(degrees, mark)}L${point(degrees, mark - 6)}`} />
        ))}
      </g>
      <g strokeLinecap="round">
        <path
          d={`M${CX} ${CY}L${point((minutes % 60) * 6, minuteHand)}`}
          className="stroke-foreground"
          strokeWidth="6"
        />
        <path d={`M${CX} ${CY}L${point(hour, hourHand)}`} className="stroke-sky" strokeWidth="8" />
      </g>
      <circle cx={CX} cy={CY} r="6" className="fill-foreground" />
    </svg>
  );
}
