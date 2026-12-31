import { describe, expect, it } from 'vitest';
import { skyCurve, skySpot, WIDE_SKY } from './sky-path';

describe('skySpot', () => {
  it('tengah hari di puncak, terbit di kiri kaki langit', () => {
    expect(skySpot(12 * 60, WIDE_SKY)).toEqual({ night: false, x: 1080, y: 110, label: 94 });
    expect(skySpot(6 * 60, WIDE_SKY)).toEqual({ night: false, x: 760, y: 400, label: -72 });
  });

  it('malam hari bulan yang berjalan', () => {
    expect(skySpot(21 * 60, WIDE_SKY)).toMatchObject({ night: true, x: 920 });
  });

  it('matahari tepat berada di garis lengkungnya', () => {
    expect(skyCurve(WIDE_SKY)).toBe('M760 400Q1080 -180 1400 400');
    // Titik kurva kuadrat di t = 1/4.
    const at = (a: number, b: number, c: number) => (9 * a + 6 * b + c) / 16;
    const spot = skySpot(9 * 60, WIDE_SKY);
    expect(spot.x).toBeCloseTo(at(760, 1080, 1400));
    expect(spot.y).toBeCloseTo(at(400, -180, 400));
  });
});
