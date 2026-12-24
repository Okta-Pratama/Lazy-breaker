import { describe, expect, it } from 'vitest';
import { groupSteps } from './group-steps';
import type { Occurrence } from './occurrences';

const at = (clock: string) => new Date(`2026-12-21T${clock}:00+07:00`);
function occ(key: string, from: string, to: string, extra: Partial<Occurrence> = {}): Occurrence {
  return {
    key,
    kind: 'routine',
    title: key,
    date: '2026-12-21',
    start: at(from),
    end: at(to),
    priority: 2,
    guardMode: 'none',
    category: 'kuliah',
    reminderOffsets: [],
    ...extra,
  };
}
const step = (key: string, from: string, to: string, anchorEventId = 'kuliah') =>
  occ(key, from, to, { kind: 'step', anchorEventId });

describe('groupSteps', () => {
  it('langkah dari jadwal utama yang sama digabung di tempat langkah pertama', () => {
    const items = groupSteps([
      step('mandi', '07:00', '07:15'),
      step('sarapan', '07:15', '07:35'),
      step('berangkat', '07:35', '08:00'),
      occ('kuliah', '08:00', '09:40'),
    ]);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      type: 'steps',
      anchorEventId: 'kuliah',
      start: at('07:00'),
      end: at('08:00'),
    });
    expect(items[0]?.type === 'steps' ? items[0].steps.map((s) => s.key) : []).toEqual([
      'mandi',
      'sarapan',
      'berangkat',
    ]);
    expect(items[1]).toMatchObject({ type: 'single', occurrence: { key: 'kuliah' } });
  });

  it('kejadian lain di antara langkah tidak memecah kelompoknya', () => {
    const items = groupSteps([
      step('mandi', '07:00', '07:15'),
      occ('telepon', '07:15', '07:20'),
      step('berangkat', '07:35', '08:00'),
    ]);
    expect(items.map((i) => (i.type === 'steps' ? i.steps.length : i.occurrence.key))).toEqual([
      2,
      'telepon',
    ]);
  });

  it('satu langkah saja, atau langkah tanpa induk, tampil biasa', () => {
    expect(groupSteps([step('mandi', '07:00', '07:15')])[0]?.type).toBe('single');
    const orphan = occ('yatim', '07:00', '07:15', { kind: 'step' });
    expect(groupSteps([orphan, orphan]).every((i) => i.type === 'single')).toBe(true);
  });

  it('langkah dari jadwal utama yang berbeda tidak dicampur', () => {
    const items = groupSteps([
      step('a1', '07:00', '07:10', 'a'),
      step('b1', '07:05', '07:15', 'b'),
      step('a2', '07:10', '07:20', 'a'),
      step('b2', '07:15', '07:25', 'b'),
    ]);
    expect(items.map((i) => (i.type === 'steps' ? i.anchorEventId : ''))).toEqual(['a', 'b']);
  });
});
