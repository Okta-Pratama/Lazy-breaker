import { cn } from '@lazy-breaker/ui';

export interface TrailStep {
  /** Titiknya berselang-seling kiri dan kanan, jadi jalannya berkelok. */
  side: 'left' | 'right';
  first: boolean;
  last: boolean;
  /** Potongan sebelum dan sesudah titiknya sudah dilalui. */
  walkedIn: boolean;
  walkedOut: boolean;
  /** Sedang berlangsung: berbendera. */
  here: boolean;
  /** Waktu sholat: titik kecil. */
  small: boolean;
}

/**
 * Sepotong jalan setapak di samping satu baris jadwal (About #273). Tiap baris menggambar potongannya
 * sendiri supaya tetap tersambung walau tinggi barisnya berbeda-beda. Murni gambar.
 */
export function DayTrail({ step }: { step: TrailStep }) {
  const x = step.side === 'left' ? 14 : 34;
  const line = (walked: boolean) => (walked ? 'stroke-trail-done' : 'stroke-trail-quiet');
  return (
    <span
      aria-hidden="true"
      className="absolute inset-y-0 left-13 hidden w-12 @[17rem]:block print:hidden"
    >
      <svg
        viewBox="0 0 48 100"
        preserveAspectRatio="none"
        fill="none"
        strokeWidth="7"
        className="absolute inset-0 size-full overflow-visible [&>path]:[vector-effect:non-scaling-stroke]"
      >
        {step.first ? null : (
          <path d={`M24 -1Q${String(x)} 22 ${String(x)} 50`} className={line(step.walkedIn)} />
        )}
        {step.last ? null : (
          <path d={`M${String(x)} 50Q${String(x)} 78 24 101`} className={line(step.walkedOut)} />
        )}
      </svg>
      <span
        style={{ left: x }}
        className={cn(
          'absolute top-1/2 -translate-1/2 rounded-full border-[2.5px]',
          step.here
            ? 'size-4 border-background bg-sky'
            : step.walkedIn
              ? 'border-background bg-trail-done'
              : 'border-trail-ring-quiet bg-background',
          !step.here && (step.small ? 'size-3' : 'size-4'),
        )}
      />
      {step.here ? (
        <svg
          viewBox="0 0 28 30"
          style={{ left: x - 2 }}
          className="absolute top-1/2 h-7.5 w-7 -translate-y-[calc(100%+4px)]"
        >
          <path d="M2 30V2" className="stroke-peak-trunk" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M3 1l21 7-21 7z" className="fill-peak-flag" />
        </svg>
      ) : null}
    </span>
  );
}
