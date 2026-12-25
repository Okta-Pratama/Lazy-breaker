import { describe, expect, it } from 'vitest';
import { backToDay, readCalendar, writeCalendar } from './calendar-address';

const params = (text: string) => new URLSearchParams(text);

describe('alamat kalender', () => {
  it('dibaca dari alamat; yang tidak sah diabaikan', () => {
    expect(readCalendar(params(''))).toEqual({ show: 'week', day: null, days: 7 });
    expect(readCalendar(params('show=agenda&day=2026-12-30&days=21'))).toEqual({
      show: 'agenda',
      day: '2026-12-30',
      days: 21,
    });
    expect(readCalendar(params('show=x&day=2026-02-31&days=9999'))).toEqual({
      show: 'week',
      day: null,
      days: 90,
    });
  });

  it('yang bawaan tidak ditulis, parameter lain dipertahankan', () => {
    const from = params('show=month&day=2026-12-30&spaces=1');
    expect(writeCalendar(from, { show: 'week', day: null }).toString()).toBe('spaces=1');
    expect(writeCalendar(from, { days: 14 }).toString()).toBe(
      'show=month&day=2026-12-30&spaces=1&days=14',
    );
  });

  it('setelah menyimpan: kalender membuka hari jadwalnya, halaman lain tidak berubah', () => {
    const today = '2026-12-28';
    expect(backToDay('/', '2026-12-30', today)).toBe('/');
    expect(backToDay('/guard', '2026-12-30', today)).toBe('/guard');
    expect(backToDay('/focus?view=log', '2026-12-30', today)).toBe('/focus?view=log');
    expect(backToDay('/schedule', '2026-12-30', today)).toBe('/schedule?day=2026-12-30');
    expect(backToDay('/focus?show=month', '2026-12-30', today)).toBe(
      '/focus?show=month&day=2026-12-30',
    );
    expect(backToDay('/focus?day=2026-12-31', today, today)).toBe('/focus');
  });

  it('agenda yang sudah memuat harinya tidak digeser', () => {
    const today = '2026-12-28';
    expect(backToDay('/focus?show=agenda', '2026-12-30', today)).toBe('/focus?show=agenda');
    expect(backToDay('/focus?show=agenda', '2027-01-20', today)).toBe(
      '/focus?show=agenda&day=2027-01-20',
    );
  });
});
