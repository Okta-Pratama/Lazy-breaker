import { describe, expect, it } from 'vitest';
import { trailOf } from './trail';

describe('trailOf', () => {
  it('satu titik per tugas, dan yang selesai menyala dari bawah', () => {
    const { stops, walked } = trailOf(2, 5);
    expect(stops.map((s) => s.done)).toEqual([true, true, false, false, false]);
    expect(walked).toBeCloseTo(0.372);
    // Makin banyak yang selesai, makin tinggi letaknya di gambar.
    expect(stops.at(-1)?.y).toBeLessThan(stops[0]?.y ?? 0);
  });

  it('semua selesai sampai ke bendera', () => {
    expect(trailOf(3, 3).walked).toBe(1);
  });

  it('tanpa tugas jalurnya polos', () => {
    expect(trailOf(0, 0)).toEqual({ walked: 0, stops: [] });
  });

  it('tugas yang banyak tidak menumpuk titiknya, dan tidak menyala sebelum waktunya', () => {
    const { stops } = trailOf(19, 20);
    expect(stops).toHaveLength(8);
    expect(stops.filter((s) => s.done)).toHaveLength(7);
  });
});
