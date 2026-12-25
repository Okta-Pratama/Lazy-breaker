import { describe, expect, it } from 'vitest';
import {
  balanceDrafts,
  checkDraft,
  draftFrom,
  newDraft,
  percentTotal,
  shareAmounts,
  splitChanged,
  type PocketDraft,
} from './rules-draft';

const d = (over: Partial<PocketDraft>): PocketDraft => ({
  ...newDraft(null, []),
  name: 'Pos',
  ...over,
});

describe('draf aturan', () => {
  it('total persen tingkat atas harus 100% kecuali ada pos sisa', () => {
    const a = d({ key: 'a', valueText: '50' });
    const b = d({ key: 'b', valueText: '40' });
    expect(percentTotal([a, b], null)).toBe(9000);
    expect(checkDraft([a, b]).issues).toEqual([
      { code: 'percent_total', parentId: null, total: 9000 },
    ]);
    expect(checkDraft([a, b, d({ key: 'c', rule: 'remainder' })]).ok).toBe(true);
  });

  it('kolom tidak valid ditandai; pos diarsipkan diabaikan', () => {
    const bad = d({ key: 'x', name: ' ', rule: 'fixed', valueText: '', dueDayText: '32' });
    expect(checkDraft([bad, d({ key: 'y', valueText: '100' })]).fields).toEqual({
      x: ['name', 'value', 'dueDay'],
    });
    expect(checkDraft([{ ...bad, archived: true }, d({ key: 'y', valueText: '100' })]).ok).toBe(
      true,
    );
  });

  it('persen desimal: 12,5% = 1250 basis poin', () => {
    expect(percentTotal([d({ key: 'a', valueText: '12,5' })], null)).toBe(1250);
  });

  it('perkiraan rupiah dihitung walau totalnya belum 100%', () => {
    const drafts = [
      d({ key: 'kos', rule: 'fixed', valueText: '1000000' }),
      d({ key: 'butuh', valueText: '60' }),
      d({ key: 'makan', parentKey: 'butuh', valueText: '50' }),
      d({ key: 'tagihan', parentKey: 'butuh', rule: 'remainder' }),
      d({ key: 'ingin', valueText: '20' }),
    ];
    expect(Object.fromEntries(shareAmounts(drafts, 5_000_000))).toEqual({
      kos: 1_000_000,
      butuh: 2_400_000,
      makan: 1_200_000,
      tagihan: 1_200_000,
      ingin: 800_000,
    });
  });

  it('sesuaikan yang lain hanya menyentuh pos persen di tingkat itu', () => {
    const drafts = [
      d({ key: 'a', valueText: '70' }),
      d({ key: 'b', valueText: '30' }),
      d({ key: 'c', valueText: '30' }),
      d({ key: 'c1', parentKey: 'c', valueText: '80' }),
      d({ key: 'arsip', valueText: '40', archived: true }),
    ];
    expect(balanceDrafts(drafts, null, 'a').map((x) => x.valueText)).toEqual([
      '70',
      '15',
      '15',
      '80',
      '40',
    ]);
  });

  it('ganti nama bukan perubahan pembagian; ganti persen, pos baru, dan arsip iya', () => {
    const row = (id: string, rule_value: number) => ({
      id,
      user_id: 'u',
      created_at: '',
      updated_at: '',
      deleted_at: null,
      parent_id: null,
      name: id,
      color: null,
      rule: 'percent' as const,
      rule_value,
      priority: 0,
      is_daily: false,
      due_day: null,
      rollover: 'carry' as const,
      rollover_goal_id: null,
      is_archived: false,
    });
    const rows = [row('a', 6000), row('b', 4000)];
    const drafts = draftFrom(rows);
    const change = (patch: Partial<PocketDraft>) =>
      drafts.map((x) => (x.key === 'a' ? { ...x, ...patch } : x));
    expect(splitChanged(change({ name: 'Baru', dueDayText: '5' }), rows)).toBe(false);
    expect(splitChanged(change({ valueText: '50' }), rows)).toBe(true);
    expect(splitChanged(change({ archived: true }), rows)).toBe(true);
    expect(splitChanged([...drafts, d({ key: 'c', valueText: '0' })], rows)).toBe(true);
  });
});
