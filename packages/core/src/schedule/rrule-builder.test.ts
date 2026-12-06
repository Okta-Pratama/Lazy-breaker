import { defined } from './test-helpers';
import { describe, expect, it } from 'vitest';
import { buildRRule, parseRRule, type RepeatSpec } from './rrule-builder';

describe('buildRRule / parseRRule', () => {
  const cases: Array<[string, RepeatSpec, string]> = [
    ['setiap hari', { freq: 'daily', interval: 1 }, 'FREQ=DAILY'],
    [
      'setiap 3 minggu pada Sabtu',
      { freq: 'weekly', interval: 3, days: ['SA'] },
      'FREQ=WEEKLY;INTERVAL=3;BYDAY=SA',
    ],
    [
      'Senin–Rabu',
      { freq: 'weekly', interval: 1, days: ['WE', 'MO', 'TU'] },
      'FREQ=WEEKLY;BYDAY=MO,TU,WE',
    ],
    [
      'tanggal 31 tiap bulan',
      { freq: 'monthly', interval: 1, monthDay: 31 },
      'FREQ=MONTHLY;BYMONTHDAY=31',
    ],
    [
      'Jumat ke-2 dan ke-4',
      {
        freq: 'monthly',
        interval: 1,
        weekdays: [
          { nth: 4, day: 'FR' },
          { nth: 2, day: 'FR' },
        ],
      },
      'FREQ=MONTHLY;BYDAY=2FR,4FR',
    ],
    [
      'Senin terakhir',
      { freq: 'monthly', interval: 2, weekdays: [{ nth: -1, day: 'MO' }] },
      'FREQ=MONTHLY;INTERVAL=2;BYDAY=-1MO',
    ],
    ['tahunan', { freq: 'yearly', interval: 1 }, 'FREQ=YEARLY'],
  ];

  for (const [name, spec, rrule] of cases) {
    it(`${name} → ${rrule} → kembali sama`, () => {
      expect(buildRRule(spec)).toBe(rrule);
      expect(buildRRule(defined(parseRRule(rrule)))).toBe(rrule);
    });
  }

  it('menolak input tidak valid', () => {
    expect(() => buildRRule({ freq: 'weekly', interval: 1, days: [] })).toThrow(RangeError);
    expect(() => buildRRule({ freq: 'daily', interval: 0 })).toThrow(RangeError);
    expect(() => buildRRule({ freq: 'monthly', interval: 1, monthDay: 32 })).toThrow(RangeError);
  });

  it('aturan yang tidak dikenali pemilih ramah → null (ditampilkan apa adanya)', () => {
    expect(parseRRule('FREQ=HOURLY')).toBeNull();
    expect(parseRRule('FREQ=DAILY;COUNT=5')).toBeNull();
    expect(parseRRule('FREQ=WEEKLY;BYDAY=XX')).toBeNull();
    expect(parseRRule('RRULE:FREQ=DAILY;INTERVAL=2')).toEqual({ freq: 'daily', interval: 2 });
  });
});
