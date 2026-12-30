import { describe, expect, it } from 'vitest';
import { skyAt } from './sky';

describe('langit menurut jam', () => {
  it('siang dari 06.00 sampai 18.00, sisanya malam', () => {
    expect(skyAt(6 * 60).phase).toBe('day');
    expect(skyAt(17 * 60 + 59).phase).toBe('day');
    expect(skyAt(18 * 60).phase).toBe('night');
    expect(skyAt(0).phase).toBe('night');
    expect(skyAt(5 * 60 + 59).phase).toBe('night');
  });

  it('terbit di tepi kiri, paling tinggi di tengah, terbenam di tepi kanan', () => {
    expect(skyAt(6 * 60)).toEqual({ phase: 'day', x: 0, height: 0 });
    expect(skyAt(12 * 60)).toEqual({ phase: 'day', x: 0.5, height: 1 });
    expect(skyAt(15 * 60).x).toBeCloseTo(0.75);
    expect(skyAt(15 * 60).height).toBeCloseTo(0.75);
  });

  it('bulan melewati tengah malam tanpa meloncat', () => {
    expect(skyAt(0)).toEqual({ phase: 'night', x: 0.5, height: 1 });
    expect(skyAt(23 * 60).x).toBeLessThan(0.5);
    expect(skyAt(60).x).toBeGreaterThan(0.5);
  });
});
