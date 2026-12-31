/** Jalur berkelok di gunung, dari kaki sampai puncak. */
const TURNS: readonly [number, number][] = [
  [236, 206],
  [384, 180],
  [268, 150],
  [376, 120],
  [300, 92],
  [346, 64],
  [330, 28],
];
const LEGS = TURNS.slice(1).map(([x, y], i) => {
  const [fromX, fromY] = TURNS[i] ?? [x, y];
  return { fromX, fromY, x, y, length: Math.hypot(x - fromX, y - fromY) };
});
const LENGTH = LEGS.reduce((sum, leg) => sum + leg.length, 0);
/** Titik terakhir sedikit di bawah benderanya, supaya keduanya tidak bertumpuk. */
const LAST_STOP = 0.93;
/** Lebih dari ini titiknya berdempetan; jalurnya sendiri tetap menunjukkan bagiannya. */
const MAX_STOPS = 8;

export const TRAIL_PATH = `M${TURNS.map((turn) => turn.join(' ')).join('L')}`;

function pointAt(fraction: number): { x: number; y: number } {
  let left = fraction * LENGTH;
  for (const leg of LEGS) {
    if (left <= leg.length) {
      const part = left / leg.length;
      return {
        x: leg.fromX + (leg.x - leg.fromX) * part,
        y: leg.fromY + (leg.y - leg.fromY) * part,
      };
    }
    left -= leg.length;
  }
  const [x, y] = TURNS.at(-1) ?? [0, 0];
  return { x, y };
}

export interface Trail {
  /** Bagian jalur yang sudah dilalui, 0 sampai 1. */
  walked: number;
  stops: { x: number; y: number; done: boolean }[];
}

/** Satu titik per tugas; semua selesai berarti jalurnya sampai ke bendera. */
export function trailOf(done: number, total: number): Trail {
  if (total === 0) return { walked: 0, stops: [] };
  const count = Math.min(total, MAX_STOPS);
  const reached = Math.floor((done / total) * count);
  return {
    walked: done >= total ? 1 : (done / total) * LAST_STOP,
    stops: Array.from({ length: count }, (_, i) => ({
      ...pointAt(((i + 1) / count) * LAST_STOP),
      done: i < reached,
    })),
  };
}
