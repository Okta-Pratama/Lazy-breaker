import { cn } from '@lazy-breaker/ui';
import { Cloud, Pine } from './parts';

function Balloon({ transform, outer, inner }: { transform: string; outer: string; inner: string }) {
  return (
    <g transform={transform}>
      <path d="M0 62C-22 40 -44 24 -44 -8A44 44 0 0 1 44 -8C44 24 22 40 0 62Z" className={outer} />
      <path
        d="M0 62C-10 40 -18 20 -18 -8Q-16 -44 0 -52Q16 -44 18 -8C18 20 10 40 0 62Z"
        className={inner}
      />
      <path d="M-10 58L-7 74M10 58L7 74" strokeWidth="2.5" className="stroke-art-trunk" />
      <rect x="-10" y="72" width="20" height="15" rx="3" className="fill-art-wood" />
    </g>
  );
}

/**
 * Balon udara di atas perbukitan, sampul bawaan profil (About #275). Terpotong dari kiri di layar
 * sempit, jadi balonnya diletakkan di sisi kanan.
 */
export function BalloonScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-400 0 1200 220"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      className={cn('block bg-art-sky', className)}
    >
      <Cloud x={-250} y={70} scale={1.8} />
      <Cloud x={60} y={52} scale={1.4} />
      <Cloud x={345} y={92} scale={1.1} />
      <path d="M-400 176Q-200 96 0 160T330 170T800 140V220H-400Z" className="fill-art-meadow" />
      <path d="M-400 200Q-240 160 -60 192T440 196T800 180V220H-400Z" className="fill-art-leaf" />
      <Pine x={-290} y={194} scale={1.1} />
      <Pine x={-256} y={196} scale={0.8} soft />
      <Pine x={120} y={196} />
      <Pine x={150} y={200} scale={0.75} soft />
      <Pine x={740} y={196} scale={1.1} />
      <Balloon transform="translate(660 72)" outer="fill-art-red" inner="fill-art-sun" />
      <Balloon
        transform="translate(530 64) scale(0.55)"
        outer="fill-art-blue"
        inner="fill-art-white"
      />
    </svg>
  );
}
