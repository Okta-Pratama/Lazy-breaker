import { describe, expect, it } from 'vitest';
import { defaultUserSettings, userSettingsSchema } from '../schemas';
import { allocate } from './allocate';
import {
  averageDailySpend,
  bufferOffer,
  daysToCover,
  irregularShares,
  periodPayday,
} from './irregular';

const TZ = 'Asia/Jakarta';
const fixed = { incomeType: 'fixed', payday: 25, coverDays: 30 } as const;
const irregular = { ...fixed, incomeType: 'irregular' } as const;

describe('pengaturan penghasilan', () => {
  it('pengguna lama tetap memakai gajian', () => {
    expect(defaultUserSettings().finance).toMatchObject({
      incomeType: 'fixed',
      coverDays: 30,
      bufferPocketId: null,
    });
    const old = userSettingsSchema.parse({ finance: { enabled: true, payday: 5 } }).finance;
    expect(periodPayday(old)).toBe(5);
  });

  it('nilai rusak kembali ke bawaan', () => {
    const f = userSettingsSchema.parse({ finance: { incomeType: 'x', coverDays: 9 } }).finance;
    expect(f).toMatchObject({ incomeType: 'fixed', coverDays: 30 });
  });

  it('tidak tetap: bulan kalender, dan hari yang ditutup selalu sama', () => {
    expect(periodPayday(irregular)).toBe(1);
    expect(daysToCover(irregular, '2026-12-02')).toBe(30);
    expect(daysToCover(irregular, '2026-12-31')).toBe(30);
    expect(daysToCover(fixed, '2026-12-20')).toBe(5);
  });
});

describe('irregularShares', () => {
  it('tanpa modal: 60/20/10/10', () => {
    expect(irregularShares(0).map((s) => [s.key, s.value])).toEqual([
      ['needs', 6000],
      ['buffer', 2000],
      ['wants', 1000],
      ['charity', 1000],
    ]);
  });

  it('modal disisihkan dulu, sisanya dibagi 60/20/10/10', () => {
    const shares = irregularShares(4000);
    const pockets = shares.map((s, i) => ({
      id: s.key,
      parentId: null,
      rule: 'percent' as const,
      value: s.value,
      priority: i,
    }));
    expect(allocate(1_000_000, pockets).allocation).toEqual({
      capital: 400_000,
      needs: 360_000,
      buffer: 120_000,
      wants: 60_000,
      charity: 60_000,
    });
  });

  it.each([0, 1, 3333, 5000, 9999])('modal %i basis poin: total tepat 100%%', (capital) => {
    expect(irregularShares(capital).reduce((sum, s) => sum + s.value, 0)).toBe(10_000);
  });

  it('modal 100% ditolak', () => {
    expect(() => irregularShares(10_000)).toThrow(RangeError);
  });
});

describe('averageDailySpend', () => {
  const e = (
    pocket_id: string,
    amount: number,
    spent_at: string,
    deleted_at: string | null = null,
  ) => ({
    pocket_id,
    amount,
    spent_at,
    deleted_at,
  });
  const ids = new Set(['makan']);

  it('hanya pos itu, 30 hari terakhir, tanpa yang dihapus', () => {
    const rows = [
      e('makan', 300_000, '2026-12-01T05:00:00Z'),
      e('makan', 300_000, '2026-12-10T05:00:00Z'),
      e('jajan', 900_000, '2026-12-10T05:00:00Z'),
      e('makan', 900_000, '2026-10-10T05:00:00Z'),
      e('makan', 900_000, '2026-12-10T05:00:00Z', '2026-12-11T00:00:00Z'),
    ];
    expect(averageDailySpend(rows, ids, '2026-12-20', TZ)).toBe(30_000);
  });

  it('baru sehari mencatat: dibagi seminggu', () => {
    expect(
      averageDailySpend([e('makan', 70_000, '2026-12-20T05:00:00Z')], ids, '2026-12-20', TZ),
    ).toBe(10_000);
  });

  it('belum ada catatan: 0', () => {
    expect(averageDailySpend([], ids, '2026-12-20', TZ)).toBe(0);
  });
});

describe('bufferOffer', () => {
  it('uang masih cukup: tidak menawarkan', () => {
    expect(
      bufferOffer({ remaining: 1_120_000, buffer: 710_000, dailySpend: 40_000, coverDays: 30 }),
    ).toBeNull();
  });

  it('menipis: dua pilihan bulat yang tidak melebihi simpanan', () => {
    expect(
      bufferOffer({ remaining: 180_000, buffer: 710_000, dailySpend: 40_000, coverDays: 30 }),
    ).toEqual({ amounts: [350_000, 700_000] });
  });

  it('kekurangannya kecil: tidak menawarkan lebih dari yang dibutuhkan', () => {
    expect(
      bufferOffer({ remaining: 10_000, buffer: 710_000, dailySpend: 10_000, coverDays: 7 }),
    ).toEqual({ amounts: [30_000, 60_000] });
  });

  it('simpanan kosong atau minus: tidak menawarkan', () => {
    expect(bufferOffer({ remaining: 0, buffer: 0, dailySpend: 40_000, coverDays: 30 })).toBeNull();
  });

  it('simpanan receh: seluruhnya', () => {
    expect(bufferOffer({ remaining: 0, buffer: 700, dailySpend: 40_000, coverDays: 30 })).toEqual({
      amounts: [700],
    });
  });
});
