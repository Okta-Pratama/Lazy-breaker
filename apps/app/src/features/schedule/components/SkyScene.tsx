import { skyAt } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';

const CLOUD = 'M9 30C0 30-3 17 7 15 9 4 26 1 32 11c9-5 20 1 18 10 9 1 8 9 0 9z';
/** Letak bintang dalam persen jalur bulan. */
const STARS = [
  [4, 0],
  [18, 62],
  [31, 8],
  [44, 84],
  [70, 66],
  [84, 6],
  [97, 48],
] as const;

/**
 * Pemandangan di belakang kegiatan yang sedang berjalan (About #262): matahari atau bulan berada di
 * tempat yang sesuai dengan jamnya. Murni gambar; jamnya sendiri tertulis di atasnya. Jalurnya hanya
 * di bidang yang tidak ditempati tulisan: di bawahnya saat sempit, di sampingnya saat lebar.
 */
export function SkyScene({ minutes }: { minutes: number }) {
  const { phase, x, height } = skyAt(minutes);
  const night = phase === 'night';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-[10%] bottom-10 h-13 @2xl:top-13 @2xl:right-[17%] @2xl:left-[46%] @2xl:h-auto">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <path
            d="M0 100Q50 -100 100 100"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeDasharray="2 7"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity="0.7"
          />
        </svg>
        {night
          ? STARS.map(([left, top]) => (
              <span
                key={left}
                className="absolute size-[3px] rounded-full bg-white/80"
                style={{ left: `${left}%`, top: `${top}%` }}
              />
            ))
          : null}
        <span
          className="absolute -translate-1/2 transition-[left,top] duration-1000"
          style={{ left: `${x * 100}%`, top: `${(1 - height) * 100}%` }}
        >
          {night ? (
            <svg viewBox="0 0 48 48" className="size-9 @2xl:size-13">
              <path d="M31 1A24 24 0 1 0 47 31 19 19 0 0 1 31 1z" fill="var(--scene-sun)" />
            </svg>
          ) : (
            <span className="block size-9 rounded-full bg-(--scene-sun) ring-8 ring-(--scene-halo) @2xl:size-13 @2xl:ring-[14px]" />
          )}
        </span>
        {night ? null : (
          <>
            <Cloud className="-top-1 left-[3%] w-11 @2xl:top-0 @2xl:left-[72%] @2xl:w-16" />
            <Cloud className="-top-3 left-[80%] w-9 opacity-75 [animation-delay:-9s] @2xl:top-[8%] @2xl:left-[2%] @2xl:w-11" />
          </>
        )}
      </div>
      <svg
        viewBox="0 0 800 90"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-18 w-full"
      >
        <path d="M0 24C120 4 200 14 330 36S600 28 800 12V90H0z" fill="var(--scene-far)" />
        <path
          d="M0 40C90 54 170 72 270 60S430 30 530 44 690 74 800 52V90H0z"
          fill="var(--scene-mid)"
        />
        <path d="M150 90C280 78 380 66 480 66S640 80 720 90z" fill="var(--scene-near)" />
      </svg>
      <Trees />
    </div>
  );
}

/** Pohon di bukit kanan, terpisah dari bukitnya supaya tidak ikut melebar. */
function Trees() {
  return (
    <svg viewBox="0 0 84 44" className="absolute right-[7%] bottom-3 w-17 @2xl:w-24">
      <path
        d="M14 32v9M40 27v14M66 33v8"
        stroke="var(--scene-trunk)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g fill="var(--scene-tree)">
        <path d="M14 12 24 34H4z" />
        <path d="M40 2 53 31H27z" />
        <circle cx="66" cy="25" r="10" />
      </g>
    </svg>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 57 30" className={cn('absolute animate-cloud', className)}>
      <path d={CLOUD} fill="var(--scene-light)" opacity="0.85" />
    </svg>
  );
}
