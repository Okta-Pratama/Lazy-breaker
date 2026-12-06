import type { RowOf } from '../schemas';

/** Pabrik baris untuk tes modul jadwal (tidak diekspor dari index). */
export const USER = '00000000-0000-4000-8000-000000000001';

let counter = 0;
function uuidFor(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export function makeEvent(overrides: Partial<RowOf<'events'>> = {}): RowOf<'events'> {
  counter += 1;
  return {
    id: uuidFor(1000 + counter),
    user_id: USER,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    deleted_at: null,
    kind: 'once',
    title: `Event ${counter}`,
    description: null,
    category: 'pribadi',
    color: null,
    icon: null,
    timezone: 'Asia/Jakarta',
    start_date: '2026-12-07',
    start_time: '08:00',
    duration_minutes: 60,
    all_day: false,
    rrule: null,
    until_date: null,
    anchor_event_id: null,
    anchor_offset_minutes: null,
    chain_order: null,
    priority: 2,
    guard_mode: 'none',
    reminder_offsets: [10],
    location: null,
    is_active: true,
    ...overrides,
  };
}

export function makeException(
  overrides: Partial<RowOf<'event_exceptions'>> &
    Pick<RowOf<'event_exceptions'>, 'event_id' | 'occurrence_date'>,
): RowOf<'event_exceptions'> {
  counter += 1;
  return {
    id: uuidFor(5000 + counter),
    user_id: USER,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    deleted_at: null,
    action: 'skip',
    new_start_time: null,
    new_duration_minutes: null,
    note: null,
    ...overrides,
  };
}

/** Rentang instan dari dua jam lokal WIB. */
export function wib(day: string, clock = '00:00'): Date {
  return new Date(`${day}T${clock}:00+07:00`);
}

/** Elemen ke-`index` (boleh negatif); gagal keras jika tidak ada, pengganti `arr[i]!` di tes. */
export function at<T>(items: readonly T[], index: number): T {
  const item = items.at(index);
  if (item === undefined) throw new Error(`Tidak ada elemen di indeks ${index}`);
  return item;
}

/** Nilai yang wajib ada; gagal keras jika null/undefined. */
export function defined<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Nilai tidak ada');
  return value;
}
