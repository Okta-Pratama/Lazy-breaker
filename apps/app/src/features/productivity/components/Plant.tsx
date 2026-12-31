import { PLANT_BASE as BASE, PLANT_ROOM } from '../lib/plant-size';

const SOIL = 5;
const HEIGHT = BASE + SOIL;
/** Warna bunganya bergiliran tiap hari; murni hiasan, tidak berarti apa-apa. */
const PETAL_COLORS = ['var(--petal-1)', 'var(--petal-2)', 'var(--petal-3)', 'var(--petal-4)'];
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

/** Daun dari batang di (x, y), sepanjang `size`; `side` 1 ke kanan, -1 ke kiri. */
function leaf(x: number, y: number, side: number, size: number): string {
  const w = side * size;
  return `M${String(x)} ${String(y)}c${String(w * 0.25)} ${String(-size * 0.62)} ${String(w * 0.85)} ${String(-size * 0.62)} ${String(w)} ${String(-size * 0.42)}c${String(-w * 0.12)} ${String(size * 0.5)} ${String(-w * 0.6)} ${String(size * 0.62)} ${String(-w)} ${String(size * 0.42)}Z`;
}

/**
 * Tanaman satu hari (About #268): tingginya lama fokus, bunganya target yang tercapai. Murni gambar;
 * angkanya dibacakan di tempat lain.
 */
export function Plant({
  height,
  bloom,
  wide,
  index,
}: {
  /** 0 sampai 1; 0 = hanya tanahnya. */
  height: number;
  bloom: boolean;
  wide: boolean;
  /** Urutan harinya: arah lenggoknya berselang-seling, dan tumbuhnya bergiliran. */
  index: number;
}) {
  const [width, size, petal] = wide ? [120, 34, 10] : [40, 17, 6.5];
  const middle = width / 2;
  const side = index % 2 === 0 ? 1 : -1;
  const top = BASE - height * PLANT_ROOM;
  const sway = (y: number) => middle - side * Math.sin((BASE - y) / 38) * 2.6;

  const stem = [`M${String(middle)} ${String(BASE)}`];
  for (let y = BASE - 6; y > top; y -= 6) stem.push(`L${String(sway(y))} ${String(y)}`);
  stem.push(`L${String(sway(top))} ${String(top)}`);

  // Makin ke atas daunnya makin kecil, dan pucuknya dibiarkan bebas.
  const leaves: string[] = [];
  for (let y = BASE - 18; y > top + 15; y -= 23) {
    const at = leaves.length;
    leaves.push(leaf(sway(y), y, at % 2 === 0 ? side : -side, size * Math.max(0.5, 1 - at * 0.09)));
  }
  const tip = sway(top);
  if (!bloom) leaves.push(leaf(tip, top + 3, 1, size * 0.62), leaf(tip, top + 3, -1, size * 0.62));

  return (
    <svg
      aria-hidden="true"
      data-plant={height === 0 ? 'empty' : bloom ? 'bloom' : 'leaf'}
      viewBox={`0 0 ${String(width)} ${String(HEIGHT)}`}
      width={width}
      height={HEIGHT}
      className="shrink-0"
    >
      {height > 0 ? (
        <g
          className="animate-grow"
          style={{
            transformOrigin: `${String(middle)}px ${String(BASE)}px`,
            animationDelay: `${String(index * 50)}ms`,
          }}
        >
          <path
            d={stem.join('')}
            fill="none"
            stroke="var(--plant-stem)"
            strokeWidth={wide ? 4 : 3}
            strokeLinecap="round"
          />
          <path d={leaves.join('')} fill="var(--plant-leaf)" />
          {bloom ? (
            <>
              <g fill={PETAL_COLORS[index % PETAL_COLORS.length]}>
                {PETALS.map((turn) => (
                  <ellipse
                    key={turn}
                    cx={tip + petal * 1.25}
                    cy={top}
                    rx={petal}
                    ry={petal * 0.62}
                    transform={`rotate(${String(turn)} ${String(tip)} ${String(top)})`}
                  />
                ))}
              </g>
              <circle cx={tip} cy={top} r={petal * 0.72} fill="var(--plant-heart)" />
            </>
          ) : null}
        </g>
      ) : null}
      <ellipse cx={middle} cy={BASE} rx={size * 0.5} ry={SOIL} fill="var(--plant-ground)" />
    </svg>
  );
}
