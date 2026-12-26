/**
 * Skor harian 0–100 (05 §5). Komponen tanpa data (mis. belum ada Wake Up/Guard di Fase 4,
 * tidak ada event wajib hari itu) dikeluarkan lalu skor dinormalisasi dari poin yang berlaku,
 * supaya pengguna tidak dihukum karena fitur yang tidak dipakainya.
 */
export const SCORE_WEIGHTS = {
  productive: 45,
  mandatoryEvents: 15,
  prayers: 10,
  sleepOnTime: 10,
  wakeOnTime: 10,
  leisure: 10,
} as const;

export type ScoreKey = keyof typeof SCORE_WEIGHTS;

export interface ScoreInput {
  productive?: { weightedMinutes: number; targetMinutes: number } | null;
  mandatoryEvents?: { done: number; late: number; total: number } | null;
  /**
   * Check-in sholat (hanya bila `prayerCheckins` aktif). `total` = sholat yang sudah lewat
   * waktunya (dari `scheduleScoreParts`); tanpa `total` dianggap 5 (hari penuh).
   */
  prayers?: { done: number; late: number; total?: number } | null;
  sleepOnTime?: boolean | null;
  wakeOnTime?: boolean | null;
  leisure?: { usedMinutes: number; grantedMinutes: number } | null;
}

export interface ScoreComponent {
  key: ScoreKey;
  /** 0–1. */
  ratio: number;
  points: number;
  maxPoints: number;
}

export interface DailyScore {
  /** Bilangan bulat 0–100, atau null bila tidak ada komponen yang berlaku. */
  score: number | null;
  components: ScoreComponent[];
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

function ratios(input: ScoreInput): Partial<Record<ScoreKey, number>> {
  const out: Partial<Record<ScoreKey, number>> = {};
  const { productive, mandatoryEvents, prayers, leisure } = input;
  if (productive && productive.targetMinutes > 0) {
    out.productive = productive.weightedMinutes / productive.targetMinutes;
  }
  if (mandatoryEvents && mandatoryEvents.total > 0) {
    out.mandatoryEvents =
      (mandatoryEvents.done + 0.5 * mandatoryEvents.late) / mandatoryEvents.total;
  }
  const prayerTotal = prayers?.total ?? 5;
  if (prayers && prayerTotal > 0) out.prayers = (prayers.done + 0.5 * prayers.late) / prayerTotal;
  if (typeof input.sleepOnTime === 'boolean') out.sleepOnTime = input.sleepOnTime ? 1 : 0;
  if (typeof input.wakeOnTime === 'boolean') out.wakeOnTime = input.wakeOnTime ? 1 : 0;
  if (leisure) {
    const { usedMinutes: used, grantedMinutes: granted } = leisure;
    if (used <= granted) out.leisure = 1;
    else out.leisure = granted > 0 ? 1 - (used - granted) / granted : 0;
  }
  return out;
}

export function dailyScore(input: ScoreInput): DailyScore {
  const found = ratios(input);
  const components = (Object.keys(SCORE_WEIGHTS) as ScoreKey[]).flatMap((key) => {
    const raw = found[key];
    if (raw === undefined) return [];
    const ratio = clamp01(raw);
    const maxPoints = SCORE_WEIGHTS[key];
    return [{ key, ratio, points: ratio * maxPoints, maxPoints }];
  });
  if (components.length === 0) return { score: null, components };
  const earned = components.reduce((sum, c) => sum + c.points, 0);
  const max = components.reduce((sum, c) => sum + c.maxPoints, 0);
  return { score: Math.round((100 * earned) / max), components };
}

/**
 * Sumbangan tiap bagian ke skor 100. Bagian yang tidak berlaku hari itu membagi porsinya ke yang
 * lain, jadi yang ditulis bukan poin aslinya: `of` berjumlah 100 dan `earned` berjumlah skornya.
 */
export function scoreShares({ score, components }: DailyScore): {
  key: ScoreKey;
  earned: number;
  of: number;
}[] {
  const max = components.reduce((sum, c) => sum + c.maxPoints, 0);
  if (score === null || max === 0) return [];
  const portions = components.map((c) => (100 * c.maxPoints) / max);
  const of = roundTo(100, portions);
  const earned = roundTo(
    score,
    components.map((c, i) => (portions[i] ?? 0) * c.ratio),
    of,
  );
  return components.map((c, i) => ({ key: c.key, earned: earned[i] ?? 0, of: of[i] ?? 0 }));
}

/** Bulatkan sehingga jumlahnya tepat `total`: sisanya ke pecahan terbesar yang belum penuh. */
function roundTo(
  total: number,
  exact: readonly number[],
  most: readonly number[] = exact.map(() => total),
): number[] {
  const whole = exact.map((value, i) => Math.min(Math.floor(value + 1e-9), most[i] ?? total));
  let left = total - whole.reduce((a, b) => a + b, 0);
  const order = exact
    .map((value, i) => ({ i, rest: value - (whole[i] ?? 0) }))
    .sort((a, b) => b.rest - a.rest);
  for (const { i } of order) {
    if (left <= 0) break;
    if ((whole[i] ?? 0) >= (most[i] ?? total)) continue;
    whole[i] = (whole[i] ?? 0) + 1;
    left -= 1;
  }
  return whole;
}
