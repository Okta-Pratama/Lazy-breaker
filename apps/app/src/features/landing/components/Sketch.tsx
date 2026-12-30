import { cn } from '@lazy-breaker/ui';
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import art from '../assets/art.json';
import { sketchButton, type Tone } from '../lib/sketch-button';

/*
 * Gambar goresan tangan. Garisnya sudah dihitung sebelumnya (`apps/app/brand/landing/generate.js`),
 * jadi di sini tinggal ditampilkan.
 */

interface Stroke {
  d: string;
  stroke?: string;
  width?: number;
  fill?: string;
  /** Nama goresan yang bergerak, dipakai `paper.css`. */
  part?: string;
}

/** Detik dari goresan pertama sampai goresan terakhir dimulai. */
const STROKE_GAP = 0.6;

/** Sekali terlihat, tetap terlihat: gambarnya tidak digores ulang saat digulir bolak-balik. */
function useSeen(target: RefObject<Element | null>) {
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (seen || !target.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
    });
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [seen, target]);
  return seen;
}

export function Drawing({
  name,
  viewBox,
  className,
  children,
}: {
  name: keyof typeof art;
  viewBox: string;
  className?: string;
  /** Tulisan di dalam gambar, supaya ikut bahasa. */
  children?: ReactNode;
}) {
  const strokes: Stroke[] = art[name];
  const svg = useRef<SVGSVGElement>(null);
  const seen = useSeen(svg);
  return (
    <svg
      ref={svg}
      data-sketch={seen ? 'draw' : 'wait'}
      viewBox={viewBox}
      aria-hidden="true"
      className={cn('block h-auto w-full', className)}
      strokeLinecap="round"
    >
      {strokes.map((path, i) => (
        <path
          key={i}
          data-part={path.part}
          pathLength={1}
          style={{ '--order': (i / strokes.length) * STROKE_GAP } as CSSProperties}
          d={path.d}
          fill={path.fill ?? 'none'}
          stroke={path.stroke ?? 'none'}
          strokeWidth={path.width}
        />
      ))}
      {children}
    </svg>
  );
}

/** Ujung garisnya sengaja saling melewati, seperti kotak yang ditarik tangan satu sisi demi satu sisi. */
const FRAME = {
  button: {
    fill: 'M1 4 L99 2 L98.6 97 L1.6 98 Z',
    line: 'M0 5 C30 2 68 5 100 2 M98.8 0 C99.8 34 98 68 98.8 100 M100 96.5 C66 99 34 95.5 0.6 98 M1.8 100 C0.8 66 2.2 34 0.8 1',
  },
  box: {
    fill: 'M0.4 0.8 L99.6 0.4 L99.4 99.4 L0.5 99.6 Z',
    line: 'M0 1 C30 0.3 68 1.2 100 0.4 M99.6 0 C99.9 34 99.2 68 99.5 100 M100 99.2 C66 99.8 34 99 0.2 99.6 M0.6 100 C0.2 66 0.8 34 0.3 0',
  },
} as const;

/** Bingkai yang melar mengikuti wadahnya. Wadahnya harus `relative isolate`. */
export function SketchFrame({
  shape = 'button',
  tone = 'paper',
}: {
  shape?: keyof typeof FRAME;
  tone?: 'ink' | 'paper';
}) {
  const { fill, line } = FRAME[shape];
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full! overflow-visible"
    >
      <path d={fill} className={tone === 'ink' ? 'fill-primary' : 'fill-card'} />
      <path
        d={line}
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-foreground"
      />
    </svg>
  );
}

/** Garis pemisah yang ditarik tangan. */
export function SketchLine({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 4"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('block h-1 w-full overflow-visible', className)}
    >
      <path
        d="M0 2.4 C22 0.8 41 3.4 63 1.8 S88 2.8 100 1.6"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-tick-off"
      />
    </svg>
  );
}

export function SketchButton({
  tone = 'paper',
  className,
  children,
  ...props
}: ComponentProps<'button'> & { tone?: Tone }) {
  return (
    <button type="button" className={sketchButton(tone, className)} {...props}>
      <SketchFrame tone={tone} />
      {children}
    </button>
  );
}

/** Bekas dilipat: satu sisi gelap, satu sisi terang. */
export function Fold({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="none"
      className={cn('pointer-events-none absolute -z-10 overflow-visible', className)}
    >
      <path
        d={d}
        stroke="rgb(112 78 32 / 0.18)"
        strokeWidth="1.2"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        transform="translate(0 -0.6)"
        stroke="rgb(255 253 245 / 0.7)"
        strokeWidth="1.2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
