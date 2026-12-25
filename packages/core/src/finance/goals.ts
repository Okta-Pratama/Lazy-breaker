/** Target tabungan (12 §5): sisa yang perlu dikumpulkan dan kira-kira berapa per bulan. */

export interface GoalPace {
  left: number;
  /** null bila tanpa tanggal, sudah lewat, atau sudah terkumpul. */
  perMonth: number | null;
  /** Tanggalnya sudah lewat dan uangnya belum cukup. */
  late: boolean;
}

/** Dibulatkan ke atas, supaya menyisihkan sebanyak ini tiap bulan pasti cukup. */
const ROUND_TO = 1000;

/** Bulan dari hari ini sampai tanggal itu; bulan yang tidak penuh dihitung satu. */
function monthsUntil(today: string, dueDate: string): number {
  const [y1, m1, d1] = today.split('-').map(Number) as [number, number, number];
  const [y2, m2, d2] = dueDate.split('-').map(Number) as [number, number, number];
  return Math.max(1, (y2 - y1) * 12 + (m2 - m1) + (d2 > d1 ? 1 : 0));
}

export function goalPace(input: {
  target: number;
  saved: number;
  today: string;
  dueDate: string | null;
}): GoalPace {
  const left = Math.max(0, input.target - input.saved);
  const late = left > 0 && input.dueDate !== null && input.dueDate < input.today;
  if (left === 0 || input.dueDate === null || late) return { left, perMonth: null, late };
  const exact = left / monthsUntil(input.today, input.dueDate);
  return { left, perMonth: Math.min(left, Math.ceil(exact / ROUND_TO) * ROUND_TO), late };
}
