import { describe, expect, it } from 'vitest';
import { allocate, balanceShares, validateRules, type AllocPocket } from './allocate';

const p = (
  id: string,
  rule: AllocPocket['rule'],
  value: number,
  extra: Partial<AllocPocket> = {},
): AllocPocket => ({ id, parentId: null, rule, value, priority: 0, ...extra });

const sum = (m: Record<string, number>, ids: string[]) =>
  ids.reduce((s, id) => s + (m[id] ?? 0), 0);

describe('allocate (12 §3)', () => {
  const demo = [
    p('cicilan', 'fixed', 1_500_000),
    p('butuh', 'percent', 5000, { priority: 1 }),
    p('tabung', 'percent', 2000, { priority: 2 }),
    p('ingin', 'percent', 2000, { priority: 3 }),
    p('sedekah', 'percent', 1000, { priority: 4 }),
  ];

  it('contoh demo: gaji Rp8 jt', () => {
    const r = allocate(8_000_000, demo);
    expect(r.allocation).toEqual({
      cicilan: 1_500_000,
      butuh: 3_250_000,
      tabung: 1_300_000,
      ingin: 1_300_000,
      sedekah: 650_000,
    });
    expect(r.unallocated).toBe(0);
    expect(r.shortfall).toEqual({});
  });

  it('total selalu sama persis (sisa terbesar), untuk banyak nominal ganjil', () => {
    const rules = [p('a', 'percent', 3333), p('b', 'percent', 3333), p('c', 'percent', 3334)];
    for (const amount of [1, 2, 7, 100, 999_999, 1_234_567, 8_000_001]) {
      const r = allocate(amount, rules);
      expect(sum(r.allocation, ['a', 'b', 'c'])).toBe(amount);
    }
  });

  it('pemasukan lebih kecil dari total fixed: prioritas tinggi didahulukan, sisanya ditandai kurang', () => {
    const r = allocate(1_000_000, [
      p('kos', 'fixed', 800_000, { priority: 0 }),
      p('cicilan', 'fixed', 500_000, { priority: 1 }),
      p('butuh', 'percent', 10000, { priority: 2 }),
    ]);
    expect(r.allocation).toEqual({ kos: 800_000, cicilan: 200_000, butuh: 0 });
    expect(r.shortfall).toEqual({ cicilan: 300_000 });
  });

  it('persen tingkat atas tidak 100% ditolak', () => {
    const rules = [p('a', 'percent', 5000), p('b', 'percent', 4000)];
    expect(validateRules(rules)).toEqual([{ code: 'percent_total', parentId: null, total: 9000 }]);
    expect(() => allocate(1000, rules)).toThrow(/percent_total/);
  });

  it('pos remainder menerima sisa bila persen < 100%', () => {
    const r = allocate(1_000_001, [p('a', 'percent', 5000), p('sisa', 'remainder', 0)]);
    expect(r.allocation).toEqual({ a: 500_000, sisa: 500_001 });
    expect(
      validateRules([p('a', 'percent', 5000), p('s1', 'remainder', 0), p('s2', 'remainder', 0)]),
    ).toEqual([{ code: 'remainder_many', parentId: null, total: 2 }]);
  });

  it('satu pos saja', () => {
    expect(allocate(750_000, [p('semua', 'percent', 10000)]).allocation).toEqual({
      semua: 750_000,
    });
    expect(allocate(750_000, [p('semua', 'remainder', 0)]).allocation).toEqual({ semua: 750_000 });
  });

  it('hanya fixed: kelebihan tidak teralokasi (masuk sisa uang umum)', () => {
    const r = allocate(2_000_000, [p('kos', 'fixed', 1_500_000)]);
    expect(r.allocation).toEqual({ kos: 1_500_000 });
    expect(r.unallocated).toBe(500_000);
  });

  it('sub-pos membagi jatah induknya', () => {
    const r = allocate(1_000_000, [
      p('butuh', 'percent', 10000),
      p('makan', 'percent', 6000, { parentId: 'butuh' }),
      p('transport', 'fixed', 100_000, { parentId: 'butuh' }),
      p('listrik', 'remainder', 0, { parentId: 'butuh' }),
    ]);
    expect(r.allocation).toEqual({
      butuh: 1_000_000,
      transport: 100_000,
      makan: 540_000,
      listrik: 360_000,
    });
  });

  it('sub-pos tanpa aturan penuh: sisanya tetap di induk', () => {
    const r = allocate(1_000_000, [
      p('butuh', 'percent', 10000),
      p('makan', 'fixed', 300_000, { parentId: 'butuh' }),
    ]);
    expect(r.allocation).toEqual({ butuh: 1_000_000, makan: 300_000 });
  });

  it('persen sub-pos boleh < 100% (sisanya di induk), tetapi tidak lebih', () => {
    expect(
      validateRules([p('b', 'percent', 10000), p('m', 'percent', 6000, { parentId: 'b' })]),
    ).toEqual([]);
    expect(
      validateRules([p('b', 'percent', 10000), p('m', 'percent', 10500, { parentId: 'b' })]),
    ).toEqual([{ code: 'percent_over', parentId: 'b', total: 10500 }]);
  });

  it('pemasukan kedua di tengah periode: fixed hanya diisi kekurangannya', () => {
    const first = allocate(8_000_000, demo);
    expect(first.shortfall).toEqual({});
    const bonus = allocate(2_000_000, demo, { alreadyAllocated: first.allocation });
    expect(bonus.allocation.cicilan).toBe(0);
    expect(sum(bonus.allocation, ['cicilan', 'butuh', 'tabung', 'ingin', 'sedekah'])).toBe(
      2_000_000,
    );
    const short = allocate(1_000_000, demo);
    const second = allocate(1_000_000, demo, { alreadyAllocated: { cicilan: 1_000_000 } });
    expect(short.shortfall).toEqual({ cicilan: 500_000 });
    expect(second.allocation.cicilan).toBe(500_000);
  });

  it('nominal harus bilangan bulat positif', () => {
    expect(() => allocate(0, demo)).toThrow(RangeError);
    expect(() => allocate(10.5, demo)).toThrow(RangeError);
  });
});

