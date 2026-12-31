import { cn } from '@lazy-breaker/ui';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { clockText } from '../lib/day-line';
import { NARROW_SKY, skyCurve, skySpot, WIDE_SKY, type SkyPath } from '../lib/sky-path';
import { useSunrise } from '../lib/use-landing-motion';
import { Drawing, Strokes } from './Sketch';

/*
 * Ukuran dan letak gambarnya. HP: jalan setapak di gambar (x = 838 dari 1440) jatuh tepat di garis
 * jalan di bawahnya. PC: gambarnya di tengah, dan bukitnya melewati tepi layar.
 */
const SCENE = cn(
  'absolute bottom-0 left-[calc(var(--jejak)-0.582*var(--scene))] h-auto w-(--scene) max-w-none overflow-visible',
  '[--jejak:36px] [--scene:min(266vw,1440px)] sm:[--jejak:48px]',
  'lg:left-[calc(50%-var(--scene)/2)] lg:[--scene:1240px] xl:[--scene:1440px]',
);

const STARS = [
  [800, 200],
  [884, 92],
  [960, 262],
  [1040, 60],
  [1168, 200],
  [1236, 84],
  [1330, 176],
  [1392, 78],
] as const;

/** Setengah hari sebelum menit ini, matahari atau bulan yang sama baru terbit. */
const riseOf = (minutes: number) => minutes - ((((minutes - 360) % 720) + 720) % 720);

function Sky({ minutes, path, className }: { minutes: number; path: SkyPath; className?: string }) {
  const { i18n } = useTranslation();
  const body = useRef<SVGGElement>(null);
  const time = useRef<SVGTextElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const { night, x, y, label } = skySpot(minutes, path);

  useSunrise(sky, {
    from: riseOf(minutes),
    to: minutes,
    // Ditulis langsung ke elemen, karena berubah di tiap bingkai gambar.
    draw: (minute) => {
      const spot = skySpot(minute, path);
      body.current?.style.setProperty('transform', `translate(${spot.x}px, ${spot.y}px)`);
      time.current?.setAttribute('y', String(spot.label));
      if (time.current) time.current.textContent = clockText(minute, i18n.language);
    },
  });

  return (
    <div ref={sky} className={className}>
      <svg viewBox="0 0 1440 690" aria-hidden="true" className={SCENE} strokeLinecap="round">
        {/* Selembar cat air: di HP lebih kecil, karena jalur mataharinya juga lebih sempit. */}
        <path
          d={
            path === WIDE_SKY
              ? 'M700 560C690 60 1180 -10 1440 30S2200 120 2240 560Z'
              : 'M680 560C720 160 960 90 1120 104S1760 200 1900 560Z'
          }
          className={night ? 'fill-(--night)' : 'fill-(--day)'}
        />
        <path
          d={skyCurve(path)}
          fill="none"
          strokeWidth="2.5"
          strokeDasharray="2 11"
          className="stroke-art-blue-soft"
        />
        {night
          ? STARS.map(([cx, cy]) => (
              <circle key={cx} cx={cx} cy={cy} r="3.2" className="fill-art-white" />
            ))
          : null}
        {/* Di belakang matahari, supaya jamnya tidak pernah tertutup awan. */}
        <Strokes name="clouds" />
        <g ref={body} style={{ transform: `translate(${x}px, ${y}px)` }}>
          <Strokes name={night ? 'moon' : 'sun'} />
          <text
            ref={time}
            y={label}
            textAnchor="middle"
            className="fill-art-navy text-[30px] lg:text-[26px]"
          >
            {clockText(minutes, i18n.language)}
          </text>
        </g>
      </svg>
    </div>
  );
}

/**
 * Pembuka: orang yang tidur di ayunan, di bawah langit jam pengunjung sendiri (About #277). Hiasan
 * saja; jam dan sisa harinya tertulis di samping judul.
 */
export function HeroScene({ minutes, className }: { minutes: number; className?: string }) {
  return (
    <div className={cn('pointer-events-none', className)}>
      <Sky minutes={minutes} path={NARROW_SKY} className="lg:hidden" />
      <Sky minutes={minutes} path={WIDE_SKY} className="hidden lg:block" />
      <Drawing name="hills" viewBox="0 0 1440 690" className={SCENE} />
    </div>
  );
}
