import { z } from 'zod';

const count = z.number().int().nonnegative();

/** Siapa yang bisa memakai satu kemampuan. */
export const ASSISTANT_ACCESS = ['off', 'admin', 'all'] as const;
const access = z.enum(ASSISTANT_ACCESS);
export type AssistantAccess = z.infer<typeof access>;

/** Yang diatur admin; berlaku untuk semua pengguna. */
export const assistantLimitsSchema = z.object({
  moneyAccess: access,
  plansAccess: access,
  photosPerDay: count,
  messagesPerDay: count,
  /** Batas biaya per bulan dalam sepersejuta dolar, supaya hitungannya bilangan bulat. */
  monthlyBudgetMicros: count,
});
export type AssistantLimits = z.infer<typeof assistantLimitsSchema>;

/** Batas isian halaman admin; sama dengan CHECK di tabel `assistant_limits`. */
export const LIMIT_RANGES = {
  photosPerDay: { min: 0, max: 50, step: 1 },
  messagesPerDay: { min: 0, max: 200, step: 5 },
  /** Dalam dolar. */
  monthlyBudget: { min: 0, max: 100, step: 1 },
} as const;

/** Sisa jatah pengguna ini (fungsi `assistant_status`). */
export const assistantStatusSchema = z.object({
  /** Ada kemampuan yang dibuka untuk pengguna ini. */
  enabled: z.boolean(),
  /** Mencatat uang dan struk. */
  money: z.boolean(),
  /** Mencatat tugas, jadwal, dan alarm. */
  plans: z.boolean(),
  /** Batas biaya bulan ini sudah tercapai. */
  budgetReached: z.boolean(),
  photosPerDay: count,
  messagesPerDay: count,
  photosUsed: count,
  messagesUsed: count,
});
export type AssistantStatus = z.infer<typeof assistantStatusSchema>;

/**
 * Untuk admin (fungsi `assistant_admin_summary`): pemakaian gabungan tanpa isi maupun nama, dan
 * siapa saja yang jatahnya diatur sendiri.
 */
export const assistantSummarySchema = z.object({
  limits: assistantLimitsSchema,
  people: z.array(
    z.object({ id: z.uuid(), name: z.string(), photosPerDay: count, messagesPerDay: count }),
  ),
  month: z.object({ costMicros: count, photos: count, messages: count, users: count }),
});
export type AssistantSummary = z.infer<typeof assistantSummarySchema>;

export type AssistantRest = 'off' | 'budget' | 'photos' | 'messages';

/** Yang sedang tidak bisa dipakai, dari yang paling luas akibatnya. */
export function assistantRest(status: AssistantStatus): AssistantRest | null {
  if (!status.enabled) return 'off';
  if (status.budgetReached) return 'budget';
  if (status.messagesUsed >= status.messagesPerDay) return 'messages';
  if (status.money && status.photosUsed >= status.photosPerDay) return 'photos';
  return null;
}

export const photosLeft = (s: AssistantStatus) => Math.max(0, s.photosPerDay - s.photosUsed);
export const messagesLeft = (s: AssistantStatus) => Math.max(0, s.messagesPerDay - s.messagesUsed);

/** Bisa mengirim yang ini ke AI sekarang? */
export function canAsk(status: AssistantStatus, photo: boolean): boolean {
  if (!status.enabled || status.budgetReached) return false;
  if (photo) return status.money && photosLeft(status) > 0;
  return messagesLeft(status) > 0;
}
