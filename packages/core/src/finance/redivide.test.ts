import { describe, expect, it } from 'vitest';
import type { AllocPocket } from './allocate';
import { redividePeriod } from './redivide';

const pocket = (
  id: string,
  rule: AllocPocket['rule'],
  value: number,
  extra: Partial<AllocPocket> = {},
): AllocPocket => ({ id, parentId: null, rule, value, priority: 0, ...extra });
const income = (id: string, amount: number, received_on: string, extra = {}) => ({
  id,
  amount,
  received_on,
  created_at: `${received_on}T03:00:00.000Z`,
  period_start: '2026-12-01',
  deleted_at: null,
  ...extra,
});

describe('redividePeriod (bagi ulang bulan ini)', () => {
  const rules = [pocket('butuh', 'percent', 7000), pocket('ingin', 'percent', 3000)];

  it('setiap uang masuk periode itu dibagi lagi dengan aturan sekarang', () => {
    const result = redividePeriod(
      [income('gaji', 1_000_000, '2026-12-01'), income('proyek', 500_000, '2026-12-10')],
      rules,
      '2026-12-01',
    );
    expect(Object.fromEntries(result)).toEqual({
      gaji: { butuh: 700_000, ingin: 300_000 },
      proyek: { butuh: 350_000, ingin: 150_000 },
    });
  });

  it('periode lain dan yang sudah dihapus tidak disentuh', () => {
    const result = redividePeriod(
      [
        income('lama', 1_000_000, '2026-11-01', { period_start: '2026-11-01' }),
        income('hapus', 1_000_000, '2026-12-02', { deleted_at: '2026-12-03T00:00:00Z' }),
        income('gaji', 1_000_000, '2026-12-01'),
      ],
      rules,
      '2026-12-01',
    );
    expect([...result.keys()]).toEqual(['gaji']);
  });

  it('jumlah tetap hanya diisi sekali, menurut urutan uangnya masuk', () => {
    const fixed = [pocket('kos', 'fixed', 800_000), pocket('sisa', 'remainder', 0)];
    const result = redividePeriod(
      // Dicatat terbalik: urutannya mengikuti tanggal diterima, lalu waktu dicatat.
      [
        income('ketiga', 400_000, '2026-12-05', { created_at: '2026-12-05T09:00:00.000Z' }),
        income('kedua', 500_000, '2026-12-05', { created_at: '2026-12-05T08:00:00.000Z' }),
        income('pertama', 500_000, '2026-12-01'),
      ],
      fixed,
      '2026-12-01',
    );
    expect(Object.fromEntries(result)).toEqual({
      pertama: { kos: 500_000, sisa: 0 },
      kedua: { kos: 300_000, sisa: 200_000 },
      ketiga: { kos: 0, sisa: 400_000 },
    });
  });
});
