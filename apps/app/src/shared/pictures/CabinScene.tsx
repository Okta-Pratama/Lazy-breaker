import { cn } from '@lazy-breaker/ui';
import { Pine } from './parts';

export type CabinDoor = 'closed' | 'open' | 'key';

const CLOUD = 'M0 0c-9 0-10-12 0-13 1-11 17-13 21-4 9-4 17 1 16 9 8 0 8 8 0 8z';

const FLOWERS = [
  { x: 60, y: 560, color: 'fill-art-red' },
  { x: 92, y: 580, color: 'fill-art-sun' },
  { x: 130, y: 556, color: 'fill-art-lilac' },
  { x: 176, y: 588, color: 'fill-art-pink' },
  { x: 240, y: 560, color: 'fill-art-sun' },
  { x: 520, y: 592, color: 'fill-art-red' },
  { x: 560, y: 556, color: 'fill-art-red' },
  { x: 600, y: 584, color: 'fill-art-lilac' },
  { x: 640, y: 560, color: 'fill-art-sun' },
  { x: 676, y: 588, color: 'fill-art-pink' },
];

const WINDOW_BOX = [
  { x: 8, color: 'fill-art-red' },
  { x: 24, color: 'fill-art-lilac' },
  { x: 40, color: 'fill-art-pink' },
  { x: 56, color: 'fill-art-red' },
];

/**
 * Rumah kayu untuk layar di luar aplikasi (About #275). Pintunya tertutup saat masuk, terbuka saat
 * membuat akun, dan kuncinya ada di depan rumah saat lupa kata sandi.
 */
export function CabinScene({
  door,
  viewBox = '0 0 720 620',
  className,
}: {
  door: CabinDoor;
  viewBox?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className={cn('block', className)}
    >
      <g className="fill-art-white" opacity="0.85">
        <path transform="translate(60 300) scale(1.5)" d={CLOUD} />
        <path transform="translate(560 90) scale(1.5)" d={CLOUD} />
      </g>
      <path d="M0 420C90 330 190 350 280 380S520 300 720 390V620H0Z" className="fill-art-meadow" />
      <Pine x={40} y={430} scale={2.2} />
      <Pine x={96} y={440} scale={1.6} soft />
      <Pine x={624} y={410} scale={2.4} />
      <Pine x={684} y={430} scale={1.8} soft />
      <Pine x={560} y={420} scale={1.5} />
      <path d="M0 470C160 420 560 420 720 470V620H0Z" className="fill-art-leaf" />
      <path
        d="M330 478C300 520 420 540 330 620H470C500 560 380 520 400 478Z"
        className="fill-art-cream"
      />

      <path d="M452 250V178H486V280Z" className="fill-art-red-dark" />
      <rect x="446" y="170" width="46" height="13" rx="3" className="fill-art-red-dark" />
      <path
        d="M468 160q-14 -16 2 -30t0 -32"
        fill="none"
        strokeWidth="11"
        strokeLinecap="round"
        opacity="0.8"
        className="stroke-art-white"
      />
      <rect x="208" y="308" width="304" height="172" className="fill-art-wood" />
      <path
        d="M208 334H512M208 362H512M208 390H512M208 418H512M208 446H512"
        strokeWidth="3"
        opacity="0.55"
        className="stroke-art-wood-dark"
      />
      <path d="M360 176L548 318H172Z" className="fill-art-blue" />
      <path d="M360 176L548 318H520L360 198 200 318H172Z" className="fill-art-navy" />
      <circle cx="360" cy="262" r="21" strokeWidth="7" className="fill-art-sun stroke-art-white" />
      <rect x="196" y="470" width="328" height="14" rx="4" className="fill-art-wood-dark" />
      {[218, 440].map((x) => (
        <g key={x} transform={`translate(${String(x)} 352)`}>
          <rect
            width="62"
            height="62"
            rx="4"
            strokeWidth="7"
            className="fill-art-sun stroke-art-white"
          />
          <path d="M31 0v62M0 31h62" strokeWidth="5" className="stroke-art-white" />
          <rect x="-8" y="64" width="78" height="13" rx="3" className="fill-art-trunk" />
          {WINDOW_BOX.map(({ x: cx, color }) => (
            <circle key={cx} cx={cx} cy="60" r="7" className={color} />
          ))}
        </g>
      ))}

      {door === 'open' ? (
        <>
          <rect
            x="324"
            y="356"
            width="72"
            height="116"
            strokeWidth="7"
            className="fill-art-sun stroke-art-white"
          />
          <path d="M324 474L310 620H480L396 474Z" opacity="0.35" className="fill-art-sun" />
          <path d="M324 356L286 372V492L324 474Z" className="fill-art-red" />
          <circle cx="292" cy="430" r="4.5" className="fill-art-sun" />
        </>
      ) : (
        <>
          <rect
            x="324"
            y="356"
            width="72"
            height="116"
            strokeWidth="7"
            className="fill-art-red stroke-art-white"
          />
          <path
            d="M340 372h40v32h-40zM340 416h40v40h-40z"
            fill="none"
            strokeWidth="4"
            className="stroke-art-red-dark"
          />
          <circle cx="384" cy="412" r="5" className="fill-art-sun" />
        </>
      )}
      {[302, 418].map((x) => (
        <g key={x} transform={`translate(${String(x)} 366)`}>
          <circle r="20" opacity="0.22" className="fill-art-sun" />
          <path d="M0 -22v10" strokeWidth="3" className="stroke-art-trunk" />
          <rect
            x="-7"
            y="-12"
            width="14"
            height="20"
            rx="4"
            strokeWidth="3"
            className="fill-art-sun stroke-art-trunk"
          />
        </g>
      ))}
      <rect x="312" y="480" width="96" height="12" rx="4" className="fill-art-trunk" />
      {door === 'key' ? (
        <>
          <circle cx="452" cy="520" r="46" opacity="0.25" className="fill-art-sun" />
          <g
            transform="translate(436 528) rotate(-18)"
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            className="stroke-art-gold"
          >
            <circle r="15" />
            <path d="M15 0H54M42 0v12M54 0v15" />
          </g>
        </>
      ) : null}

      {FLOWERS.map(({ x, y, color }) => (
        <g key={`${String(x)}-${String(y)}`} transform={`translate(${String(x)} ${String(y)})`}>
          <path d="M0 0v-18" strokeWidth="3.5" className="stroke-art-pine" />
          <circle cy="-22" r="7" className={color} />
          <circle cy="-22" r="2.5" className="fill-art-white" />
        </g>
      ))}
      <Pine x={150} y={520} scale={2.1} />
      <Pine x={592} y={512} scale={1.9} soft />
    </svg>
  );
}
