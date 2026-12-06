import { describe, expect, it } from 'vitest';
import { dailyScore, SCORE_WEIGHTS } from './score';

describe('dailyScore (05 §5)', () => {
  it('bobot komponen berjumlah 100', () => {
    expect(Object.values(SCORE_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('semua komponen ada dan sempurna → 100', () => {
    const result = dailyScore({
      productive: { weightedMinutes: 200, targetMinutes: 180 },
      mandatoryEvents: { done: 3, late: 0, total: 3 },
      prayers: { done: 5, late: 0 },
      sleepOnTime: true,
      wakeOnTime: true,
      leisure: { usedMinutes: 30, grantedMinutes: 60 },
    });
    expect(result.score).toBe(100);
    expect(result.components).toHaveLength(6);
  });

  it('hanya produktif tersedia (Fase 4) → dinormalisasi dari 45 poin', () => {
    const result = dailyScore({ productive: { weightedMinutes: 90, targetMinutes: 180 } });
    expect(result.score).toBe(50);
    expect(result.components).toEqual([
      { key: 'productive', ratio: 0.5, points: 22.5, maxPoints: 45 },
    ]);
  });

  it('telat dihitung setengah; komponen tanpa data dikeluarkan', () => {
    const result = dailyScore({
      productive: { weightedMinutes: 180, targetMinutes: 180 },
      mandatoryEvents: { done: 1, late: 2, total: 4 }, // (1 + 1) / 4 = 0,5
      prayers: { done: 3, late: 2 }, // 4 / 5 = 0,8
    });
    // (45 + 7,5 + 8) / 70 = 86,4…
    expect(result.score).toBe(86);
    expect(result.components.map((c) => c.key)).toEqual([
      'productive',
      'mandatoryEvents',
      'prayers',
    ]);
  });

  it('event wajib dengan total 0 dan target 0 dikeluarkan', () => {
    const result = dailyScore({
      productive: { weightedMinutes: 10, targetMinutes: 0 },
      mandatoryEvents: { done: 0, late: 0, total: 0 },
      sleepOnTime: false,
    });
    expect(result).toEqual({
      score: 0,
      components: [{ key: 'sleepOnTime', ratio: 0, points: 0, maxPoints: 10 }],
    });
  });

  it('Waktu Santai melebihi jatah mengurangi nilai proporsional', () => {
    const leisure = (used: number, granted: number) =>
      dailyScore({ leisure: { usedMinutes: used, grantedMinutes: granted } }).components[0]?.ratio;
    expect(leisure(60, 60)).toBe(1);
    expect(leisure(90, 60)).toBe(0.5);
    expect(leisure(200, 60)).toBe(0);
    expect(leisure(0, 0)).toBe(1);
    expect(leisure(5, 0)).toBe(0);
  });

  it('tidak ada data sama sekali → skor null', () => {
    expect(dailyScore({})).toEqual({ score: null, components: [] });
  });

  it('nilai melebihi batas dijepit', () => {
    const result = dailyScore({ prayers: { done: 7, late: 0 } });
    expect(result.components[0]?.ratio).toBe(1);
  });
  it('sholat dengan total (hanya yang sudah lewat) dibagi total itu, bukan 5', () => {
    const result = dailyScore({ prayers: { done: 1, late: 1, total: 2 } });
    expect(result.components).toEqual([
      { key: 'prayers', ratio: 0.75, points: 7.5, maxPoints: 10 },
    ]);
    expect(dailyScore({ prayers: { done: 0, late: 0, total: 0 } }).score).toBeNull();
  });
});
