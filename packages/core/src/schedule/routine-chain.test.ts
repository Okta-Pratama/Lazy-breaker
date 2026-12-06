import { describe, expect, it } from 'vitest';
import { buildChainSteps, computeChainOffsets } from './routine-chain';
import { makeEvent } from './test-helpers';

describe('Rangkaian Rutinitas', () => {
  const steps = [
    { title: 'Mandi', durationMinutes: 15 },
    { title: 'Sarapan', durationMinutes: 20 },
    { title: 'Berangkat', durationMinutes: 30 },
  ];

  it('offset dihitung mundur dari durasi langkah sesudahnya (03 §3.3)', () => {
    expect(computeChainOffsets(steps)).toEqual([-65, -50, -30]);
    expect(computeChainOffsets([])).toEqual([]);
  });

  it('baris langkah menunjuk anchor dengan urutan dan offset', () => {
    const kuliah = makeEvent({
      kind: 'routine',
      timezone: 'Asia/Makassar',
      start_date: '2026-12-07',
      category: 'kuliah',
    });
    let n = 0;
    const rows = buildChainSteps(kuliah, steps, () => `id-${++n}`);
    expect(rows.map((r) => [r.id, r.title, r.anchor_offset_minutes, r.chain_order])).toEqual([
      ['id-1', 'Mandi', -65, 0],
      ['id-2', 'Sarapan', -50, 1],
      ['id-3', 'Berangkat', -30, 2],
    ]);
    expect(rows[0]).toMatchObject({
      kind: 'step',
      anchor_event_id: kuliah.id,
      timezone: 'Asia/Makassar',
      start_date: '2026-12-07',
      start_time: null,
      duration_minutes: 15,
      rrule: null,
      guard_mode: 'none',
      category: 'kuliah',
    });
  });

  it('menolak durasi di luar 1–1440 menit', () => {
    expect(() => computeChainOffsets([{ title: 'X', durationMinutes: 0 }])).toThrow(RangeError);
  });
});
