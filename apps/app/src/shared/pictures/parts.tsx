import { useId } from 'react';

/** Bagian yang dipakai berulang oleh gambar-gambar di folder ini. Titik (x, y) = kakinya. */

const at = (x: number, y: number, scale = 1) =>
  `translate(${String(x)} ${String(y)})${scale === 1 ? '' : ` scale(${String(scale)})`}`;

/** Gundukan rumput di kaki gambar. */
export function Ground({ wide = false }: { wide?: boolean }) {
  return (
    <path
      d={wide ? 'M0 130C40 114 160 114 200 130Z' : 'M8 130C45 114 155 114 192 130Z'}
      className="fill-art-leaf"
    />
  );
}

export function Pine({
  x,
  y,
  scale,
  soft = false,
}: {
  x: number;
  y: number;
  scale?: number;
  soft?: boolean;
}) {
  return (
    <g transform={at(x, y, scale)}>
      <path d="M0 0V-9" className="stroke-art-trunk" strokeWidth="4" />
      <path
        d="M0 -44L14 -20H-14Z M0 -32L17 -7H-17Z"
        className={soft ? 'fill-art-pine-soft' : 'fill-art-pine'}
      />
    </g>
  );
}

export function Flower({ x, y, className }: { x: number; y: number; className: string }) {
  return (
    <g transform={at(x, y)}>
      <path d="M0 0V-8" className="stroke-art-pine-soft" strokeWidth="2" />
      <circle cy="-10" r="3.4" className={className} />
    </g>
  );
}

export function Cloud({ x, y, scale }: { x: number; y: number; scale?: number }) {
  return (
    <path
      transform={at(x, y, scale)}
      d="M0 0c-9 0-10-12 0-13 1-11 17-13 21-4 9-4 17 1 16 9 8 0 8 8 0 8z"
      className="fill-art-cloud"
    />
  );
}

export function Coin({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      strokeWidth="2"
      className="fill-(--jar-coin) stroke-(--jar-coin-line)"
    />
  );
}

const GLASS =
  'M28 27H82C95 31 101 40 101 51V104Q101 118 87 118H23Q9 118 9 104V51C9 40 15 31 28 27Z';

/** Toples berisi `rows` baris koin (0 sampai 7). */
export function Jar({
  x = 0,
  y = 0,
  scale,
  rows,
}: {
  x?: number;
  y?: number;
  scale?: number;
  rows: number;
}) {
  const clip = useId();
  return (
    <g transform={at(x, y, scale)}>
      <clipPath id={clip}>
        <path d={GLASS} />
      </clipPath>
      <path d={GLASS} className="fill-(--jar-glass)" />
      <g clipPath={`url(#${clip})`}>
        {Array.from({ length: rows }, (_, row) => {
          const odd = row % 2 === 1;
          return Array.from({ length: odd ? 5 : 6 }, (_, i) => (
            <Coin
              key={`${String(row)}-${String(i)}`}
              x={(odd ? 26 : 18.5) + i * 14.6}
              y={109 - row * 12.5}
              r={7.6}
            />
          ));
        })}
      </g>
      <path d={GLASS} fill="none" strokeWidth="4" className="stroke-(--jar-line)" />
      <path d="M19 56V84" strokeWidth="5" strokeLinecap="round" className="stroke-(--jar-shine)" />
      <rect x="23" y="9" width="64" height="15" rx="4" className="fill-(--jar-lid)" />
    </g>
  );
}
