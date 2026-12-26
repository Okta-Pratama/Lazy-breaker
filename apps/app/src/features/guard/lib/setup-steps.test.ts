import { describe, expect, it } from 'vitest';
import { setupSteps } from './setup-steps';

const all = {
  usageAccess: true,
  overlay: true,
  notifications: true,
  ignoringBatteryOptimizations: true,
};
const none = {
  usageAccess: false,
  overlay: false,
  notifications: false,
  ignoringBatteryOptimizations: false,
};

describe('setupSteps', () => {
  it('pertama kali: penjelasan, izin yang belum ada, lalu pilihannya', () => {
    expect(setupSteps({ wanted: null, desktop: false, permissions: none, first: true })).toEqual([
      'intro',
      'usageAccess',
      'overlay',
      'notifications',
      'battery',
      'apps',
      'quota',
      'test',
    ]);
    expect(
      setupSteps({
        wanted: null,
        desktop: false,
        permissions: { ...all, overlay: false },
        first: true,
      }),
    ).toEqual(['intro', 'overlay', 'apps', 'quota', 'test']);
  });

  it('Windows tanpa izin dan penghemat baterai', () => {
    expect(setupSteps({ wanted: null, desktop: true, permissions: none, first: true })).toEqual([
      'intro',
      'apps',
      'quota',
      'test',
    ]);
  });

  it('sudah terpasang dan satu izin hilang: langsung izin itu saja', () => {
    expect(
      setupSteps({
        wanted: null,
        desktop: false,
        permissions: { ...none, usageAccess: true },
        first: false,
      }),
    ).toEqual(['overlay']);
  });

  it('dibuka untuk satu hal: hanya hal itu', () => {
    const base = { desktop: false, permissions: none, first: false };
    expect(setupSteps({ ...base, wanted: 'apps' })).toEqual(['apps']);
    expect(setupSteps({ ...base, wanted: 'battery' })).toEqual(['battery']);
    expect(setupSteps({ ...base, wanted: 'test' })).toEqual(['test']);
  });

  it('halamannya dimuat ulang di tengah jalan: langkah itu tetap ada', () => {
    expect(setupSteps({ wanted: 'quota', desktop: false, permissions: all, first: false })).toEqual(
      ['quota'],
    );
    expect(
      setupSteps({ wanted: 'overlay', desktop: false, permissions: all, first: true }),
    ).toEqual(['intro', 'overlay', 'apps', 'quota', 'test']);
  });

  it('semuanya sudah lengkap: tinggal mencoba layar kuncinya', () => {
    expect(setupSteps({ wanted: null, desktop: false, permissions: all, first: false })).toEqual([
      'test',
    ]);
  });
});