describe('balanceShares ("Sesuaikan yang lain")', () => {
  const shares = (values: Record<string, number>) =>
    Object.entries(values).map(([id, value]) => ({ id, value }));

  it('yang baru diubah tetap, sisanya mengecil sebanding sampai tepat 100%', () => {
    expect(
      balanceShares(shares({ butuh: 7000, tabung: 2000, ingin: 2000, sedekah: 1000 }), 'butuh'),
    ).toEqual({ butuh: 7000, tabung: 1200, ingin: 1200, sedekah: 600 });
  });

  it('kurang dari 100%: yang lain membesar', () => {
    expect(balanceShares(shares({ a: 4000, b: 2000, c: 2000 }), 'a')).toEqual({
      a: 4000,
      b: 3000,
      c: 3000,
    });
  });

  it('hasilnya persen bulat, dan jumlahnya selalu tepat', () => {
    const result = balanceShares(shares({ a: 5000, b: 1000, c: 1000, d: 1000 }), 'a');
    expect(Object.values(result).reduce((x, y) => x + y, 0)).toBe(10_000);
    expect(result).toEqual({ a: 5000, b: 1700, c: 1700, d: 1600 });
    const half = balanceShares(shares({ a: 1250, b: 5000, c: 5000 }), 'a');
    expect(half.a).toBe(1250);
    expect(Object.values(half).reduce((x, y) => x + y, 0)).toBe(10_000);
  });

  it('yang lain masih kosong: dibagi rata; pos 0% di antara yang berisi tetap 0%', () => {
    expect(balanceShares(shares({ a: 4000, b: 0, c: 0 }), 'a')).toEqual({
      a: 4000,
      b: 3000,
      c: 3000,
    });
    expect(balanceShares(shares({ a: 4000, b: 5000, c: 0 }), 'a')).toEqual({
      a: 4000,
      b: 6000,
      c: 0,
    });
  });

  it('melebihi 100% sendirian, atau satu-satunya pos', () => {
    expect(balanceShares(shares({ a: 12_000, b: 5000 }), 'a')).toEqual({ a: 10_000, b: 0 });
    expect(balanceShares(shares({ a: 4000 }), 'a')).toEqual({ a: 10_000 });
  });
});
