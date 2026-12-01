import { describe, expect, it } from 'vitest';
import { detectPlatform } from './detect';

describe('detectPlatform', () => {
  it('mengenali Android lewat Capacitor native', () => {
    expect(detectPlatform({ isCapacitorNative: () => true, isTauri: () => false })).toBe('android');
  });

  it('mengenali Windows lewat Tauri', () => {
    expect(detectPlatform({ isCapacitorNative: () => false, isTauri: () => true })).toBe('desktop');
  });

  it('jatuh ke web jika bukan keduanya', () => {
    expect(detectPlatform({ isCapacitorNative: () => false, isTauri: () => false })).toBe('web');
  });

  it('mengembalikan web saat dijalankan di browser biasa (jsdom)', () => {
    expect(detectPlatform()).toBe('web');
  });
});
