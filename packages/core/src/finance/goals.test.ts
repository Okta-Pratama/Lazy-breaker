import { describe, expect, it } from 'vitest';
import { goalIds, goalPace } from './goals';

const at = (extra: Partial<Parameters<typeof goalPace>[0]> = {}) =>
  goalPace({
    target: 9_000_000,
    saved: 0,
    today: '2026-12-28',
    dueDate: '2027-07-16',
    ...extra,
  });

describe('goalPace (berapa per bulan supaya target tercapai)', () => {
  it('sisa dibagi bulan yang ada, dibulatkan ke atas ke ribuan', () => {
    expect(at()).toEqual({ left: 9_000_000, perMonth: 1_286_000, late: false });
    expect(at({ saved: 2_000_000 })).toMatchObject({ left: 7_000_000, perMonth: 1_000_000 });
  });

  it('bulan yang tidak penuh tetap dihitung satu bulan', () => {
    expect(at({ target: 1_000_000, dueDate: '2027-01-02' }).perMonth).toBe(1_000_000);
    expect(at({ target: 1_000_000, dueDate: '2027-01-28' }).perMonth).toBe(1_000_000);
    expect(at({ target: 1_000_000, dueDate: '2027-01-29' }).perMonth).toBe(500_000);
    expect(at({ target: 1_000_000, dueDate: '2026-12-28' }).perMonth).toBe(1_000_000);
  });

  it('tidak menyuruh menyisihkan lebih dari sisanya', () => {
    expect(at({ target: 12_345, dueDate: '2026-12-30' }).perMonth).toBe(12_345);
  });

  it('tanpa tanggal: hanya sisanya', () => {
    expect(at({ dueDate: null })).toEqual({ left: 9_000_000, perMonth: null, late: false });
  });

  it('tanggalnya sudah lewat: terlambat, tanpa hitungan per bulan', () => {
    expect(at({ dueDate: '2026-12-27' })).toEqual({ left: 9_000_000, perMonth: null, late: true });
  });

  it('sudah terkumpul atau lebih: tidak ada sisa dan tidak pernah terlambat', () => {
    expect(at({ saved: 9_500_000, dueDate: '2026-01-01' })).toEqual({
      left: 0,
      perMonth: null,
      late: false,
    });
  });
});

describe('goalIds', () => {
  const goal = (id: string, is_done: boolean, deleted: boolean) => ({
    id,
    is_done,
    deleted_at: deleted ? '2026-12-01T00:00:00Z' : null,
  });

  it('yang tercapai tidak menerima uang baru, tetapi uang di dalamnya tidak kembali', () => {
    const ids = goalIds([
      goal('jalan', false, false),
      goal('tercapai', true, false),
      goal('tercapai lalu dihapus', true, true),
      goal('batal', false, true),
    ]);
    expect([...ids.activeGoalIds]).toEqual(['jalan']);
    expect([...ids.keptGoalIds]).toEqual(['jalan', 'tercapai', 'tercapai lalu dihapus']);
  });
});
