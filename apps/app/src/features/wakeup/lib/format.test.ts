import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import {
  formatDuration,
  formatRing,
  ringDay,
  ringText,
  untilRing,
  type RingContext,
} from './format';

const ctx: RingContext = {
  now: new Date('2026-12-28T00:16:00.000Z'), // Senin 07.16 WIB
  timeZone: 'Asia/Jakarta',
  locale: 'id',
  t: i18n.getFixedT('id'),
};
const wib = (day: string, clock: string) => new Date(`${day}T${clock}:00+07:00`);
const plain = (text: string | null) => text?.replaceAll('\u00a0', ' ');

describe('kapan alarm berbunyi', () => {
  it('hari ini dan besok menyebut berapa lama lagi', () => {
    expect(plain(ringText(wib('2026-12-28', '21:00'), ctx))).toBe(
      'hari ini 21.00, 13 jam 44 mnt lagi',
    );
    expect(plain(ringText(wib('2026-12-29', '04:30'), ctx))).toBe(
      'besok 04.30, 21 jam 14 mnt lagi',
    );
    expect(ringText(wib('2026-12-28', '07:16'), ctx)).toBe('hari ini 07.16, sebentar lagi');
  });

  it('besok yang masih lebih dari sehari lagi cukup "besok"', () => {
    expect(untilRing(wib('2026-12-29', '22:00'), ctx)).toBeNull();
    expect(ringText(wib('2026-12-29', '22:00'), ctx)).toBe('besok 22.00');
  });

  it('minggu ini memakai nama hari, setelahnya memakai tanggal', () => {
    expect(ringText(wib('2026-12-31', '05:00'), ctx)).toBe('Kamis 05.00, 3 hari lagi');
    expect(ringDay(wib('2027-01-05', '05:00'), ctx)).toBe('Selasa, 5 Januari');
  });

  it('bentuk pendek tidak menyebut hari ini', () => {
    expect(formatRing(wib('2026-12-28', '21:00'), ctx)).toBe('21.00');
    expect(formatRing(wib('2026-12-29', '05:00'), ctx)).toBe('besok 05.00');
    expect(formatRing(wib('2026-12-31', '05:00'), ctx)).toBe('Kamis 05.00');
  });

  it('bahasa Inggris', () => {
    const en = { ...ctx, locale: 'en', t: i18n.getFixedT('en') };
    expect(plain(ringText(wib('2026-12-29', '04:30'), en))).toBe(
      'tomorrow at 04:30, in 21 hr 14 min',
    );
    expect(ringText(wib('2026-12-31', '05:00'), en)).toBe('Thursday at 05:00, in 3 days');
  });

  it('lama mematikan alarm', () => {
    expect(plain(formatDuration(125, ctx.t))).toBe('2 mnt 5 dtk');
    expect(plain(formatDuration(45, ctx.t))).toBe('45 dtk');
  });
});
