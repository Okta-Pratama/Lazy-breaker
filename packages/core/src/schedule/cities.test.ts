import { describe, expect, it } from 'vitest';
import { CITIES, nearestCity } from './cities';

describe('nearestCity', () => {
  it('menyebut kota terdekat', () => {
    expect(nearestCity({ latitude: -6.2, longitude: 106.8 })?.name).toBe('Jakarta');
    expect(nearestCity({ latitude: -7.76, longitude: 113.2 })?.name).toBe('Probolinggo');
  });

  it('null bila jauh dari semua kota di daftar', () => {
    expect(nearestCity({ latitude: 35.68, longitude: 139.69 })).toBeNull();
  });

  it('daftar urut abjad, unik, dan berada di Indonesia', () => {
    const names = CITIES.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(CITIES.every((c) => c.latitude > -11.1 && c.latitude < 6.1)).toBe(true);
    expect(CITIES.every((c) => c.longitude > 95 && c.longitude < 141.1)).toBe(true);
  });
});
