import { describe, expect, it } from 'vitest';
import { jarRows } from './jar';

describe('jarRows', () => {
  it('sebanding dengan sisanya', () => {
    expect(jarRows(1_800_000, 1_800_000, 6)).toBe(6);
    expect(jarRows(900_000, 1_800_000, 6)).toBe(3);
  });

  it('masih ada uang berarti masih ada koin, dan yang habis atau lewat batas kosong', () => {
    expect(jarRows(1_000, 1_800_000, 6)).toBe(1);
    expect(jarRows(0, 1_800_000, 6)).toBe(0);
    expect(jarRows(-40_000, 500_000, 6)).toBe(0);
  });

  it('tidak pernah meluap, dan pos tanpa jatah tidak membagi dengan nol', () => {
    expect(jarRows(2_000_000, 1_800_000, 6)).toBe(6);
    expect(jarRows(50_000, 0, 6)).toBe(6);
    expect(jarRows(0, 0, 6)).toBe(0);
  });
});
