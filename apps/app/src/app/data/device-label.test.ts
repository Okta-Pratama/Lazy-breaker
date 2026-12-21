import { describe, expect, it } from 'vitest';
import en from '@/i18n/en.json';
import { deviceLabel } from './device';

const t = (key: `device.default.${'web' | 'android' | 'desktop'}`) => {
  const kind = key.split('.').at(-1) as 'web' | 'android' | 'desktop';
  return en.device.default[kind];
};

describe('deviceLabel', () => {
  it('nama bawaan yang tersimpan berbahasa Indonesia mengikuti bahasa aplikasi', () => {
    expect(deviceLabel('HP Android', t)).toBe('Android phone');
    expect(deviceLabel('PC Windows', t)).toBe('Windows PC');
    expect(deviceLabel('Browser', t)).toBe('Browser');
  });

  it('nama lain ditampilkan apa adanya', () => {
    expect(deviceLabel('Laptop kantor', t)).toBe('Laptop kantor');
  });
});
