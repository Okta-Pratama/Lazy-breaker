import { describe, expect, it } from 'vitest';
import { newDraft } from './draft';
import { dayFromParams, newScheduleLink, prefillFromParams, scheduleLink } from './prefill';

// Senin.
const blank = newDraft({ day: '2026-12-28', time: '10:00' }, [10]);
const paramsOf = (link: string) => new URL(link, 'http://x').searchParams;

describe('prefill jadwal baru', () => {
  it('tautan → isian form, bolak-balik', () => {
    const link = newScheduleLink({ title: 'Jalan sore', startTime: '16:30', durationMinutes: 30 });
    expect(link).toBe('/schedule/new?title=Jalan+sore&start=16%3A30&duration=30&days=weekly');
    expect(prefillFromParams(paramsOf(link), blank)).toEqual({
      ...blank,
      title: 'Jalan sore',
      startTime: '16:30',
      durationMinutes: 30,
      repeat: { freq: 'weekly', interval: 1, days: ['MO'] },
    });
  });

  it('contoh jadwal pertama: kategori membawa bawaannya, harinya bisa lebih dari satu', () => {
    const link = scheduleLink({
      title: 'Kuliah',
      category: 'kuliah',
      startTime: '08:00',
      durationMinutes: 100,
      repeat: ['MO', 'WE'],
    });
    expect(prefillFromParams(paramsOf(link), blank)).toMatchObject({
      category: 'kuliah',
      priority: 3,
      guardMode: 'focus',
      repeat: { freq: 'weekly', interval: 1, days: ['MO', 'WE'] },
    });
    expect(dayFromParams(paramsOf(scheduleLink({ day: '2026-12-30' })))).toBe('2026-12-30');
    expect(scheduleLink({})).toBe('/schedule/new');
  });

  it('jam yang sudah lewat hari ini berarti besok, kecuali harinya diminta', () => {
    const early = scheduleLink({ startTime: '07:00', repeat: 'weekly' });
    expect(prefillFromParams(paramsOf(early), blank)).toMatchObject({
      startDate: '2026-12-29',
      repeat: { days: ['TU'] },
    });
    const asked = scheduleLink({ startTime: '07:00', day: '2026-12-28' });
    expect(prefillFromParams(paramsOf(asked), blank).startDate).toBe('2026-12-28');
  });

  it('tautan lama dengan jenis Rutin tetap berulang tiap minggu', () => {
    const old = new URLSearchParams('kind=routine&title=Lari');
    expect(prefillFromParams(old, blank).repeat).toEqual({
      freq: 'weekly',
      interval: 1,
      days: ['MO'],
    });
  });

  it('nilai tidak sah diabaikan', () => {
    const bad = 'title=%20&start=25:00&duration=9999&category=tidur&days=XX&day=2026-13-40';
    expect(prefillFromParams(new URLSearchParams(bad), blank)).toEqual(blank);
    expect(dayFromParams(new URLSearchParams(bad))).toBeUndefined();
  });
});
