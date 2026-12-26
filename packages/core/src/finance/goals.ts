/** Target tabungan (12 §5): sisa yang perlu dikumpulkan dan kira-kira berapa per bulan. */
import type { FinanceGoalRow } from '../schemas';

/**
 * Target yang masih menerima uang, dan target yang uangnya tetap di sana. Target tercapai berarti
 * uangnya sudah dipakai (laptopnya sudah dibeli): tidak diisi lagi, dan menghapusnya tidak
 * mengembalikan uang. Menghapus yang belum tercapai mengembalikannya ke pos asal.
 */
export function goalIds(goals: readonly Pick<FinanceGoalRow, 'id' | 'is_done' | 'deleted_at'>[]): {
  activeGoalIds: Set<string>;
  keptGoalIds: Set<string>;
} {
  const ids = (list: typeof goals) => new Set(list.map((g) => g.id));
  return {
    activeGoalIds: ids(goals.filter((g) => g.deleted_at === null && !g.is_done)),
    keptGoalIds: ids(goals.filter((g) => g.deleted_at === null || g.is_done)),
  };
}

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
