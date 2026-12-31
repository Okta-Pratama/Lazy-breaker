import { cn } from '@lazy-breaker/ui';
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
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
  opacity?: number;
  /** Letaknya di dalam gambar. */
  at?: string;
  /** Warna yang digeser sedikit dari garisnya, seperti pensil warna. */
  shift?: number;
  /** Nama goresan yang bergerak, dipakai `paper.css`. */
  part?: string;
}

export type ArtName = keyof typeof art;

const place = ({ at, shift }: Stroke) =>
  [at, shift ? `translate(${shift} ${shift})` : ''].filter(Boolean).join(' ') || undefined;

/** Goresannya saja, untuk ditaruh di dalam gambar lain. */
export function Strokes({ name }: { name: ArtName }) {
  const strokes: Stroke[] = art[name];
  return strokes.map((path, i) => (
    // Letaknya di `g`, karena gerakan di `paper.css` memakai `transform` milik `path`.
    <g key={i} transform={place(path)} opacity={path.opacity}>
      <path
        data-part={path.part}
        pathLength={1}
        style={{ '--order': (i / strokes.length) * STROKE_GAP } as CSSProperties}
        d={path.d}
        fill={path.fill ?? 'none'}
        stroke={path.stroke ?? 'none'}
        strokeWidth={path.width}
      />
    </g>
  ));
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
}: {
  name: ArtName;
  viewBox: string;
  className?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const seen = useSeen(svg);
  return (
    <svg
      ref={svg}
      data-sketch={seen ? 'draw' : 'wait'}
      viewBox={viewBox}
      aria-hidden="true"
      className={cn('block', className)}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Strokes name={name} />
    </svg>
  );
}

/** Ujung garisnya sengaja saling melewati, seperti kotak yang ditarik tangan satu sisi demi satu sisi. */
const FRAME = {
  button: {
    fill: 'M1 4 L99 2 L98.6 97 L1.6 98 Z',
    line: 'M0 5 C30 2 68 5 100 2 M98.8 0 C99.8 34 98 68 98.8 100 M100 96.5 C66 99 34 95.5 0.6 98 M1.8 100 C0.8 66 2.2 34 0.8 1',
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
