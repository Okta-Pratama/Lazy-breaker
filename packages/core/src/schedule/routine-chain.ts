import type { EventRow } from './occurrences';

export interface ChainStepInput {
  title: string;
  durationMinutes: number;
}

/** Kolom baris langkah yang dibuat dari editor (tanpa kolom milik sync: user_id, waktu). */
export type ChainStepRow = Pick<
  EventRow,
  | 'id'
  | 'kind'
  | 'title'
  | 'category'
  | 'timezone'
  | 'start_date'
  | 'start_time'
  | 'duration_minutes'
  | 'rrule'
  | 'anchor_event_id'
  | 'anchor_offset_minutes'
  | 'chain_order'
  | 'priority'
  | 'guard_mode'
  | 'reminder_offsets'
>;

/**
 * Offset tiap langkah terhadap mulai event utama: langkah terakhir selesai tepat saat event mulai,
 * jadi offset = −(durasi langkah itu + semua langkah sesudahnya). Mandi 15 · Sarapan 20 · Berangkat 30
 * → −65, −50, −30.
 */
export function computeChainOffsets(steps: readonly ChainStepInput[]): number[] {
  const offsets: number[] = new Array<number>(steps.length);
  let total = 0;
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const minutes = steps[i]?.durationMinutes ?? 0;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
      throw new RangeError('durasi langkah 1–1440 menit');
    total += minutes;
    offsets[i] = -total;
  }
  return offsets;
}

/** Baris `events.kind = 'step'` untuk seluruh rangkaian; urutan langkah = urutan input. */
export function buildChainSteps(
  anchor: EventRow,
  steps: readonly ChainStepInput[],
  newId: () => string,
): ChainStepRow[] {
  const offsets = computeChainOffsets(steps);
  return steps.map((step, i) => ({
    id: newId(),
    kind: 'step',
    title: step.title,
    category: anchor.category,
    timezone: anchor.timezone,
    start_date: anchor.start_date,
    start_time: null,
    duration_minutes: step.durationMinutes,
    rrule: null,
    anchor_event_id: anchor.id,
    anchor_offset_minutes: offsets[i] ?? 0,
    chain_order: i,
    priority: 2,
    guard_mode: 'none',
    // Notifikasi rangkaian muncul tepat saat langkah dimulai ("Waktunya Mandi").
    reminder_offsets: [0],
  }));
}
