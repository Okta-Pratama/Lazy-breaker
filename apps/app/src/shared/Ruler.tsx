import { gauge } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';

export interface RulerTick {
  height: number;
  /** Kelas warna, mis. `bg-tick`. */
  className: string;
}

export interface RulerLabel {
  /** 0 = kiri, 1 = kanan. */
  at: number;
  text: string;
}

/** Lama semua garis terisi dari kiri; bersama gerak garis terakhir tetap di bawah 250 md. */
const FILL_MS = 120;
/** Garis selebar 2px, jadi titik tengahnya bergeser 1px dari tepi. */
const position = (at: number) => `calc(1px + ${at} * (100% - 2px))`;

/**
 * Deretan garis selebar tempatnya, dengan jarum "sekarang", tanda batas, dan label di bawahnya
 * (gaya-desain §4). Hanya pelengkap untuk mata: angkanya wajib tertulis di dekatnya, jadi pembaca
 * layar melewati gambar ini.
 */
export function Ruler({
  ticks,
  needle = null,
  needleLabel,
  limit = null,
  labels = [],
}: {
  ticks: readonly RulerTick[];
  needle?: number | null;
  needleLabel?: string;
  limit?: number | null;
  labels?: readonly RulerLabel[];
}) {
  const height = Math.max(...ticks.map((tick) => tick.height));
  return (
    <div
      aria-hidden="true"
      className={cn('select-none', needle !== null && (needleLabel ? 'pt-11' : 'pt-4'))}
    >
      <div className="relative flex items-end justify-between" style={{ height }}>
        {ticks.map((tick, i) => (
          <span
            key={i}
            className={cn('w-0.5 shrink-0 animate-tick', tick.className)}
            style={{
              height: tick.height,
              animationDelay: `${Math.round((i / ticks.length) * FILL_MS)}ms`,
            }}
          />
        ))}
        {limit === null ? null : (
          <span
            className="absolute -inset-y-[5px] w-0.5 -translate-x-1/2 bg-foreground"
            style={{ left: position(limit) }}
          />
        )}
        {needle === null ? null : (
          <span
            className="absolute -top-3 -bottom-0.5 w-[3px] -translate-x-1/2"
            style={{ left: position(needle) }}
          >
            <span className="absolute inset-0 animate-needle bg-sky before:absolute before:top-0 before:left-1/2 before:size-2.5 before:-translate-1/2 before:rounded-full before:bg-sky">
              {needleLabel ? (
                <span className="absolute bottom-[calc(100%+0.6875rem)] left-1/2 -translate-x-1/2 text-sm leading-none font-semibold whitespace-nowrap text-sky tabular-nums">
                  {needleLabel}
                </span>
              ) : null}
            </span>
          </span>
        )}
      </div>
      {labels.length > 0 ? (
        // `4.2vw`: huruf yang dibesarkan pengguna berhenti membesar sebelum jamnya bertumpuk.
        <div className="relative mt-2 h-[1.4em] text-[min(0.875rem,4.2vw)] leading-[1.4] text-muted-foreground tabular-nums">
          {labels.map(({ at, text }) => (
            <span
              key={at}
              className={cn(
                'absolute top-0 whitespace-nowrap',
                at > 0 && at < 1 && '-translate-x-1/2',
                at >= 1 && 'right-0',
              )}
              style={at >= 1 ? undefined : { left: at <= 0 ? 0 : position(at) }}
            >
              {text}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const GAUGE_TICKS = 28;
const GAUGE_COLOR = { on: 'bg-tick', off: 'bg-tick-off', over: 'bg-destructive' } as const;

/** Takaran kecil: nama, angkanya, lalu garis sepanjang angka itu dari batasnya. */
export function Gauge({
  label,
  text,
  value,
  limit,
  over = value > limit,
  children,
}: {
  label: ReactNode;
  /** Angka yang dibaca: "1 jam 58 mnt dari 3 jam", "Sisa Rp971.000". */
  text: string;
  value: number;
  limit: number;
  over?: boolean;
  /** Keterangan kecil di bawah garis. */
  children?: ReactNode;
}) {
  const { ticks, limitIndex } = gauge(value, limit, GAUGE_TICKS);
  return (
    <div className="relative py-3 lg:py-2">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-medium">{label}</span>
        <span
          className={cn(
            'text-sm text-muted-foreground tabular-nums',
            over && 'font-medium text-destructive',
          )}
        >
          {text}
        </span>
      </div>
      <Ruler
        ticks={ticks.map((kind) => ({ height: 12, className: GAUGE_COLOR[kind] }))}
        limit={limitIndex ? (limitIndex - 0.5) / (GAUGE_TICKS - 1) : null}
      />
      {children ? <div className="mt-2 text-sm text-muted-foreground">{children}</div> : null}
    </div>
  );
}
