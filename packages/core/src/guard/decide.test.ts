import { describe, expect, it } from 'vitest';
import fixture from '../../fixtures/guard-decisions.json';
import { decideBlock, lazyLockActive, type GuardDecisionState } from './decide';

interface FixtureCase {
  name: string;
  appId: string;
  now: string;
  state: GuardDecisionState;
  expected: ReturnType<typeof decideBlock>;
}

const cases = fixture.cases as unknown as FixtureCase[];

describe('decideBlock — fixture bersama TS/Kotlin (04 §2.6)', () => {
  it('fixture berisi minimal 40 kasus dan mencakup setiap langkah 1–10', () => {
    expect(cases.length).toBeGreaterThanOrEqual(40);
    const steps = new Set(cases.map((c) => c.name.split(' ')[0]));
    for (const step of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']) {
      expect(steps).toContain(step);
    }
  });

  it.each(cases.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    expect(decideBlock(c.appId, c.now, c.state)).toEqual(c.expected);
  });
});

describe('lazyLockActive', () => {
  const state = cases[0]?.state as GuardDecisionState;
  it('checkTime sebelum awal hari (02:00, awal 04:00) aktif 02:00–04:00 lokal saja', () => {
    const s = { ...state, lazyLock: { ...state.lazyLock, checkTime: '02:00' } };
    expect(lazyLockActive('2026-12-14T19:30:00.000Z', s)).toBe(true); // 02:30 WIB
    expect(lazyLockActive('2026-12-14T18:30:00.000Z', s)).toBe(false); // 01:30 WIB
    expect(lazyLockActive('2026-12-14T21:30:00.000Z', s)).toBe(false); // 04:30 WIB = hari baru
  });

  it('dibuka kemarin tidak berlaku untuk hari ini', () => {
    const s = {
      ...state,
      lazyLock: { ...state.lazyLock, checkTime: '13:00', clearedAt: '2026-12-13T14:00:00.000Z' },
    };
    expect(lazyLockActive('2026-12-14T07:00:00.000Z', s)).toBe(true);
  });
});
