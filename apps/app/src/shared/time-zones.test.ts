import { afterEach, describe, expect, it, vi } from 'vitest';
import { differentDeviceZone, zoneCity, zoneLabel, zoneName } from './time-zones';

const NOW = new Date('2026-12-28T07:00:00Z');

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('zona waktu', () => {
  it('Indonesia memakai nama pendeknya di semua bahasa, kota lain memakai namanya', () => {
    expect(zoneName('Asia/Makassar', 'en', NOW)).toBe('WITA');
    expect(zoneName('Asia/Tokyo', 'id', NOW)).toMatch(/9|JST/);
    expect(zoneLabel('Asia/Jayapura')).toBe('WIT');
    expect(zoneLabel('Asia/Kuala_Lumpur')).toBe('Kuala Lumpur');
    expect(zoneCity('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
  });

  it('hanya dianggap berbeda kalau jamnya memang berbeda sekarang', () => {
    vi.stubEnv('TZ', 'Asia/Jakarta');
    expect(differentDeviceZone('Asia/Jakarta', NOW)).toBeNull();
    // Bangkok dan Jakarta sama-sama UTC+7: alarm dan sholat tidak meleset, jadi tidak ditanya.
    expect(differentDeviceZone('Asia/Bangkok', NOW)).toBeNull();
    expect(differentDeviceZone('Asia/Makassar', NOW)).toBe('Asia/Jakarta');
  });
});
