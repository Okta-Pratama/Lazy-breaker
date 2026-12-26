import type { BlockScreen } from '@lazy-breaker/platform';
import { beforeAll, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { blockMessage, blockPrimary, blockTitle, secondsUntil } from './block';

const base: BlockScreen = {
  appId: 'steam.exe',
  appName: 'Steam',
  reason: 'quota_exhausted',
  emergencyAllowed: true,
  windowTitle: null,
  sessionName: null,
  productiveMinutes: 20,
  requiredMinutes: 54,
  unlockMinutes: 25,
  waitSeconds: 30,
  grantMinutes: 5,
  maxPerDay: 2,
  day: '2026-12-20',
  killAt: null,
};

const t = i18n.t;

beforeAll(async () => {
  await i18n.changeLanguage('id');
});

describe('teks layar blokir', () => {
  it('kuota habis menawarkan fokus untuk membuka', () => {
    expect(blockTitle(t, base)).toBe('Waktu Santai hari ini habis');
    expect(blockPrimary(t, base)).toEqual({
      kind: 'route',
      route: '/focus?start=25',
      label: 'Mulai fokus 25 menit',
    });
  });

  it('jadwal ketat tanpa tombol utama dan menyebut nama jadwal', () => {
    const s = { ...base, reason: 'schedule_strict', windowTitle: 'Tidur' };
    expect(blockTitle(t, s)).toBe('Sekarang waktunya fokus');
    expect(blockMessage(t, s)).toContain('Tidur');
    expect(blockPrimary(t, s)).toBeNull();
  });

  it('Kunci malam menyebut fokus hari ini dan fokus yang membukanya', () => {
    const s = { ...base, reason: 'lazy_lock' };
    expect(blockMessage(t, s)).toBe(
      'Hari ini kamu baru fokus 20 dari 54 menit. Selesaikan fokus 25 menit untuk membukanya.',
    );
  });

  it('sedang fokus: menuju fokusnya; batas aplikasi menyebut nama aplikasi', () => {
    expect(blockPrimary(t, { ...base, reason: 'session_focus', sessionName: 'Belajar' })).toEqual({
      kind: 'route',
      route: '/focus?view=log',
      label: 'Lihat fokusnya',
    });
    expect(blockTitle(t, { ...base, reason: 'app_cap' })).toBe('Batas Steam hari ini tercapai');
  });

  it('uji coba hanya punya tombol Selesai', () => {
    expect(blockPrimary(t, { ...base, reason: 'test' })).toEqual({
      kind: 'done',
      label: 'Selesai',
    });
  });

  it('hitung mundur dibulatkan ke atas dan tidak negatif', () => {
    const now = Date.parse('2026-12-20T03:00:00.000Z');
    expect(secondsUntil('2026-12-20T03:00:09.200Z', now)).toBe(10);
    expect(secondsUntil('2026-12-20T02:59:00.000Z', now)).toBe(0);
    expect(secondsUntil(null, now)).toBeNull();
  });
});
