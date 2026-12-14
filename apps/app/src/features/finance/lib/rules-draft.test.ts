import { describe, expect, it } from 'vitest';
import { checkDraft, newDraft, percentTotal, type PocketDraft } from './rules-draft';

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
});
